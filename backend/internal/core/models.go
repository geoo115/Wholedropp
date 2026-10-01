package core

import (
	"time"
)

// User represents a buyer (shop owner) or admin
type User struct {
	ID                 int    `json:"id"`
	Email              string `json:"email,omitempty"`
	Phone              string `json:"phone,omitempty"`
	BusinessName       string `json:"business_name,omitempty"`
	OwnerName          string `json:"owner_name,omitempty"`
	DeliveryAddress    string `json:"delivery_address,omitempty"`
	Address            string `json:"address,omitempty"`
	Role               string `json:"role,omitempty"`
	VerificationStatus string `json:"verification_status"`
	VerificationNotes  string `json:"verification_notes,omitempty"`
	IsAdmin            bool   `json:"is_admin"`
	VendorID           *int   `json:"vendor_id,omitempty"`
	ReferredByVendorID *int   `json:"referred_by_vendor_id,omitempty"`

	// Credit/BNPL fields
	CreditLimit     float64 `json:"credit_limit"`
	CreditUsed      float64 `json:"credit_used"`
	AvailableCredit float64 `json:"available_credit,omitempty"`
	PaymentTerms    int     `json:"payment_terms"`
	CreditStatus    string  `json:"credit_status"`
	TaxID           string  `json:"tax_id,omitempty"`

	// Stripe fields
	StripeCustomerID       string `json:"stripe_customer_id,omitempty"`
	DefaultPaymentMethodID string `json:"-"`

	// UK Compliance fields
	CompanyNumber string `json:"company_number,omitempty"` // Companies House ID
	VATNumber     string `json:"vat_number,omitempty"`     // UK VAT registration

	// Geolocation for delivery radius
	Latitude  float64 `json:"latitude,omitempty"`
	Longitude float64 `json:"longitude,omitempty"`

	// GDPR tracking
	DeletionRequestedAt *time.Time `json:"deletion_requested_at,omitempty"`
	AnonymizedAt        *time.Time `json:"anonymized_at,omitempty"`

	// Timestamps
	CreatedAt     time.Time  `json:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at,omitempty"`
	LastLoginAt   *time.Time `json:"last_login_at,omitempty"`
	EmailVerified bool       `json:"email_verified,omitempty"`

	// Loyalty
	LoyaltyPointsBalance int    `json:"loyalty_points_balance"`
	LoyaltyTier          string `json:"loyalty_tier"` // Bronze, Silver, Gold

	// Token revocation: bumped on password change to invalidate all JWTs
	TokenVersion int `json:"-"`
}

type OTPCode struct {
	ID        int       `json:"id"`
	Phone     string    `json:"phone"`
	Code      string    `json:"code"`
	ExpiresAt time.Time `json:"expires_at"`
	Used      bool      `json:"used"`
	CreatedAt time.Time `json:"created_at"`
}

