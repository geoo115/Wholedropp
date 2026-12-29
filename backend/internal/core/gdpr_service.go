package core

import (
	"database/sql"
	"fmt"
	"time"
)

// GDPRService handles GDPR data subject requests
type GDPRService struct {
	db                *sql.DB
	invalidateSession func(userID int)
}

// NewGDPRService creates a new GDPRService instance
func NewGDPRService(db *sql.DB) *GDPRService {
	return &GDPRService{db: db, invalidateSession: func(int) {}}
}

// SetSessionInvalidator wires the auth session cache into deletions.
func (s *GDPRService) SetSessionInvalidator(fn func(userID int)) {
	s.invalidateSession = fn
}

// RequestDeletion initiates a GDPR deletion request
// This anonymizes user PII but retains order history for HMRC compliance (7 years)
func (s *GDPRService) RequestDeletion(userID int) (*GDPRRequest, error) {
	tx, err := s.db.Begin()
	if err != nil {
		return nil, fmt.Errorf("failed to begin transaction: %w", err)
	}
	defer tx.Rollback()

	// Create GDPR request record
	var request GDPRRequest
	retentionEnd := time.Now().AddDate(7, 0, 0) // 7 years from now

	err = tx.QueryRow(`
		INSERT INTO gdpr_requests (user_id, request_type, status, requested_at, retention_end_date, created_at)
		VALUES ($1, 'deletion', 'processing', NOW(), $2, NOW())
		RETURNING id, user_id, request_type, status, requested_at, retention_end_date, created_at
	`, userID, retentionEnd).Scan(
		&request.ID, &request.UserID, &request.RequestType, &request.Status,
		&request.RequestedAt, &request.RetentionEndDate, &request.CreatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to create GDPR request: %w", err)
	}

	// Delete OTP codes first: they are found by the phone that goes next.
	// An error must not be ignored here: Postgres aborts the transaction on
	// a failed statement, so every later statement would fail too.
	if _, err := tx.Exec(`
		DELETE FROM otp_codes WHERE phone IN (
			SELECT phone FROM users WHERE id = $1 AND phone IS NOT NULL
		)
	`, userID); err != nil {
		return nil, fmt.Errorf("failed to delete OTP codes: %w", err)
	}

	// Anonymize user data. Texts become empty and not NULL, because lists of
	// users read them as strings. An empty hash matches no password, and the
	// new token version ends every session.
	_, err = tx.Exec(`
		UPDATE users SET
			business_name = CONCAT('DELETED USER #', id),
			owner_name = '',
			email = CONCAT('deleted_', id, '@anonymized.local'),
			phone = '',
			address = NULL,
			delivery_address = '',
			password_hash = '',
			token_version = COALESCE(token_version, 0) + 1,
			stripe_customer_id = NULL,
			tax_id = NULL,
			company_number = NULL,
			vat_number = NULL,
			latitude = NULL,
			longitude = NULL,
			deletion_requested_at = NOW(),
			anonymized_at = NOW(),
			updated_at = NOW()
		WHERE id = $1
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to anonymize user data: %w", err)
	}

	// Delete integration tokens (OAuth tokens for Xero/QuickBooks)
	_, err = tx.Exec(`
		DELETE FROM integration_tokens WHERE user_id = $1
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to delete integration tokens: %w", err)
	}

	// Delete sessions, saved addresses and the devices that get notifications
	for _, table := range []string{"refresh_tokens", "user_addresses", "push_subscriptions"} {
		if _, err := tx.Exec(`DELETE FROM `+table+` WHERE user_id = $1`, userID); err != nil {
			return nil, fmt.Errorf("failed to delete from %s: %w", table, err)
		}
	}
	if _, err := tx.Exec(`DELETE FROM driver_locations WHERE driver_id = $1`, userID); err != nil {
		return nil, fmt.Errorf("failed to delete driver locations: %w", err)
	}

	// A seller's shop has a copy of the contact details, and nobody runs it any
	// more. Its name stays: it is on the invoices of the buyers.
	if _, err := tx.Exec(`
		UPDATE vendors SET contact_name = NULL, contact_email = NULL, contact_phone = NULL, address = NULL,
			latitude = NULL, longitude = NULL, status = 'suspended', updated_at = NOW()
		WHERE user_id = $1
	`, userID); err != nil {
		return nil, fmt.Errorf("failed to anonymize the shop: %w", err)
	}

	// Update the GDPR request status to completed
	_, err = tx.Exec(`
		UPDATE gdpr_requests 
		SET status = 'completed', processed_at = NOW()
		WHERE id = $1
	`, request.ID)
	if err != nil {
		return nil, fmt.Errorf("failed to update request status: %w", err)
	}

	// Commit transaction
	if err = tx.Commit(); err != nil {
		return nil, fmt.Errorf("failed to commit transaction: %w", err)
	}
	s.invalidateSession(userID) // the cached profile has the personal data too

	request.Status = "completed"
	now := time.Now()
	request.ProcessedAt = &now

	return &request, nil
}

