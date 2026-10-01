package core

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"time"
)

// MarketingSubscriber represents an email subscriber
type MarketingSubscriber struct {
	ID             int        `json:"id"`
	Email          string     `json:"email"`
	Source         string     `json:"source"`
	DiscountCode   string     `json:"discount_code,omitempty"`
	DiscountUsed   bool       `json:"discount_used"`
	SubscribedAt   time.Time  `json:"subscribed_at"`
	UnsubscribedAt *time.Time `json:"unsubscribed_at,omitempty"`
}

// MarketingService handles marketing subscriber operations
type MarketingService struct {
	db *sql.DB
}

// NewMarketingService creates a new MarketingService instance
func NewMarketingService(db *sql.DB) *MarketingService {
	return &MarketingService{db: db}
}

// Subscribe adds a new email subscriber
func (s *MarketingService) Subscribe(email, source string) (*MarketingSubscriber, error) {
	// Check if already subscribed
	var existing MarketingSubscriber
	err := s.db.QueryRow(`
		SELECT id, email, discount_code FROM marketing_subscribers WHERE email = $1
	`, email).Scan(&existing.ID, &existing.Email, &existing.DiscountCode)

	if err == nil {
		// Already subscribed, return existing discount code
		return &existing, nil
	}

	// Generate unique discount code
	discountCode, err := generateDiscountCode()
	if err != nil {
		return nil, err
	}

	subscriber := &MarketingSubscriber{
		Email:        email,
		Source:       source,
		DiscountCode: discountCode,
		SubscribedAt: time.Now(),
	}

	err = s.db.QueryRow(`
		INSERT INTO marketing_subscribers (email, source, discount_code)
		VALUES ($1, $2, $3)
		RETURNING id
	`, email, source, discountCode).Scan(&subscriber.ID)

	if err != nil {
		return nil, err
	}

	return subscriber, nil
}

// Unsubscribe marks a subscriber as unsubscribed
func (s *MarketingService) Unsubscribe(email string) error {
	_, err := s.db.Exec(`
		UPDATE marketing_subscribers 
		SET unsubscribed_at = CURRENT_TIMESTAMP 
		WHERE email = $1
	`, email)
	return err
}

// ValidateDiscountCode checks if a discount code is valid
func (s *MarketingService) ValidateDiscountCode(code string) (bool, int, error) {
	var discount int
	var used bool
	err := s.db.QueryRow(`
		SELECT discount_used FROM marketing_subscribers WHERE discount_code = $1
	`, code).Scan(&used)

	if err == sql.ErrNoRows {
		return false, 0, nil
	}
	if err != nil {
		return false, 0, err
	}

	if used {
		return false, 0, nil
	}

	// Exit intent discount is typically 10%
	discount = 10
	return true, discount, nil
}

// generateDiscountCode creates a unique discount code
func generateDiscountCode() (string, error) {
	bytes := make([]byte, 4)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return "SAVE10-" + hex.EncodeToString(bytes), nil
}
