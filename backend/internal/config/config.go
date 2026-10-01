package config

import (
	"errors"
	"fmt"
	"os"
	"strconv"
	"time"
)

// Config holds all application configuration
type Config struct {
	Server       ServerConfig
	Database     DatabaseConfig
	Auth         AuthConfig
	Stripe       StripeConfig
	Email        EmailConfig // New Email Config
	CORS         CORSConfig
	Features     FeatureFlags
	Integrations IntegrationsConfig
	Push         PushConfig
	Redis        RedisConfig
}

// RedisConfig holds Redis configuration
type RedisConfig struct {
	Host     string
	Port     string
	Password string
	DB       int
}

// ServerConfig holds HTTP server configuration
type ServerConfig struct {
	Port            string
	Host            string
	ReadTimeout     time.Duration
	WriteTimeout    time.Duration
	IdleTimeout     time.Duration
	ShutdownTimeout time.Duration
	// TrustedProxyCIDRs: peers allowed to set X-Forwarded-For. Empty means
	// loopback + private ranges (the reverse proxy on the Docker network).
	TrustedProxyCIDRs []string
}

// DatabaseConfig holds database connection configuration
type DatabaseConfig struct {
	URL             string
	MaxConns        int32
	MinConns        int32
	MaxConnLifetime time.Duration
	MaxConnIdleTime time.Duration
	HealthCheck     time.Duration
}

// AuthConfig holds authentication configuration
type AuthConfig struct {
	JWTSecret          string
	JWTExpiry          time.Duration
	RefreshTokenExpiry time.Duration
	BCryptCost         int
	OTPExpiry          time.Duration
	// OTPEchoInResponse returns the OTP in the API response instead of
	// sending it. Local development only: there is no SMS provider wired
	// in, and Validate refuses it when APP_ENV=production.
	OTPEchoInResponse bool
}

// StripeConfig holds Stripe payment configuration
type StripeConfig struct {
	SecretKey       string
	PublishableKey  string
	WebhookSecret   string
	ConnectClientID string // For Stripe Connect OAuth
	SuccessURL      string
	CancelURL       string
	Currency        string
	PlatformFeeRate float64
	PayoutSchedule  string
}

// EmailConfig holds email service configuration
type EmailConfig struct {
	Provider  string // "sendgrid", "smtp", "console"
	APIKey    string
	FromEmail string
	FromName  string
	SMTPHost  string
	SMTPPort  int
	SMTPUser  string
	SMTPPass  string
}

// CORSConfig holds CORS configuration
type CORSConfig struct {
	AllowedOrigins   []string
	AllowedMethods   []string
	AllowedHeaders   []string
	ExposedHeaders   []string
	AllowCredentials bool
	MaxAge           int
}

// FeatureFlags holds feature toggles
type FeatureFlags struct {
	EnableStripe      bool
	EnableCreditLine  bool
	EnableRefunds     bool
	EnableOTPAuth     bool
	EnableEmailAuth   bool
	MaintenanceMode   bool
	DebugMode         bool
	EnableUKVAT       bool
	EnableGDPR        bool
	EnableScanToOrder bool
	EnableXero        bool
	EnableQuickbooks  bool
}

// IntegrationsConfig holds third-party integration credentials
type IntegrationsConfig struct {
	XeroClientID    string
	XeroSecret      string
	XeroRedirectURI string
	QBClientID      string
	QBSecret        string
	QBRedirectURI   string
}

// PushConfig holds push notification configuration
type PushConfig struct {
	VAPIDPublic  string
	VAPIDPrivate string
}