// IsUserAnonymized checks if a user has been anonymized
func (s *GDPRService) IsUserAnonymized(userID int) (bool, error) {
	var anonymizedAt *time.Time
	err := s.db.QueryRow(`
		SELECT anonymized_at FROM users WHERE id = $1
	`, userID).Scan(&anonymizedAt)
	if err == sql.ErrNoRows {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return anonymizedAt != nil, nil
}

// ExportUserData exports all user data for GDPR data portability
func (s *GDPRService) ExportUserData(userID int) (map[string]interface{}, error) {
	data := make(map[string]interface{})

	// Get user profile
	var user User
	err := s.db.QueryRow(`
		SELECT id, email, COALESCE(phone, ''), COALESCE(business_name, ''), COALESCE(owner_name, ''),
		       COALESCE(address, ''), COALESCE(company_number, ''), COALESCE(vat_number, ''), created_at
		FROM users WHERE id = $1
	`, userID).Scan(
		&user.ID, &user.Email, &user.Phone, &user.BusinessName,
		&user.OwnerName, &user.Address, &user.CompanyNumber,
		&user.VATNumber, &user.CreatedAt,
	)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}
	data["profile"] = user

	// Get orders
	orders, err := s.getUserOrders(userID)
	if err != nil {
		return nil, err
	}
	data["orders"] = orders

	// Get transactions
	transactions, err := s.getUserTransactions(userID)
	if err != nil {
		return nil, err
	}
	data["transactions"] = transactions

	// Get invoices
	invoices, err := s.getUserInvoices(userID)
	if err != nil {
		return nil, err
	}
	data["invoices"] = invoices

	return data, nil
}

func (s *GDPRService) getUserOrders(userID int) ([]map[string]interface{}, error) {
	rows, err := s.db.Query(`
		SELECT id, order_number, status, total_amount, created_at
		FROM orders WHERE user_id = $1
		ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []map[string]interface{}
	for rows.Next() {
		var id int
		var orderNumber, status string
		var totalAmount float64
		var createdAt time.Time

		err := rows.Scan(&id, &orderNumber, &status, &totalAmount, &createdAt)
		if err != nil {
			return nil, err
		}

		orders = append(orders, map[string]interface{}{
			"id":           id,
			"order_number": orderNumber,
			"status":       status,
			"total_amount": totalAmount,
			"created_at":   createdAt,
		})
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return orders, nil
}

func (s *GDPRService) getUserTransactions(userID int) ([]Transaction, error) {
	rows, err := s.db.Query(`
		SELECT id, user_id, type, amount, balance_after, description, created_at
		FROM transactions WHERE user_id = $1
		ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var transactions []Transaction
	for rows.Next() {
		var t Transaction
		err := rows.Scan(&t.ID, &t.UserID, &t.Type, &t.Amount, &t.BalanceAfter, &t.Description, &t.CreatedAt)
		if err != nil {
			return nil, err
		}
		transactions = append(transactions, t)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return transactions, nil
}

func (s *GDPRService) getUserInvoices(userID int) ([]Invoice, error) {
	rows, err := s.db.Query(`
		SELECT id, invoice_number, amount, tax_amount, total_amount, status, due_date, paid_at, created_at
		FROM invoices WHERE user_id = $1
		ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var invoices []Invoice
	for rows.Next() {
		var inv Invoice
		err := rows.Scan(&inv.ID, &inv.InvoiceNumber, &inv.Amount, &inv.TaxAmount,
			&inv.TotalAmount, &inv.Status, &inv.DueDate, &inv.PaidAt, &inv.CreatedAt)
		if err != nil {
			return nil, err
		}
		invoices = append(invoices, inv)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return invoices, nil
}
