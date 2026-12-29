package main

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"github.com/buyinggroup/platform/internal/api/ws"
	"github.com/buyinggroup/platform/internal/cache"
	"github.com/buyinggroup/platform/internal/config"
	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/handlers"
	"github.com/buyinggroup/platform/internal/hokodo"
	"github.com/buyinggroup/platform/internal/jobs"
	"github.com/buyinggroup/platform/internal/logger"
	appMiddleware "github.com/buyinggroup/platform/internal/middleware"
	"github.com/buyinggroup/platform/internal/payments"
	"github.com/buyinggroup/platform/internal/platform/background"
	platformCache "github.com/buyinggroup/platform/internal/platform/cache"
	"github.com/buyinggroup/platform/internal/platform/database"
	"github.com/joho/godotenv"
)

// Version is set at build time
var Version = "1.0.0"

func main() {
	// Load .env file from the current directory.
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using environment variables")
	}

	// Load configuration
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Failed to load configuration: %v", err)
	}

	// Initialize structured logger
	logCfg := logger.LoggerConfig{
		Level:       "info",
		Format:      "json",
		Output:      os.Stdout,
		ServiceName: "wholedropp-api",
		Environment: "development",
	}
	if cfg.IsProduction() {
		logCfg.Level = "info"
	} else {
		logCfg.Level = "debug"
		logCfg.Format = "text"
	}
	appLogger := logger.New(logCfg)
	logger.SetDefault(appLogger)
	appLogger.Info("Starting application",
		"version", Version,
	)

	// Sentry error reporting (no-op when SENTRY_DSN is unset)
	if err := appMiddleware.InitSentry(os.Getenv("SENTRY_DSN"), os.Getenv("APP_ENV")); err != nil {
		appLogger.Warn("Sentry init failed, continuing without error reporting", "error", err)
	}

	// Initialize database connection
	db, err := database.NewPostgresDB(cfg.Database)
	if err != nil {
		appLogger.Error("Failed to connect to database", "error", err)
		os.Exit(1)
	}
	defer db.Close()
	appLogger.Info("Database connected successfully")

	// Initialize Redis
	redisCache, err := platformCache.NewRedisCache(cfg.Redis)
	if err != nil {
		appLogger.Error("Failed to connect to Redis", "error", err)
		os.Exit(1)
	}
	defer redisCache.Close()
	appLogger.Info("Redis connected successfully")

	productCache := cache.NewProductCache(redisCache)

	// Initialize Stripe payment service
	var stripeService *payments.StripeService
	if cfg.Stripe.SecretKey != "" {
		stripeService = payments.NewStripeService(&cfg.Stripe, appLogger)
		appLogger.Info("Stripe payment service initialized")
	} else {
		appLogger.Warn("Stripe not configured - payment features disabled")
	}

	// Initialize Hokodo B2B Credit service
	var hokodoClient *hokodo.Client
	hokodoAPIKey := os.Getenv("HOKODO_API_KEY")
	hokodoSandbox := os.Getenv("HOKODO_SANDBOX") == "true"
	if hokodoAPIKey != "" {
		hokodoClient = hokodo.NewClient(hokodoAPIKey, hokodoSandbox)
		appLogger.Info("Hokodo B2B credit service initialized",
			"sandbox", hokodoSandbox,
		)
	} else {
		appLogger.Warn("Hokodo not configured - B2B credit features disabled")
	}

	// Initialize UK-specific services first (needed for core)
	productService := core.NewProductService(db.DB(), productCache)
	gdprService := core.NewGDPRService(db.DB())
	vatService := core.NewVATService(db.DB())
	geoService := core.NewGeoService()
	integrationService := core.NewIntegrationService(
		db.DB(),
		cfg.Integrations.XeroClientID,
		cfg.Integrations.XeroSecret,
		cfg.Integrations.XeroRedirectURI,
	)

	// Initialize WebSocket Hub
	hub := ws.NewHub()
	go hub.Run()

	// Initialize core services
	emailService := core.NewEmailService(&cfg.Email)
	authService := core.NewAuthService(db.DB(), cfg.Auth.JWTSecret, redisCache)
	creditService := core.NewCreditService(db.DB())
	cartService := core.NewCartService(db.DB(), productCache)
	loyaltyService := core.NewLoyaltyService(db.DB())
	// Emails, Xero sync, loyalty points and voice transcription run here,
	// off the request path; Shutdown drains them on exit.
	bg := background.New(8, 1000, 5*time.Minute, appLogger)
	orderService := core.NewOrderService(db.DB(), cartService, creditService, integrationService, loyaltyService, emailService, appLogger, bg)
	refundService := core.NewRefundService(db.DB(), creditService, appLogger)

	// Card refunds call Stripe; without Stripe they wait as "approved".
	// BNPL refunds settle synchronously inside the service; card refunds call
	// Stripe here and fall back to 'approved' (async) when Stripe is disabled.
	if stripeService != nil {
		svc := stripeService
		refundService.SetStripeRefundFunc(func(ctx context.Context, paymentIntentID string, amount float64, idempotencyKey string) (string, error) {
			resp, err := svc.CreateRefund(ctx, payments.RefundRequest{
				PaymentIntentID: paymentIntentID,
				Amount:          amount,
				Reason:          "requested_by_customer",
				IdempotencyKey:  idempotencyKey,
			})
			if err != nil {
				return "", err
			}
			return resp.RefundID, nil
		})
	}
	accountingService := core.NewAccountingService(db.DB())
	notificationService := core.NewNotificationService(db.DB(), hub, cfg.Push.VAPIDPublic, cfg.Push.VAPIDPrivate)
	referralService := core.NewReferralService(db.DB(), emailService, bg)
	chatService := core.NewChatService(db.DB())
	driverService := core.NewDriverService(db.DB())
	ticketService := core.NewTicketService(db.DB())
	addressService := core.NewAddressService(db.DB())

	// Initialize handlers
	// Initialize handlers
	authHandler := handlers.NewAuthHandler(authService, cfg.IsProduction(), cfg.Auth.OTPEchoInResponse)
	productHandler := handlers.NewProductHandler(db.DB(), productService)
	cartHandler := handlers.NewCartHandler(cartService)
	orderHandler := handlers.NewOrderHandler(orderService, notificationService, stripeService, hub)
	creditHandler := handlers.NewCreditHandler(creditService, hokodoClient)
	vendorHandler := handlers.NewVendorHandler(db.DB(), orderService, productService, notificationService, hub)
	refundHandler := handlers.NewRefundHandler(refundService, notificationService, hub)
	healthHandler := handlers.NewHealthHandler(db.DB(), Version)
	accountingHandler := handlers.NewAccountingHandler(accountingService)
	notificationHandler := handlers.NewNotificationHandler(notificationService)
	referralHandler := handlers.NewReferralHandler(referralService)
	publicURL := os.Getenv("FRONTEND_URL")
	if publicURL == "" {
		publicURL = "http://localhost:3000"
	}
	sellerReferralHandler := handlers.NewSellerReferralHandler(db.DB(), publicURL)
	chatHandler := handlers.NewChatHandler(chatService, hub)
	driverHandler := handlers.NewDriverHandler(driverService, orderService)
	userHandler := handlers.NewUserHandler(addressService)

	// Settings service
	settingsService := core.NewSettingsService(db.DB())

	// Admin service and handler
	adminService := core.NewAdminService(db.DB())
	adminService.SetSessionInvalidator(authService.InvalidateSession)
	gdprService.SetSessionInvalidator(authService.InvalidateSession)
	adminHandler := handlers.NewAdminHandler(adminService, settingsService)

	payoutService := core.NewPayoutService(db.DB())
	payoutHandler := handlers.NewPayoutHandler(payoutService, notificationService, hub)

	// Commission service and handler (Vendor Commission System)
	commissionService := core.NewCommissionService(db.DB())
	commissionHandler := handlers.NewCommissionHandler(commissionService)

	buyerService := core.NewWishlistService(db.DB())
	buyerHandler := handlers.NewBuyerHandler(buyerService)

	voiceOrderHandler := handlers.NewVoiceOrderHandler(db.DB(), bg)
	shoppingListService := core.NewShoppingListService(db.DB())
	shoppingListHandler := handlers.NewShoppingListHandler(shoppingListService)

	uploadHandler := handlers.NewUploadHandler()
	ticketHandler := handlers.NewTicketHandler(ticketService)

	// UK Features handler
	// Separate key per purpose, derived from the JWT secret.
	oauthStateKey := hmac.New(sha256.New, []byte(cfg.Auth.JWTSecret))
	oauthStateKey.Write([]byte("oauth-state"))
	ukHandler := handlers.NewUKHandler(productService, gdprService, integrationService, vatService, geoService, oauthStateKey.Sum(nil))

	// UI Enhancement handlers (Reviews, FAQs, Alerts, Marketing)
	reviewHandler := handlers.NewReviewHandler(db.DB())
	faqHandler := handlers.NewFAQHandler(db.DB())
	alertHandler := handlers.NewAlertHandler(db.DB())
	marketingHandler := handlers.NewMarketingHandler(db.DB())
	loyaltyHandler := handlers.NewLoyaltyHandler(db.DB())

	// Group Buy service and handler
	groupBuyService := core.NewGroupBuyService(db.DB())
	groupBuyHandler := handlers.NewGroupBuyHandler(groupBuyService)

	// Smart Reordering Handler
	reorderService := core.NewReorderService(db.DB())
	reorderHandler := handlers.NewReorderHandler(reorderService, cartService)

	// Initialize Scheduler (Auto-Pilot & Pricing)
	// Background work stops when bgCtx is cancelled during shutdown.
	bgCtx, stopBackground := context.WithCancel(context.Background())
	defer stopBackground()
	scheduler := jobs.NewScheduler(db.DB(), appLogger, jobs.DefaultJobs(db.DB(), orderService, reorderService, notificationService)...)
	scheduler.Start(bgCtx)

	// Offline Sync Handler
	syncHandler := handlers.NewSyncHandler(orderService)

	// User Preferences Handler (Express Checkout)
	preferencesHandler := handlers.NewPreferencesHandler(db.DB())

	var stripeWebhook *handlers.StripeWebhook
	if stripeService != nil {
		stripeWebhook = handlers.NewStripeWebhook(orderService, core.NewStripeEventLog(db.DB()))
	}

	workDir, _ := os.Getwd()
	uploadDir := filepath.Join(workDir, "uploads")
	if err := os.MkdirAll(uploadDir, 0o755); err != nil {
		appLogger.Error("Failed to create uploads directory", "error", err)
		os.Exit(1)
	}

	router, err := newRouter(routerDeps{
		cfg:           cfg,
		db:            db.DB(),
		authService:   authService,
		hub:           hub,
		stripe:        stripeService,
		stripeWebhook: stripeWebhook,
		uploadDir:     uploadDir,
		h: apiHandlers{
			auth:           authHandler,
			product:        productHandler,
			cart:           cartHandler,
			order:          orderHandler,
			credit:         creditHandler,
			vendor:         vendorHandler,
			refund:         refundHandler,
			health:         healthHandler,
			accounting:     accountingHandler,
			notification:   notificationHandler,
			referral:       referralHandler,
			sellerReferral: sellerReferralHandler,
			chat:           chatHandler,
			driver:         driverHandler,
			user:           userHandler,
			admin:          adminHandler,
			payout:         payoutHandler,
			commission:     commissionHandler,
			buyer:          buyerHandler,
			voiceOrder:     voiceOrderHandler,
			shoppingList:   shoppingListHandler,
			upload:         uploadHandler,
			ticket:         ticketHandler,
			uk:             ukHandler,
			review:         reviewHandler,
			faq:            faqHandler,
			alert:          alertHandler,
			marketing:      marketingHandler,
			loyalty:        loyaltyHandler,
			groupBuy:       groupBuyHandler,
			reorder:        reorderHandler,
			sync:           syncHandler,
			preferences:    preferencesHandler,
		},
	})
	if err != nil {
		appLogger.Error("Failed to build router", "error", err)
		os.Exit(1)
	}

	// Create server
	server := &http.Server{
		Addr:         ":" + cfg.Server.Port,
		Handler:      router,
		ReadTimeout:  cfg.Server.ReadTimeout,
		WriteTimeout: cfg.Server.WriteTimeout,
		IdleTimeout:  60 * time.Second,
	}

	// Start server in goroutine
	go func() {
		appLogger.Info("Server starting",
			"port", cfg.Server.Port,
		)
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			appLogger.Error("Server failed", "error", err)
			os.Exit(1)
		}
	}()

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	appLogger.Info("Shutdown signal received, gracefully stopping...")

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if err := server.Shutdown(ctx); err != nil {
		appLogger.Error("Server forced to shutdown", "error", err)
		os.Exit(1)
	}

	// HTTP is drained; finish queued side effects, then stop the jobs.
	if err := bg.Shutdown(ctx); err != nil {
		appLogger.Warn("Background tasks did not finish", "error", err)
	}
	stopBackground()
	scheduler.Wait()

	appLogger.Info("Server exited gracefully")
}