// Load reads configuration from environment variables
func Load() (*Config, error) {
	env := getEnv("APP_ENV", "development")

	config := &Config{
		Server: ServerConfig{
			Port:              getEnv("PORT", "8080"),
			Host:              getEnv("HOST", "0.0.0.0"),
			ReadTimeout:       getDurationEnv("SERVER_READ_TIMEOUT", 15*time.Second),
			WriteTimeout:      getDurationEnv("SERVER_WRITE_TIMEOUT", 15*time.Second),
			IdleTimeout:       getDurationEnv("SERVER_IDLE_TIMEOUT", 60*time.Second),
			ShutdownTimeout:   getDurationEnv("SERVER_SHUTDOWN_TIMEOUT", 30*time.Second),
			TrustedProxyCIDRs: getEnvSlice("TRUSTED_PROXY_CIDRS", nil),
		},
		Database: DatabaseConfig{
			URL:             getEnv("DATABASE_URL", ""),
			MaxConns:        int32(getIntEnv("DB_MAX_CONNS", 25)),
			MinConns:        int32(getIntEnv("DB_MIN_CONNS", 5)),
			MaxConnLifetime: getDurationEnv("DB_MAX_CONN_LIFETIME", time.Hour),
			MaxConnIdleTime: getDurationEnv("DB_MAX_CONN_IDLE_TIME", 30*time.Minute),
			HealthCheck:     getDurationEnv("DB_HEALTH_CHECK", time.Minute),
		},
		Auth: AuthConfig{
			JWTSecret:          getEnv("JWT_SECRET", ""),
			JWTExpiry:          getDurationEnv("JWT_EXPIRY", 30*24*time.Hour),
			RefreshTokenExpiry: getDurationEnv("REFRESH_TOKEN_EXPIRY", 90*24*time.Hour),
			BCryptCost:         getIntEnv("BCRYPT_COST", 12),
			OTPExpiry:          getDurationEnv("OTP_EXPIRY", 5*time.Minute),
			OTPEchoInResponse:  getBoolEnv("OTP_ECHO_IN_RESPONSE", false),
		},
		Stripe: StripeConfig{
			SecretKey:       getEnv("STRIPE_SECRET_KEY", ""),
			PublishableKey:  getEnv("STRIPE_PUBLISHABLE_KEY", ""),
			WebhookSecret:   getEnv("STRIPE_WEBHOOK_SECRET", ""),
			ConnectClientID: getEnv("STRIPE_CONNECT_CLIENT_ID", ""),
			SuccessURL:      getEnv("STRIPE_SUCCESS_URL", fmt.Sprintf("http://%s/checkout/success", getEnv("DOMAIN", "localhost:3000"))),
			CancelURL:       getEnv("STRIPE_CANCEL_URL", fmt.Sprintf("http://%s/checkout/cancel", getEnv("DOMAIN", "localhost:3000"))),
			Currency:        getEnv("STRIPE_CURRENCY", "gbp"),
			PlatformFeeRate: getFloatEnv("PLATFORM_FEE_RATE", 5.0),
			PayoutSchedule:  getEnv("PAYOUT_SCHEDULE", "weekly"),
		},
		Email: EmailConfig{
			Provider:  getEnv("EMAIL_PROVIDER", "console"),
			APIKey:    getEnv("EMAIL_API_KEY", ""),
			FromEmail: getEnv("EMAIL_FROM_ADDRESS", "noreply@wholedropp.com"),
			FromName:  getEnv("EMAIL_FROM_NAME", "Wholedropp Platform"),
			SMTPHost:  getEnv("SMTP_HOST", ""),
			SMTPPort:  getIntEnv("SMTP_PORT", 587),
			SMTPUser:  getEnv("SMTP_USER", ""),
			SMTPPass:  getEnv("SMTP_PASS", ""),
		},
		CORS: CORSConfig{
			AllowedOrigins:   getEnvSlice("CORS_ALLOWED_ORIGINS", []string{"http://localhost", "http://localhost:3000", "http://localhost:3001", fmt.Sprintf("http://%s", getEnv("DOMAIN", "localhost:3000")), fmt.Sprintf("https://%s", getEnv("DOMAIN", "localhost:3000"))}),
			AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
			AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-CSRF-Token", "X-Request-ID"},
			ExposedHeaders:   []string{"Link", "X-Request-ID"},
			AllowCredentials: true,
			MaxAge:           300,
		},
		Features: FeatureFlags{
			EnableStripe:      getBoolEnv("FEATURE_STRIPE", true),
			EnableCreditLine:  getBoolEnv("FEATURE_CREDIT_LINE", true),
			EnableRefunds:     getBoolEnv("FEATURE_REFUNDS", true),
			EnableOTPAuth:     getBoolEnv("FEATURE_OTP_AUTH", false),
			EnableEmailAuth:   getBoolEnv("FEATURE_EMAIL_AUTH", true),
			MaintenanceMode:   getBoolEnv("MAINTENANCE_MODE", false),
			DebugMode:         getBoolEnv("DEBUG_MODE", env == "development"),
			EnableUKVAT:       getBoolEnv("FEATURE_UK_VAT", true),
			EnableGDPR:        getBoolEnv("FEATURE_GDPR", true),
			EnableScanToOrder: getBoolEnv("FEATURE_SCAN_TO_ORDER", true),
			EnableXero:        getBoolEnv("FEATURE_XERO", false),
			EnableQuickbooks:  getBoolEnv("FEATURE_QUICKBOOKS", false),
		},
		Integrations: IntegrationsConfig{
			XeroClientID:    getEnv("XERO_CLIENT_ID", ""),
			XeroSecret:      getEnv("XERO_SECRET", ""),
			XeroRedirectURI: getEnv("XERO_REDIRECT_URI", fmt.Sprintf("http://%s/integrations/xero/callback", getEnv("DOMAIN", "localhost:3000"))),
			QBClientID:      getEnv("QUICKBOOKS_CLIENT_ID", ""),
			QBSecret:        getEnv("QUICKBOOKS_SECRET", ""),
			QBRedirectURI:   getEnv("QUICKBOOKS_REDIRECT_URI", fmt.Sprintf("http://%s/integrations/quickbooks/callback", getEnv("DOMAIN", "localhost:3000"))),
		},
		Push: PushConfig{
			VAPIDPublic:  getEnv("VAPID_PUBLIC_KEY", ""),
			VAPIDPrivate: getEnv("VAPID_PRIVATE_KEY", ""),
		},
		Redis: RedisConfig{
			Host:     getEnv("REDIS_HOST", "localhost"),
			Port:     getEnv("REDIS_PORT", "6379"),
			Password: getEnv("REDIS_PASSWORD", ""),
			DB:       getIntEnv("REDIS_DB", 0),
		},
	}

	if err := config.Validate(); err != nil {
		return nil, err
	}

	return config, nil
}

