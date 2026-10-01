package core

import (
	"database/sql"
	"fmt"
	"time"
)

// GDPRService handles GDPR data subject requests
type GDPRService struct {
	db *sql.DB
}

// NewGDPRService creates a new GDPRService instance
func NewGDPRService(db *sql.DB) *GDPRService {
	return &GDPRService{db: db}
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

	// Anonymize user data
	_, err = tx.Exec(`
		UPDATE users SET
			business_name = CONCAT('DELETED USER #', id),
			owner_name = NULL,
			email = CONCAT('deleted_', id, '@anonymized.local'),
			phone = NULL,
			address = NULL,
			delivery_address = NULL,
			password_hash = NULL,
			stripe_customer_id = NULL,
			default_payment_method_id = NULL,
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

	// Delete active sessions
	_, err = tx.Exec(`
		DELETE FROM user_sessions WHERE user_id = $1
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to delete user sessions: %w", err)
	}

	// Delete OTP codes (looked up by phone before the user row is anonymised).
	// An error must not be ignored here: Postgres aborts the transaction on
	// a failed statement, so every later statement would fail too.
	if _, err := tx.Exec(`
		DELETE FROM otp_codes WHERE phone IN (
			SELECT phone FROM users WHERE id = $1 AND phone IS NOT NULL
		)
	`, userID); err != nil {
		return nil, fmt.Errorf("failed to delete OTP codes: %w", err)
	}

	// Delete password reset tokens
	_, err = tx.Exec(`
		DELETE FROM password_reset_tokens WHERE user_id = $1
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to delete password reset tokens: %w", err)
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
		SELECT id, email, phone, business_name, owner_name, address, 
		       company_number, vat_number, created_at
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
