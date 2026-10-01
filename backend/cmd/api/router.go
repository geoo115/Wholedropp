package main

import (
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/buyinggroup/platform/internal/api/ws"
	"github.com/buyinggroup/platform/internal/config"
	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/handlers"
	appMiddleware "github.com/buyinggroup/platform/internal/middleware"
	"github.com/buyinggroup/platform/internal/payments"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/go-chi/httprate"
)

// apiHandlers is every HTTP handler the router mounts.
type apiHandlers struct {
	auth           *handlers.AuthHandler
	product        *handlers.ProductHandler
	cart           *handlers.CartHandler
	order          *handlers.OrderHandler
	credit         *handlers.CreditHandler
	vendor         *handlers.VendorHandler
	refund         *handlers.RefundHandler
	health         *handlers.HealthHandler
	accounting     *handlers.AccountingHandler
	notification   *handlers.NotificationHandler
	referral       *handlers.ReferralHandler
	sellerReferral *handlers.SellerReferralHandler
	chat           *handlers.ChatHandler
	driver         *handlers.DriverHandler
	user           *handlers.UserHandler
	admin          *handlers.AdminHandler
	payout         *handlers.PayoutHandler
	commission     *handlers.CommissionHandler
	buyer          *handlers.BuyerHandler
	voiceOrder     *handlers.VoiceOrderHandler
	shoppingList   *handlers.ShoppingListHandler
	upload         *handlers.UploadHandler
	ticket         *handlers.TicketHandler
	uk             *handlers.UKHandler
	review         *handlers.ReviewHandler
	faq            *handlers.FAQHandler
	alert          *handlers.AlertHandler
	marketing      *handlers.MarketingHandler
	loyalty        *handlers.LoyaltyHandler
	groupBuy       *handlers.GroupBuyHandler
	reorder        *handlers.ReorderHandler
	sync           *handlers.SyncHandler
	preferences    *handlers.PreferencesHandler
}

// routerDeps is what newRouter needs besides the handlers.
type routerDeps struct {
	cfg           *config.Config
	db            *sql.DB // VendorMiddleware resolves the caller's vendor
	authService   *core.AuthService
	hub           *ws.Hub
	stripe        *payments.StripeService // nil when Stripe is not configured
	stripeWebhook *handlers.StripeWebhook
	uploadDir     string
	h             apiHandlers
}

