package core

import (
	"database/sql"
	"time"
)

// PriceAlert represents a user's price alert subscription
type PriceAlert struct {
	ID            int        `json:"id"`
	UserID        int        `json:"user_id"`
	ProductID     int        `json:"product_id"`
	ProductName   string     `json:"product_name,omitempty"`
	OriginalPrice float64    `json:"original_price"`
	CurrentPrice  float64    `json:"current_price,omitempty"`
	TargetPrice   *float64   `json:"target_price,omitempty"`
	IsActive      bool       `json:"is_active"`
	NotifiedAt    *time.Time `json:"notified_at,omitempty"`
	CreatedAt     time.Time  `json:"created_at"`
}

// AlertService handles price alert operations
type AlertService struct {
	db *sql.DB
}

// NewAlertService creates a new AlertService instance
func NewAlertService(db *sql.DB) *AlertService {
	return &AlertService{db: db}
}

// TogglePriceAlert subscribes or unsubscribes a user from price alerts for a product
func (s *AlertService) TogglePriceAlert(userID, productID int) (bool, error) {
	// Check if alert exists
	var alertID int
	var isActive bool
	err := s.db.QueryRow(`
		SELECT id, is_active FROM price_alerts
		WHERE user_id = $1 AND product_id = $2
	`, userID, productID).Scan(&alertID, &isActive)

	if err == sql.ErrNoRows {
		// Create new alert
		var currentPrice float64
		s.db.QueryRow(`SELECT unit_price FROM products WHERE id = $1`, productID).Scan(&currentPrice)

		_, err := s.db.Exec(`
			INSERT INTO price_alerts (user_id, product_id, original_price, is_active)
			VALUES ($1, $2, $3, true)
		`, userID, productID, currentPrice)
		return true, err // Now subscribed
	}

	if err != nil {
		return false, err
	}

	// Toggle existing alert
	newStatus := !isActive
	_, err = s.db.Exec(`
		UPDATE price_alerts SET is_active = $1 WHERE id = $2
	`, newStatus, alertID)

	return newStatus, err
}

// GetUserAlerts returns all price alerts for a user
func (s *AlertService) GetUserAlerts(userID int) ([]PriceAlert, error) {
	rows, err := s.db.Query(`
		SELECT pa.id, pa.user_id, pa.product_id, p.name, pa.original_price, 
		       p.unit_price, pa.target_price, pa.is_active, pa.notified_at, pa.created_at
		FROM price_alerts pa
		JOIN products p ON pa.product_id = p.id
		WHERE pa.user_id = $1
		ORDER BY pa.created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	alerts := make([]PriceAlert, 0)
	for rows.Next() {
		var a PriceAlert
		err := rows.Scan(&a.ID, &a.UserID, &a.ProductID, &a.ProductName, &a.OriginalPrice,
			&a.CurrentPrice, &a.TargetPrice, &a.IsActive, &a.NotifiedAt, &a.CreatedAt)
		if err != nil {
			continue
		}
		alerts = append(alerts, a)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return alerts, nil
}

// IsSubscribed checks if a user has an active alert for a product
func (s *AlertService) IsSubscribed(userID, productID int) bool {
	var isActive bool
	err := s.db.QueryRow(`
		SELECT is_active FROM price_alerts
		WHERE user_id = $1 AND product_id = $2
	`, userID, productID).Scan(&isActive)
	return err == nil && isActive
}
