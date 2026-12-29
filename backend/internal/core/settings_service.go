package core

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"

	"github.com/buyinggroup/platform/internal/logger"
)

// PlatformSettings represents platform-wide configuration
type PlatformSettings struct {
	// Platform Information
	SiteName        string `json:"site_name"`
	SiteDescription string `json:"site_description"`
	ContactEmail    string `json:"contact_email"`
	ContactPhone    string `json:"contact_phone"`
	SupportEmail    string `json:"support_email"`

	// Business Settings
	DefaultCommissionRate float64 `json:"default_commission_rate"`
	PlatformFeePercent    float64 `json:"platform_fee_percent"`
	MinOrderValue         float64 `json:"min_order_value"`
	DefaultDeliveryFee    float64 `json:"default_delivery_fee"`

	// Payment Settings
	StripeEnabled         bool `json:"stripe_enabled"`
	CreditLineEnabled     bool `json:"credit_line_enabled"`
	CashOnDeliveryEnabled bool `json:"cash_on_delivery_enabled"`

	// Feature Toggles
	VoiceOrderEnabled    bool `json:"voice_order_enabled"`
	ChatEnabled          bool `json:"chat_enabled"`
	ReferralEnabled      bool `json:"referral_enabled"`
	NotificationsEnabled bool `json:"notifications_enabled"`

	// Email Settings
	EmailNotificationsEnabled bool   `json:"email_notifications_enabled"`
	SMTPHost                  string `json:"smtp_host"`
	SMTPPort                  int    `json:"smtp_port"`
	SMTPUsername              string `json:"smtp_username"`

	// Limits
	MaxProductsPerVendor int `json:"max_products_per_vendor"`
	MaxOrdersPerDay      int `json:"max_orders_per_day"`
}

// SettingsService handles platform settings operations
type SettingsService struct {
	db *sql.DB
}

// NewSettingsService creates a new SettingsService
func NewSettingsService(db *sql.DB) *SettingsService {
	return &SettingsService{db: db}
}

// GetSettings retrieves current platform settings
func (s *SettingsService) GetSettings() (*PlatformSettings, error) {
	var settingsJSON string

	// Try to get settings from database
	err := s.db.QueryRow(`
		SELECT settings_json FROM platform_settings WHERE id = 1
	`).Scan(&settingsJSON)

	if err == sql.ErrNoRows {
		// Return default settings if none exist
		return s.getDefaultSettings(), nil
	}

	if err != nil {
		return nil, fmt.Errorf("failed to get settings: %w", err)
	}

	var settings PlatformSettings
	if err := json.Unmarshal([]byte(settingsJSON), &settings); err != nil {
		return nil, fmt.Errorf("failed to parse settings: %w", err)
	}

	return &settings, nil
}

// defaultCommissionRate is the percentage a new vendor pays.
func (s *SettingsService) defaultCommissionRate() float64 {
	settings, err := s.GetSettings()
	if err != nil {
		logger.Get().Warn("platform settings not read, using the default commission", "error", err)
		settings = s.getDefaultSettings()
	}
	return settings.DefaultCommissionRate
}

// UpdateSettings updates platform settings
func (s *SettingsService) UpdateSettings(settings PlatformSettings) error {
	// Validate settings
	if err := s.validateSettings(&settings); err != nil {
		return err
	}

	settingsJSON, err := json.Marshal(settings)
	if err != nil {
		return fmt.Errorf("failed to marshal settings: %w", err)
	}

	// Upsert settings
	_, err = s.db.Exec(`
		INSERT INTO platform_settings (id, settings_json, updated_at)
		VALUES (1, $1, NOW())
		ON CONFLICT (id) DO UPDATE SET settings_json = $1, updated_at = NOW()
	`, string(settingsJSON))

	if err != nil {
		return fmt.Errorf("failed to update settings: %w", err)
	}

	return nil
}

// validateSettings validates platform settings
func (s *SettingsService) validateSettings(settings *PlatformSettings) error {
	if settings.SiteName == "" {
		return errors.New("site name is required")
	}

	if settings.DefaultCommissionRate < 0 || settings.DefaultCommissionRate > 100 {
		return errors.New("commission rate must be between 0 and 100")
	}

	if settings.PlatformFeePercent < 0 || settings.PlatformFeePercent > 100 {
		return errors.New("platform fee must be between 0 and 100")
	}

	if settings.MinOrderValue < 0 {
		return errors.New("minimum order value cannot be negative")
	}

	if settings.DefaultDeliveryFee < 0 {
		return errors.New("delivery fee cannot be negative")
	}

	return nil
}

// getDefaultSettings returns default platform settings
func (s *SettingsService) getDefaultSettings() *PlatformSettings {
	return &PlatformSettings{
		SiteName:                  "B2B Marketplace",
		SiteDescription:           "Wholesale marketplace platform",
		ContactEmail:              "contact@marketplace.com",
		ContactPhone:              "+44 20 1234 5678",
		SupportEmail:              "support@marketplace.com",
		DefaultCommissionRate:     10.0,
		PlatformFeePercent:        2.5,
		MinOrderValue:             50.0,
		DefaultDeliveryFee:        5.0,
		StripeEnabled:             true,
		CreditLineEnabled:         true,
		CashOnDeliveryEnabled:     true,
		VoiceOrderEnabled:         true,
		ChatEnabled:               true,
		ReferralEnabled:           true,
		NotificationsEnabled:      true,
		EmailNotificationsEnabled: true,
		SMTPHost:                  "smtp.gmail.com",
		SMTPPort:                  587,
		SMTPUsername:              "",
		MaxProductsPerVendor:      1000,
		MaxOrdersPerDay:           100,
	}
}