// Validate checks that all required configuration is present
func (c *Config) Validate() error {
	var errs []error

	if c.Database.URL == "" {
		errs = append(errs, errors.New("DATABASE_URL is required"))
	}

	if c.Auth.JWTSecret == "" {
		errs = append(errs, errors.New("JWT_SECRET is required"))
	}

	if len(c.Auth.JWTSecret) < 32 {
		errs = append(errs, errors.New("JWT_SECRET must be at least 32 characters"))
	}

	if c.IsProduction() && c.Auth.OTPEchoInResponse {
		errs = append(errs, errors.New("OTP_ECHO_IN_RESPONSE must not be enabled in production"))
	}

	if c.Features.EnableStripe {
		if c.Stripe.SecretKey == "" {
			errs = append(errs, errors.New("STRIPE_SECRET_KEY is required when Stripe is enabled"))
		}
	}

	if len(errs) > 0 {
		return fmt.Errorf("configuration validation failed: %v", errs)
	}

	return nil
}

// IsProduction returns true if running in production mode
func (c *Config) IsProduction() bool {
	return getEnv("APP_ENV", "development") == "production"
}

// Helper functions

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

func getIntEnv(key string, defaultValue int) int {
	if value := os.Getenv(key); value != "" {
		if intVal, err := strconv.Atoi(value); err == nil {
			return intVal
		}
	}
	return defaultValue
}

func getFloatEnv(key string, defaultValue float64) float64 {
	if value := os.Getenv(key); value != "" {
		if floatVal, err := strconv.ParseFloat(value, 64); err == nil {
			return floatVal
		}
	}
	return defaultValue
}

func getBoolEnv(key string, defaultValue bool) bool {
	if value := os.Getenv(key); value != "" {
		if boolVal, err := strconv.ParseBool(value); err == nil {
			return boolVal
		}
	}
	return defaultValue
}

func getDurationEnv(key string, defaultValue time.Duration) time.Duration {
	if value := os.Getenv(key); value != "" {
		if duration, err := time.ParseDuration(value); err == nil {
			return duration
		}
	}
	return defaultValue
}

func getEnvSlice(key string, defaultValue []string) []string {
	if value := os.Getenv(key); value != "" {
		var result []string
		for _, v := range splitAndTrim(value, ",") {
			if v != "" {
				result = append(result, v)
			}
		}
		if len(result) > 0 {
			return result
		}
	}
	return defaultValue
}

func splitAndTrim(s, sep string) []string {
	var result []string
	start := 0
	for i := 0; i < len(s); i++ {
		if s[i] == sep[0] {
			trimmed := trim(s[start:i])
			if trimmed != "" {
				result = append(result, trimmed)
			}
			start = i + 1
		}
	}
	if start < len(s) {
		trimmed := trim(s[start:])
		if trimmed != "" {
			result = append(result, trimmed)
		}
	}
	return result
}

func trim(s string) string {
	start, end := 0, len(s)
	for start < end && (s[start] == ' ' || s[start] == '\t') {
		start++
	}
	for end > start && (s[end-1] == ' ' || s[end-1] == '\t') {
		end--
	}
	return s[start:end]
}