type Vendor struct {
	ID               int     `json:"id"`
	UserID           *int    `json:"user_id,omitempty"`
	OwnerID          int     `json:"owner_id,omitempty"` // Alias for user_id for compatibility
	Name             string  `json:"name"`
	Slug             string  `json:"slug,omitempty"` // URL-friendly vendor name
	Description      string  `json:"description,omitempty"`
	LogoURL          string  `json:"logo_url,omitempty"`
	ContactName      string  `json:"contact_name,omitempty"`
	ContactEmail     string  `json:"contact_email,omitempty"`
	ContactPhone     string  `json:"contact_phone,omitempty"`
	Address          string  `json:"address,omitempty"`
	CommissionRate   float64 `json:"commission_rate"`
	MinOrderValue    float64 `json:"min_order_value"`
	DeliveryRadiusKm int     `json:"delivery_radius_km"`
	AllowPickup      bool    `json:"allow_pickup"`
	AllowDelivery    bool    `json:"allow_delivery"`
	Status           string  `json:"status"`
	Rating           float64 `json:"rating"`
	TotalOrders      int     `json:"total_orders"`
	Balance          float64 `json:"balance"`
	StripeAccountID  string  `json:"stripe_account_id,omitempty"`
	IsActive         bool    `json:"is_active"`

	// UK Features - Location & Delivery
	Latitude       float64 `json:"latitude,omitempty"`
	Longitude      float64 `json:"longitude,omitempty"`
	DeliveryFee    float64 `json:"delivery_fee"`
	OperatingHours string  `json:"operating_hours,omitempty"` // JSON string

	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Category struct {
	ID          int    `json:"id"`
	Name        string `json:"name"`
	Slug        string `json:"slug,omitempty"`
	Description string `json:"description,omitempty"`
	ParentID    *int   `json:"parent_id,omitempty"`
	ImageURL    string `json:"image_url,omitempty"`
	SortOrder   int    `json:"sort_order"`
}

type Product struct {
	ID                int     `json:"id"`
	VendorID          int     `json:"vendor_id"`
	Vendor            *Vendor `json:"vendor,omitempty"`
	SKU               string  `json:"sku"`
	Name              string  `json:"name"`
	Description       string  `json:"description,omitempty"`
	CategoryID        *int    `json:"category_id,omitempty"`
	CategoryName      string  `json:"category_name,omitempty"`
	Category          string  `json:"category,omitempty"` // Alias for CategoryName
	UnitType          string  `json:"unit_type"`
	UnitsPerCase      int     `json:"units_per_case"`
	BenchmarkPrice    float64 `json:"benchmark_price"`
	UnitPrice         float64 `json:"unit_price"`
	Price             float64 `json:"price"` // Alias for UnitPrice - frontend compatibility
	WholesaleCost     float64 `json:"wholesale_cost"`
	MinOrderQty       int     `json:"min_order_qty"`
	MaxOrderQty       int     `json:"max_order_qty"`
	StockQty          int     `json:"stock_qty"`
	LowStockThreshold int     `json:"low_stock_threshold"`
	IsAvailable       bool    `json:"is_available"`
	ImageURL          string  `json:"image_url,omitempty"`
	IsActive          bool    `json:"is_active"`

	// UK Features - Scanning, VAT, Clearance
	Barcode       string        `json:"barcode,omitempty"`       // EAN-13 for Scan-to-Order
	VATRate       float64       `json:"vat_rate"`                // UK VAT: 0%, 5%, or 20%
	ExpiryDate    *time.Time    `json:"expiry_date,omitempty"`   // For short-dated stock
	IsClearance   bool          `json:"is_clearance"`            // Clearance/Flash Sale item
	OriginalPrice float64       `json:"original_price"`          // For Was/Now display
	PricingTiers  []ProductTier `json:"pricing_tiers,omitempty"` // Volume discount tiers

	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
	Savings         float64   `json:"savings"`
	SavingsPercent  float64   `json:"savings_percent"`
	DiscountPercent float64   `json:"discount_percent"` // Clearance discount %
	DaysUntilExpiry int       `json:"days_until_expiry,omitempty"`

	// Frontend Compatibility
	VendorName string  `json:"vendor_name,omitempty"`
	OurPrice   float64 `json:"our_price"`

	// Variants
	Variants []Variant `json:"variants,omitempty"`
}

type Variant struct {
	ID         int     `json:"id"`
	ProductID  int     `json:"product_id"`
	SKU        string  `json:"sku"`
	Name       string  `json:"name"`
	Price      float64 `json:"price"`
	StockQty   int     `json:"stock_qty"`
	Attributes string  `json:"attributes,omitempty"` // JSON string
	IsActive   bool    `json:"is_active"`
}

// ProductTier represents volume discount pricing
type ProductTier struct {
	ID        int       `json:"id"`
	ProductID int       `json:"product_id"`
	MinQty    int       `json:"min_qty"`
	UnitPrice float64   `json:"unit_price"`
	CreatedAt time.Time `json:"created_at"`
}

// VATSummary for tax breakdown
type VATSummary struct {
	Rate      float64 `json:"rate"`
	NetAmount float64 `json:"net_amount"`
	VATAmount float64 `json:"vat_amount"`
}

type Cart struct {
	ID          int             `json:"id"`
	UserID      int             `json:"user_id"`
	Items       []CartItem      `json:"items,omitempty"`
	CreatedAt   time.Time       `json:"created_at"`
	UpdatedAt   time.Time       `json:"updated_at"`
	TotalItems  int             `json:"total_items,omitempty"`
	TotalAmount float64         `json:"total_amount,omitempty"`
	Subtotal    float64         `json:"subtotal,omitempty"` // Frontend compatibility
	VendorCarts []VendorSubCart `json:"vendor_carts,omitempty"`
}

type CartItem struct {
	ID         int       `json:"id"`
	CartID     int       `json:"cart_id"`
	ProductID  int       `json:"product_id"`
	Product    *Product  `json:"product,omitempty"`
	VariantID  *int      `json:"variant_id,omitempty"` // Nullable for normal products
	Variant    *Variant  `json:"variant,omitempty"`
	VendorID   int       `json:"vendor_id"`
	VendorName string    `json:"vendor_name,omitempty"` // Frontend compatibility
	Vendor     *Vendor   `json:"vendor,omitempty"`
	Quantity   int       `json:"quantity"`
	UnitPrice  float64   `json:"unit_price"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

type VendorSubCart struct {
	VendorID      int        `json:"vendor_id"`
	VendorName    string     `json:"vendor_name"`
	Items         []CartItem `json:"items"`
	Subtotal      float64    `json:"subtotal"`
	MinOrderValue float64    `json:"min_order_value"`
	MeetsMinimum  bool       `json:"meets_minimum"`
	AmountNeeded  float64    `json:"amount_needed,omitempty"`

	// UK VAT fields
	VATBreakdown []VATSummary `json:"vat_breakdown,omitempty"`
	TotalVAT     float64      `json:"total_vat"`
	GrossTotal   float64      `json:"gross_total"`
}

type Order struct {
	ID                    int         `json:"id"`
	OrderNumber           string      `json:"order_number"`
	UserID                int         `json:"user_id"`
	User                  *User       `json:"user,omitempty"`
	VendorID              int         `json:"vendor_id"`
	Vendor                *Vendor     `json:"vendor,omitempty"`
	VendorName            string      `json:"vendor_name,omitempty"` // For admin display
	Status                string      `json:"status"`
	Subtotal              float64     `json:"subtotal"`
	DeliveryFee           float64     `json:"delivery_fee"`
	TotalAmount           float64     `json:"total_amount"`
	PlatformFee           float64     `json:"platform_fee"`
	VendorPayout          float64     `json:"vendor_payout"`
	PaymentMethod         string      `json:"payment_method"`
	PaymentStatus         string      `json:"payment_status"`
	PaymentReference      string      `json:"payment_reference,omitempty"`
	InvoiceID             *int        `json:"invoice_id,omitempty"`
	DeliveryMethod        string      `json:"delivery_method"`
	DeliveryAddress       string      `json:"delivery_address,omitempty"`
	DeliveryNotes         string      `json:"delivery_notes,omitempty"`
	DeliveryOTP           string      `json:"delivery_otp,omitempty"`
	DeliveryOTPVerifiedAt *time.Time  `json:"delivery_otp_verified_at,omitempty"`
	DeliveryProofURL      string      `json:"delivery_proof_url,omitempty"` // New POD field
	SignatureURL          string      `json:"signature_url,omitempty"`      // New Signature field
	ScheduledDeliveryDate *time.Time  `json:"scheduled_delivery_date,omitempty"`
	ActualDeliveryDate    *time.Time  `json:"actual_delivery_date,omitempty"`
	DriverNotes           string      `json:"driver_notes,omitempty"`
	Items                 []OrderItem `json:"items,omitempty"`

	// UK Features - Logistics
	FulfillmentType string     `json:"fulfillment_type"` // DELIVERY or COLLECT
	DeliveryPIN     string     `json:"delivery_pin,omitempty"`
	GroupID         *string    `json:"group_id,omitempty"` // Links split shipments
	PickupLocation  string     `json:"pickup_location,omitempty"`
	ReadyForPickup  *time.Time `json:"ready_for_pickup_at,omitempty"`

	// UK VAT
	VATAmount    float64      `json:"vat_amount"`
	VATBreakdown []VATSummary `json:"vat_breakdown,omitempty"`

	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type OrderItem struct {
	ID         int       `json:"id"`
	OrderID    int       `json:"order_id"`
	ProductID  int       `json:"product_id"`
	Product    *Product  `json:"product,omitempty"`
	VariantID  *int      `json:"variant_id,omitempty"`
	Quantity   int       `json:"quantity"`
	UnitPrice  float64   `json:"unit_price"`
	TotalPrice float64   `json:"total_price"`
	CreatedAt  time.Time `json:"created_at"`
}

type Transaction struct {
	ID            int       `json:"id"`
	UserID        int       `json:"user_id"`
	Type          string    `json:"type"`
	Amount        float64   `json:"amount"`
	ReferenceID   *int      `json:"reference_id,omitempty"`
	ReferenceType string    `json:"reference_type,omitempty"`
	BalanceAfter  float64   `json:"balance_after"`
	Description   string    `json:"description,omitempty"`
	CreatedAt     time.Time `json:"created_at"`
}

type Invoice struct {
	ID            int        `json:"id"`
	InvoiceNumber string     `json:"invoice_number"`
	UserID        int        `json:"user_id"`
	User          *User      `json:"user,omitempty"`
	OrderID       *int       `json:"order_id,omitempty"`
	Order         *Order     `json:"order,omitempty"`
	Amount        float64    `json:"amount"`
	TaxAmount     float64    `json:"tax_amount"`
	TotalAmount   float64    `json:"total_amount"`
	Status        string     `json:"status"`
	DueDate       time.Time  `json:"due_date"`
	PaidAt        *time.Time `json:"paid_at,omitempty"`
	CreatedAt     time.Time  `json:"created_at"`
}

type VendorPayout struct {
	ID               int        `json:"id"`
	VendorID         int        `json:"vendor_id"`
	Vendor           *Vendor    `json:"vendor,omitempty"`
	Amount           float64    `json:"amount"`
	Status           string     `json:"status"`
	StripeTransferID string     `json:"stripe_transfer_id,omitempty"`
	PeriodStart      *time.Time `json:"period_start,omitempty"`
	PeriodEnd        *time.Time `json:"period_end,omitempty"`
	OrdersCount      int        `json:"orders_count"`
	GrossAmount      float64    `json:"gross_amount"`
	CommissionAmount float64    `json:"commission_amount"`
	NetAmount        float64    `json:"net_amount"`
	PaymentMethod    string     `json:"payment_method,omitempty"`
	PaymentReference string     `json:"payment_reference,omitempty"`
	CreatedAt        time.Time  `json:"created_at"`
	ProcessedAt      *time.Time `json:"processed_at,omitempty"`
	PaidAt           *time.Time `json:"paid_at,omitempty"`
}

type DashboardStats struct {
	TotalUsers        int     `json:"total_users"`
	VerifiedUsers     int     `json:"verified_users"`
	PendingUsers      int     `json:"pending_users"`
	TotalVendors      int     `json:"total_vendors"`
	ActiveVendors     int     `json:"active_vendors"`
	TotalOrders       int     `json:"total_orders"`
	OrdersThisMonth   int     `json:"orders_this_month"`
	TotalProducts     int     `json:"total_products"`
	TotalRevenue      float64 `json:"total_revenue"`
	RevenueThisMonth  float64 `json:"revenue_this_month"`
	TotalCommission   float64 `json:"total_commission"`
	PendingOrders     int     `json:"pending_orders"`
	PendingPayout     int     `json:"pending_payout"`
	OutstandingCredit float64 `json:"outstanding_credit"`
	RecentOrders      []Order `json:"recent_orders"`

	// Enhanced Analytics
	TopProducts   []TopProductStats `json:"top_products,omitempty"`
	SalesHistory  []SalesStat       `json:"sales_history,omitempty"`
	ServiceRating float64           `json:"service_rating,omitempty"`
}

type TopProductStats struct {
	ID         int     `json:"id"`
	Name       string  `json:"name"`
	VendorName string  `json:"vendor_name"`
	TotalSold  int     `json:"total_sold"`
	Revenue    float64 `json:"revenue"`
}

type SalesStat struct {
	Date   string  `json:"date"` // Format: "YYYY-MM" or "Mon"
	Amount float64 `json:"amount"`
}

type VendorDashboardStats struct {
	TotalOrders      int     `json:"total_orders"`
	PendingOrders    int     `json:"pending_orders"`
	TotalRevenue     float64 `json:"total_revenue"`
	CommissionPaid   float64 `json:"commission_paid"`
	NetEarnings      float64 `json:"net_earnings"`
	PendingPayout    float64 `json:"pending_payout"`
	TotalProducts    int     `json:"total_products"`
	LowStockProducts int     `json:"low_stock_products"`
	RecentOrders     []Order `json:"recent_orders"`
}

type CheckoutRequest struct {
	VendorID        int    `json:"vendor_id"`
	PaymentMethod   string `json:"payment_method"`
	DeliveryMethod  string `json:"delivery_method"`
	DeliveryAddress string `json:"delivery_address,omitempty"`
	DeliveryNotes   string `json:"delivery_notes,omitempty"`

	// UK Features
	FulfillmentType    string `json:"fulfillment_type"`     // DELIVERY or COLLECT
	HasMultipleVendors bool   `json:"has_multiple_vendors"` // For split shipment grouping
	IsCollection       bool   `json:"is_collection"`        // Click & Collect
}

type CreditAuthorizationResult struct {
	Authorized      bool    `json:"authorized"`
	RequestedAmount float64 `json:"requested_amount"`
	AvailableCredit float64 `json:"available_credit"`
	Message         string  `json:"message,omitempty"`
}

type DeliveryVerification struct {
	OrderID int    `json:"order_id"`
	OTP     string `json:"otp"`
}

// IntegrationToken for Xero/QuickBooks OAuth
type IntegrationToken struct {
	ID           int        `json:"id"`
	UserID       int        `json:"user_id"`
	Provider     string     `json:"provider"` // XERO, QUICKBOOKS
	AccessToken  string     `json:"-"`        // Never expose in API
	RefreshToken string     `json:"-"`
	TokenExpiry  *time.Time `json:"token_expiry,omitempty"`
	TenantID     string     `json:"tenant_id,omitempty"`
	ConnectionID string     `json:"connection_id,omitempty"`
	LastSyncAt   *time.Time `json:"last_sync_at,omitempty"`
	SyncEnabled  bool       `json:"sync_enabled"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`
}

// GDPRRequest for data deletion/export requests
type GDPRRequest struct {
	ID               int        `json:"id"`
	UserID           int        `json:"user_id"`
	RequestType      string     `json:"request_type"` // deletion, export, portability
	Status           string     `json:"status"`       // pending, processing, completed, rejected
	RequestedAt      time.Time  `json:"requested_at"`
	ProcessedAt      *time.Time `json:"processed_at,omitempty"`
	ProcessedBy      *int       `json:"processed_by,omitempty"`
	Notes            string     `json:"notes,omitempty"`
	RetentionEndDate *time.Time `json:"retention_end_date,omitempty"` // HMRC 7-year retention
	CreatedAt        time.Time  `json:"created_at"`
}

// FrequentItem for smart reordering
type FrequentItem struct {
	ProductID     int       `json:"product_id"`
	ProductName   string    `json:"product_name"`
	CurrentPrice  float64   `json:"current_price"`
	ImageURL      string    `json:"image_url,omitempty"`
	VendorID      int       `json:"vendor_id"`
	VendorName    string    `json:"vendor_name"`
	OrderCount    int       `json:"order_count"`
	TotalQuantity int       `json:"total_quantity"`
	AvgQuantity   int       `json:"avg_quantity"`
	LastOrderedAt time.Time `json:"last_ordered_at"`
}

// ClearanceProduct for Flash Sales section
type ClearanceProduct struct {
	Product
	DiscountPercentage float64 `json:"discount_percentage"`
	DaysUntilExpiry    int     `json:"days_until_expiry,omitempty"`
}

// LoyaltyTransaction represents a transaction in the points ledger (alias for backward compatibility or generic naming)
type LoyaltyTransaction = LoyaltyPoint

// LoyaltyPoint represents a transaction in the points ledger
type LoyaltyPoint struct {
	ID          int       `json:"id"`
	UserID      int       `json:"user_id"`
	OrderID     *int      `json:"order_id,omitempty"`
	Amount      int       `json:"amount"`
	Type        string    `json:"type"` // EARNED, REDEEMED
	Description string    `json:"description,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
}

// LoyaltyReward represents a redeemable reward
type LoyaltyReward struct {
	ID          int    `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description"`
	PointsCost  int    `json:"points_cost"`
	Type        string `json:"type"`  // CREDIT, DISCOUNT, GIFT
	Value       int    `json:"value"` // e.g., 500 (£5)
	IsActive    bool   `json:"is_active"`
}