// newRouter builds the HTTP routing tree. It fails, instead of silently
// shadowing a handler, if a method+path is registered twice.
func newRouter(d routerDeps) (http.Handler, error) {
	h := d.h
	r := newStrictRouter()

	// Base middleware
	proxyCIDRs := d.cfg.Server.TrustedProxyCIDRs
	if len(proxyCIDRs) == 0 {
		proxyCIDRs = appMiddleware.DefaultTrustedProxies
	}
	trustedProxies, err := appMiddleware.ParsePrefixes(proxyCIDRs)
	if err != nil {
		return nil, fmt.Errorf("invalid TRUSTED_PROXY_CIDRS: %w", err)
	}

	r.Use(middleware.RequestID)
	r.Use(appMiddleware.RealIP(trustedProxies))
	r.Use(appMiddleware.RequestLogger) // Use our custom structured logger
	r.Use(appMiddleware.SentryRecoverer)
	r.Use(middleware.Timeout(60 * time.Second))

	// Maintenance mode check
	r.Use(handlers.MaintenanceModeMiddleware(d.cfg.Features.MaintenanceMode))

	// A wildcard origin with credentials would let any site make
	// authenticated requests (and it also satisfies the CSRF origin check),
	// so production refuses to start with one.
	allowedOrigins := d.cfg.CORS.AllowedOrigins
	for _, origin := range allowedOrigins {
		if origin == "*" && d.cfg.IsProduction() {
			return nil, errors.New("CORS_ALLOWED_ORIGINS must not contain * in production")
		}
	}
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   allowedOrigins,
		AllowedMethods:   d.cfg.CORS.AllowedMethods,
		AllowedHeaders:   d.cfg.CORS.AllowedHeaders,
		ExposedHeaders:   []string{"Link", "X-Request-ID"},
		AllowCredentials: d.cfg.CORS.AllowCredentials,
		MaxAge:           d.cfg.CORS.MaxAge,
	}))

	// Global rate limit per client IP (RemoteAddr, as resolved by RealIP).
	r.Use(httprate.LimitByIP(100, 1*time.Minute))
	r.Use(appMiddleware.CSRFMiddleware(d.cfg)) // CSRF Protection
	// 10 MB request body cap (uploads included).
	r.Use(appMiddleware.BodyLimitMiddleware(10 * 1024 * 1024))

	// Security headers.
	r.Use(func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("X-Content-Type-Options", "nosniff")
			w.Header().Set("X-Frame-Options", "DENY")
			w.Header().Set("X-XSS-Protection", "1; mode=block")
			if d.cfg.IsProduction() {
				w.Header().Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
			}
			next.ServeHTTP(w, r)
		})
	})

	// Serve uploaded files (random names) without directory listings:
	// GET /uploads/ used to list every proof-of-delivery photo.
	r.Handle("/uploads/*", http.StripPrefix("/uploads", http.FileServer(appMiddleware.FilesOnly(http.Dir(d.uploadDir)))))

	// Health check endpoints (no auth required)
	r.Get("/health", h.health.Health)
	r.Get("/ready", h.health.Ready)
	r.Get("/live", h.health.Live)

	// Stripe webhook: no session auth, the payload signature is verified.
	// CSRF middleware exempts /webhook/*, and Caddy proxies it.
	if d.stripe != nil && d.stripeWebhook != nil {
		r.Post("/webhook/stripe", d.stripe.WebhookHandler(d.stripeWebhook.Process))
	}

	// API routes
	r.Route("/api/v1", func(r chi.Router) {
		r.Route("/auth", func(r chi.Router) {
			// Credential endpoints: 20 attempts per 15 minutes per client IP
			// against password guessing. Refresh and logout are called by
			// every open tab and only get the global limit.
			r.Group(func(r chi.Router) {
				r.Use(httprate.LimitByIP(20, 15*time.Minute))
				r.Post("/register", h.auth.RegisterWithEmail)
				r.Post("/login", h.auth.LoginWithEmail)

				// Phone OTP login is off unless FEATURE_OTP_AUTH=true: no SMS
				// provider is wired in, so in production it could only be abused.
				if d.cfg.Features.EnableOTPAuth {
					r.Post("/request-otp", h.auth.RequestOTP)
					r.Post("/verify-otp", h.auth.VerifyOTP)
				}
			})
			r.Post("/logout", h.auth.Logout)
			r.Post("/refresh", h.auth.RefreshToken)
		})

		// Public product catalog
		r.Get("/products", h.product.ListProducts)
		r.Get("/products/{id}", h.product.GetProduct)
		r.Get("/categories", h.product.ListCategories)

		// Vendors (public listing)
		r.Get("/vendors", h.vendor.ListVendors)
		r.Get("/vendors/{id}", h.vendor.GetVendor)
		r.Get("/vendors/{id}/products", h.product.ListVendorProducts)

		// UK Features - Public routes
		r.Get("/products/barcode/{ean}", h.uk.GetProductByBarcode)
		r.Get("/products/clearance", h.uk.GetClearanceProducts)
		r.Post("/validate/postcode", h.uk.ValidatePostcode)

		// Product Reviews & FAQs (public read)
		r.Get("/products/{id}/reviews", h.review.GetReviews)
		r.Get("/products/{id}/faqs", h.faq.GetFAQs)
		r.Get("/faqs", h.faq.GetGlobalFAQs)

		// Marketing (public - exit intent popup)
		r.Post("/marketing/subscribe", h.marketing.Subscribe)
		r.Post("/marketing/unsubscribe", h.marketing.Unsubscribe)
		r.Post("/marketing/validate-discount", h.marketing.ValidateDiscount)

		// Group Buy (public browsing)
		r.Get("/group-buys", h.groupBuy.ListGroupBuys)
		r.Get("/group-buys/{id}", h.groupBuy.GetGroupBuy)

		// Protected routes (require authentication)
		r.Group(func(r chi.Router) {
			r.Use(handlers.AuthMiddleware(d.authService))

			// User profile
			r.Get("/me", h.auth.GetProfile)
			r.Put("/me", h.auth.UpdateProfile)
			r.Post("/me/complete-registration", h.auth.Register)
			r.Post("/me/change-password", h.auth.ChangePassword)

			// User Addresses
			r.Get("/user/addresses", h.user.GetAddresses)
			r.Post("/user/addresses", h.user.AddAddress)
			r.Delete("/user/addresses/{id}", h.user.DeleteAddress)
			r.Put("/user/addresses/{id}/default", h.user.SetDefaultAddress)

			// User Preferences (Express Checkout)
			r.Get("/user/preferences", h.preferences.GetPreferences)
			r.Put("/user/preferences", h.preferences.UpdatePreferences)

			// Cart (multi-vendor split cart)
			r.Get("/cart", h.cart.GetCart)
			r.Post("/cart/items", h.cart.AddItem)
			r.Put("/cart/items/{productId}", h.cart.UpdateItem)
			r.Delete("/cart/items/{productId}", h.cart.RemoveItem)
			r.Delete("/cart", h.cart.ClearCart)
			r.Get("/cart/checkout-ready", h.cart.GetCheckoutReady)

			// Orders (per-vendor checkout)
			r.Post("/orders", h.order.CreateOrder)
			r.Post("/orders/quick", h.order.QuickOrder)
			r.Post("/orders/sync", h.sync.SyncOrders) // Offline sync endpoint
			r.Get("/orders", h.order.ListMyOrders)
			r.Get("/orders/{id}", h.order.GetOrder)
			r.Delete("/orders/{id}", h.order.CancelOrder)
			r.Post("/orders/{id}/checkout", h.order.CreateCheckoutSession)
			r.Post("/orders/{id}/verify-delivery", h.order.VerifyDelivery)

			// Voice Orders (AI-powered voice-to-order)
			r.Post("/orders/voice", h.voiceOrder.UploadVoiceOrder)
			r.Get("/orders/voice/{id}", h.voiceOrder.GetVoiceOrder)
			r.Post("/orders/voice/{id}/confirm", h.voiceOrder.ConfirmVoiceOrder)

			// Refunds (buyer side)
			r.Post("/refunds", h.refund.CreateRefund)
			r.Get("/refunds", h.refund.ListRefunds)
			r.Get("/refunds/{id}", h.refund.GetRefund)

			// Credit Line (BNPL)
			r.Get("/credit", h.credit.GetCreditSummary)
			r.Post("/credit/check", h.credit.CheckEligibility)
			r.Get("/credit/transactions", h.credit.GetTransactions)
			r.Get("/credit/invoices", h.credit.GetInvoices)

			// Accounting (Built-in Bookkeeping)
			r.Get("/accounting/dashboard", h.accounting.GetDashboard)
			r.Get("/accounting/profit-loss", h.accounting.GetProfitLoss)
			r.Get("/accounting/categories", h.accounting.GetCategories)
			r.Post("/accounting/expenses", h.accounting.CreateExpense)
			r.Get("/accounting/expenses", h.accounting.GetExpenses)
			r.Get("/accounting/expenses/{id}", h.accounting.GetExpense)
			r.Put("/accounting/expenses/{id}", h.accounting.UpdateExpense)
			r.Delete("/accounting/expenses/{id}", h.accounting.DeleteExpense)

			// UK Features - Protected routes
			// GDPR
			r.Post("/me/request-deletion", h.uk.RequestDataDeletion)
			r.Get("/me/data-export", h.uk.ExportUserData)

			// Smart Reordering
			r.Get("/orders/frequent-items", h.uk.GetFrequentItems)

			// Integrations (Xero/QuickBooks)
			r.Get("/integrations/status", h.uk.GetIntegrationStatus)
			r.Get("/integrations/xero/auth-url", h.uk.GetXeroAuthURL)
			r.Get("/integrations/xero/callback", h.uk.XeroCallback)
			r.Delete("/integrations/xero", h.uk.DisconnectXero)

			// Notifications
			r.Get("/notifications", h.notification.ListNotifications)
			r.Put("/notifications/{id}/read", h.notification.MarkRead)
			r.Put("/notifications/read-all", h.notification.MarkAllRead)
			r.Post("/notifications/push/subscribe", h.notification.SubscribePush)
			r.Post("/notifications/push/unsubscribe", h.notification.UnsubscribePush)
			r.Get("/settings/notifications", h.notification.GetPreferences) // Using this path as requested in plan
			r.Put("/settings/notifications", h.notification.UpdatePreferences)

			// Referrals
			r.Get("/referrals", h.referral.ListReferrals)
			r.Post("/referrals", h.referral.CreateReferral)
			r.Get("/referrals/stats", h.referral.GetStats)

			// Wishlist
			r.Get("/wishlist", h.buyer.GetWishlist)
			r.Post("/wishlist", h.buyer.AddToWishlist)
			r.Delete("/wishlist/{id}", h.buyer.RemoveFromWishlist)

			// Shopping Lists (Advanced)
			r.Post("/shopping-lists", h.shoppingList.CreateList)
			r.Get("/shopping-lists", h.shoppingList.GetUserLists)
			r.Get("/shopping-lists/{id}", h.shoppingList.GetListDetail)
			r.Delete("/shopping-lists/{id}", h.shoppingList.DeleteList)
			r.Post("/shopping-lists/{id}/items", h.shoppingList.AddItem)
			r.Delete("/shopping-lists/{id}/items/{itemId}", h.shoppingList.RemoveItem)

			// Reviews (authenticated - create/vote)
			r.Post("/products/{id}/reviews", h.review.CreateReview)
			r.Post("/reviews/{id}/helpful", h.review.VoteHelpful)
			r.Post("/faqs/{id}/helpful", h.faq.VoteHelpful)

			// Price Alerts
			r.Post("/products/{id}/price-alert", h.alert.ToggleAlert)
			r.Get("/products/{id}/price-alert", h.alert.CheckAlertStatus)
			r.Get("/me/price-alerts", h.alert.ListUserAlerts)

			// Advanced Delivery Tracking
			r.Get("/orders/{id}/tracking", h.buyer.GetDeliveryTracking)

			// Invoice Management
			r.Get("/orders/{id}/invoice", h.buyer.GetInvoice)

			// Chat

			// Chat
			r.Get("/messages", h.chat.GetMessages)
			r.Get("/messages/conversations", h.chat.GetConversations)
			r.Post("/messages", h.chat.SendMessage)

			// Support Tickets
			r.Post("/tickets", h.ticket.CreateTicket)
			r.Post("/tickets/suggest", h.ticket.SuggestSolutions)
			r.Get("/tickets", h.ticket.GetMyTickets)

			// Group Buy (authenticated)
			r.Post("/group-buys/{id}/join", h.groupBuy.JoinGroupBuy)
			r.Delete("/group-buys/{id}/leave", h.groupBuy.LeaveGroupBuy)
			r.Get("/group-buys/{id}/participation", h.groupBuy.CheckParticipation)
			r.Get("/my/group-buys", h.groupBuy.GetMyGroupBuys)

			// Loyalty Points
			r.Get("/loyalty/balance", h.loyalty.GetBalance)
			r.Get("/loyalty/history", h.loyalty.GetHistory)
			r.Get("/loyalty/rewards", h.loyalty.GetRewards)
			r.Post("/loyalty/redeem", h.loyalty.RedeemReward)

			// Smart reordering
			r.Get("/reorder/suggestions", h.reorder.GetSuggestions)
			r.Post("/reorder/quick-add", h.reorder.QuickAddToCart)
			r.Post("/reorder/skip", h.reorder.SkipSuggestion)
			r.Post("/reorder/update-patterns", h.reorder.UpdatePatterns)
		})

		// Driver routes
		r.Route("/driver", func(r chi.Router) {
			r.Use(handlers.AuthMiddleware(d.authService))
			// Driver role restriction enabled
			r.Use(handlers.DriverMiddleware)

			r.Get("/dashboard", h.driver.GetDashboard)

			// Available jobs
			r.Get("/available-jobs", h.driver.GetAvailableJobs)
			r.Post("/jobs/accept", h.driver.AcceptJob)
			r.Post("/jobs/decline", h.driver.DeclineJob)

			// Deliveries
			r.Get("/deliveries", h.driver.GetDeliveries)
			r.Get("/deliveries/{id}", h.driver.GetDelivery)
			r.Post("/deliveries/{id}/start", h.driver.StartDelivery)
			r.Post("/deliveries/{id}/complete", h.driver.CompleteDelivery)
			r.Post("/deliveries/{id}/fail", h.driver.FailDelivery)
			r.Post("/location", h.driver.UpdateLocation)

			// Earnings & Performance
			r.Get("/earnings", h.driver.GetEarnings)
			r.Get("/performance", h.driver.GetPerformance)

			r.Get("/analytics", h.driver.GetDriverAnalytics)
			r.Get("/delivery-stats", h.driver.GetDeliveryStats)
			r.Get("/notification-preferences", h.driver.GetNotificationPreferences)
			r.Put("/notification-preferences", h.driver.UpdateNotificationPreferences)

			r.Post("/upload", h.upload.UploadImage)
		})

		// Vendor/Seller routes
		r.Route("/seller", func(r chi.Router) {
			r.Use(handlers.AuthMiddleware(d.authService))
			// Profile (Bootstrap - No VendorMiddleware required)
			r.Get("/profile", h.vendor.GetMyVendorProfile)

			// Protected Vendor Routes
			r.Group(func(r chi.Router) {
				r.Use(handlers.VendorMiddleware(d.db))

				// Dashboard
				r.Get("/dashboard", h.vendor.GetDashboard)

				// Profile
				// r.Get("/profile", h.vendor.GetMyVendorProfile) // Moved up
				r.Put("/profile", h.vendor.UpdateMyVendorProfile)

				// Products
				r.Get("/products", h.vendor.ListProducts)
				r.Get("/products/{id}", h.vendor.GetProduct)
				r.Post("/products", h.vendor.CreateProduct)
				r.Post("/products/import", h.vendor.ImportProducts)
				r.Put("/products/{id}", h.vendor.UpdateProduct)
				r.Delete("/products/{id}", h.vendor.DeleteProduct)

				// Product Variants
				r.Post("/products/{id}/variants", h.vendor.CreateVariant)
				r.Put("/products/variants/{id}", h.vendor.UpdateVariant)
				r.Delete("/products/variants/{id}", h.vendor.DeleteVariant)

				// Orders
				r.Get("/orders", h.vendor.ListOrders)
				r.Get("/orders/{id}", h.vendor.GetOrder)
				r.Patch("/orders/{id}/status", h.vendor.UpdateOrderStatus)

				// Refunds (vendor side)
				r.Get("/refunds", h.refund.ListVendorRefunds)
				r.Post("/refunds/{id}/approve", h.refund.ApproveRefund)
				r.Post("/refunds/{id}/reject", h.refund.RejectRefund)

				// Payouts
				r.Get("/payouts", h.vendor.ListPayouts)
				r.Post("/payouts/request", h.payout.RequestPayout)

				// Seller Referrals (Fee Waiver)
				r.Get("/referrals/link", h.sellerReferral.GetReferralLink)
				r.Get("/referrals/stats", h.sellerReferral.GetReferralStats)

				// Enhanced Payouts
				r.Get("/payouts/balance", h.payout.GetVendorBalance)
				r.Get("/payouts/history", h.payout.GetPayoutHistory)

				// Inventory Alerts
				r.Get("/inventory/alerts", h.payout.GetInventoryAlerts)
				r.Put("/products/{id}/stock-threshold", h.payout.UpdateStockThreshold)

				// Marketing Tools
				r.Post("/coupons", h.payout.CreateCoupon)
				r.Get("/coupons", h.payout.GetVendorCoupons)
				r.Put("/products/{id}/featured", h.payout.ToggleFeaturedProduct)

				// Commission Dashboard
				r.Get("/commissions", h.commission.GetVendorCommissionSummary)
				r.Get("/commissions/pending", h.commission.GetPendingCommissions)
				r.Get("/commissions/invoices", h.commission.GetVendorInvoices)

				// Group Buy Management
				r.Post("/group-buys", h.groupBuy.CreateGroupBuy)
				r.Get("/group-buys", h.groupBuy.GetVendorGroupBuys)
				r.Delete("/group-buys/{id}", h.groupBuy.CancelGroupBuy)
			})
		})

		// Admin routes
		r.Route("/admin", func(r chi.Router) {
			r.Use(handlers.AuthMiddleware(d.authService))
			r.Use(handlers.AdminMiddleware)

			// System info (protected)
			r.Get("/system/info", h.health.Info)
			r.Get("/system/metrics", h.health.Metrics)

			// User management
			r.Get("/users/{id}", h.admin.GetUserDetail)
			r.Put("/users/{id}", h.admin.UpdateUser)
			r.Put("/users/{id}/status", h.admin.UpdateUserStatus)
			r.Get("/users/{id}/orders", h.admin.GetUserOrders)

			// Vendor management
			r.Get("/vendors/{id}/detail", h.admin.GetVendorDetail)
			r.Put("/vendors/{id}/detail", h.admin.UpdateVendor)
			r.Put("/vendors/{id}/commission", h.admin.UpdateVendorCommission)
			r.Get("/vendors/{id}/payouts", h.admin.GetVendorPayouts)

			// Admin
			r.Get("/analytics", h.admin.GetAnalytics)
			r.Get("/settings", h.admin.GetSettings)
			r.Put("/settings", h.admin.UpdateSettings)
			r.Get("/categories", h.admin.GetCategories)
			r.Post("/categories", h.admin.CreateCategory)
			r.Put("/categories/{id}", h.admin.UpdateCategory)
			r.Delete("/categories/{id}", h.admin.DeleteCategory)

			// Audit log
			r.Get("/audit-logs", h.admin.GetAuditLogs)

			// Vendor management
			r.Get("/vendors", h.vendor.AdminListVendors)
			r.Post("/vendors", h.admin.CreateVendor)
			r.Get("/vendors/performance", h.vendor.AdminGetVendorPerformance)
			r.Post("/vendors/{id}/approve", h.vendor.ApproveVendor)
			r.Post("/vendors/{id}/suspend", h.vendor.SuspendVendor)
			r.Put("/vendors/{id}", h.vendor.AdminUpdateVendor)

			// Admin Product Management
			r.Get("/products", h.product.ListProducts) // List all products for admin
			r.Post("/products", h.vendor.AdminCreateProduct)
			r.Post("/products/import", h.vendor.AdminImportProducts)

			// User management
			r.Get("/users", h.admin.ListUsers)
			r.Post("/users", h.admin.CreateUser)
			r.Get("/drivers", h.auth.AdminListDrivers)
			r.Get("/drivers/locations", h.driver.AdminGetDriverLocations)

			// Credit management
			r.Get("/users/{id}/credit", h.credit.AdminGetUserCredit)
			r.Post("/credit/invoices/{id}/mark-paid", h.credit.AdminMarkInvoicePaid)
			r.Put("/users/{id}/credit-limit", h.credit.AdminUpdateCreditLimit)

			// Dashboard stats
			r.Get("/stats", h.vendor.AdminGetStats)

			// All orders
			r.Get("/orders", h.order.AdminListOrders)
			r.Post("/orders/{id}/assign-driver", h.order.AssignDriver)
			r.Post("/orders/{id}/cancel", h.order.AdminCancelOrder)
			r.Put("/orders/{id}/status", h.order.AdminUpdateOrderStatus)

			// Disputes (Refunds)
			r.Get("/disputes", h.refund.AdminListRefunds)
			r.Get("/disputes/{id}", h.refund.AdminGetRefund)
			r.Post("/disputes/{id}/resolve", h.refund.AdminResolveRefund)
			r.Post("/disputes/{id}/process", h.refund.AdminProcessRefund)
			r.Get("/refunds/pending", func(w http.ResponseWriter, r *http.Request) {
				// Wrapper for pending refunds
				q := r.URL.Query()
				q.Set("status", "pending")
				r.URL.RawQuery = q.Encode()
				h.refund.AdminListRefunds(w, r)
			})

			// Revenue & Finance
			r.Get("/revenue/dashboard", h.accounting.AdminGetRevenueBreakdown)

			// Commission Management
			r.Get("/commissions/pending", h.commission.AdminGetAllPendingCommissions)
			r.Post("/commissions/invoice", h.commission.AdminGenerateInvoice)
			r.Patch("/commissions/invoices/{id}/paid", h.commission.AdminMarkInvoicePaid)
			r.Put("/vendors/{vendorId}/commission-rate", h.commission.AdminUpdateCommissionRate)
		})
		// WebSocket endpoint
		r.Get("/ws", func(w http.ResponseWriter, r *http.Request) {
			token := ""
			cookie, err := r.Cookie("access_token")
			if err == nil {
				token = cookie.Value
			}

			// Browser clients should authenticate with HttpOnly cookies. Non-browser
			// clients may use Sec-WebSocket-Protocol in the form:
			// "access_token, <token>".
			if token == "" {
				protocol := r.Header.Get("Sec-WebSocket-Protocol")
				if protocol != "" {
					parts := strings.Split(protocol, ",")
					for i, part := range parts {
						part = strings.TrimSpace(part)
						if part == "access_token" && i+1 < len(parts) {
							token = strings.TrimSpace(parts[i+1])
							break
						}
					}
				}
			}

			if token == "" {
				http.Error(w, "Token required via Cookie or Sec-WebSocket-Protocol", http.StatusUnauthorized)
				return
			}

			user, err := d.authService.ValidateToken(token)
			if err != nil {
				http.Error(w, "Invalid token", http.StatusUnauthorized)
				return
			}

			ws.ServeWs(d.hub, w, r, user.ID, user.IsAdmin)
		})
	})

	if dups := r.duplicates(); len(dups) > 0 {
		return nil, fmt.Errorf("duplicate routes: %s", strings.Join(dups, ", "))
	}
	return r, nil
}
