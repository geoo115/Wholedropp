package core

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
)

var (
	ErrInvoiceNotFound   = errors.New("invoice not found")
	ErrInvoiceNotPayable = errors.New("invoice is already paid or cancelled")
)

// CreditService handles all credit/BNPL operations
type CreditService struct {
	db *sql.DB
}

// NewCreditService creates a new CreditService instance
func NewCreditService(db *sql.DB) *CreditService {
	return &CreditService{db: db}
}

// AuthorizeCredit checks if a user has sufficient credit for a purchase
func (s *CreditService) AuthorizeCredit(ctx context.Context, userID int, amount float64) (*CreditAuthorizationResult, error) {
	var creditLimit, currentDebt float64
	var creditStatus string

	err := s.db.QueryRowContext(ctx, `
		SELECT 
			COALESCE(credit_limit, 0), 
			COALESCE(credit_used, 0), 
			COALESCE(credit_status, 'pending') 
		FROM users 
		WHERE id = $1
	`, userID).Scan(&creditLimit, &currentDebt, &creditStatus)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil, errors.New("user not found")
		}
		return nil, fmt.Errorf("failed to fetch user credit info: %w", err)
	}

	availableCredit := creditLimit - currentDebt

	result := &CreditAuthorizationResult{
		RequestedAmount: amount,
		AvailableCredit: availableCredit,
	}

	// Check credit status
	if creditStatus != "approved" {
		result.Authorized = false
		result.Message = "Credit line not approved. Please apply for credit or use another payment method."
		return result, nil
	}

	// Check if amount exceeds available credit
	if amount > availableCredit {
		result.Authorized = false
		result.Message = fmt.Sprintf("Insufficient credit. Available: £%.2f, Required: £%.2f", availableCredit, amount)
		return result, nil
	}

	result.Authorized = true
	result.Message = "Credit authorized"
	return result, nil
}

// ReserveCredit locks credit for a pending order (within a transaction)
func (s *CreditService) ReserveCredit(ctx context.Context, tx *sql.Tx, userID int, amount float64, orderID int) error {
	// Update user's current debt
	result, err := tx.ExecContext(ctx, `
		UPDATE users 
		SET credit_used = credit_used + $1, updated_at = NOW()
		WHERE id = $2 
		AND credit_status = 'approved'
		AND (credit_limit - credit_used) >= $1
	`, amount, userID)

	if err != nil {
		return fmt.Errorf("failed to reserve credit: %w", err)
	}

	rowsAffected, _ := result.RowsAffected()
	if rowsAffected == 0 {
		return fmt.Errorf("%w: credit line not approved or limit reached", ErrInsufficientCredit)
	}

	// Record the transaction
	var balanceAfter float64
	err = tx.QueryRowContext(ctx, `SELECT credit_used FROM users WHERE id = $1`, userID).Scan(&balanceAfter)
	if err != nil {
		return err
	}

	_, err = tx.ExecContext(ctx, `
		INSERT INTO transactions (user_id, type, amount, reference_id, reference_type, balance_after, description, created_at)
		VALUES ($1, 'credit_used', $2, $3, 'order', $4, $5, NOW())
	`, userID, amount, orderID, balanceAfter, fmt.Sprintf("Order #%d - Credit purchase", orderID))

	return err
}

// ReleaseCredit releases reserved credit (e.g., order cancelled)
func (s *CreditService) ReleaseCredit(ctx context.Context, tx *sql.Tx, userID int, amount float64, orderID int, reason string) error {
	// Decrease user's current debt
	_, err := tx.ExecContext(ctx, `
		UPDATE users 
		SET credit_used = GREATEST(0, credit_used - $1), updated_at = NOW()
		WHERE id = $2
	`, amount, userID)

	if err != nil {
		return fmt.Errorf("failed to release credit: %w", err)
	}

	// Record the transaction
	var balanceAfter float64
	err = tx.QueryRowContext(ctx, `SELECT credit_used FROM users WHERE id = $1`, userID).Scan(&balanceAfter)
	if err != nil {
		return err
	}

	_, err = tx.ExecContext(ctx, `
		INSERT INTO transactions (user_id, type, amount, reference_id, reference_type, balance_after, description, created_at)
		VALUES ($1, 'refund', $2, $3, 'order', $4, $5, NOW())
	`, userID, amount, orderID, balanceAfter, reason)

	return err
}

// GetCreditSummary returns a summary of user's credit status
func (s *CreditService) GetCreditSummary(ctx context.Context, userID int) (map[string]interface{}, error) {
	var creditLimit, currentDebt float64
	var paymentTerms int
	var creditStatus string

	err := s.db.QueryRowContext(ctx, `
		SELECT 
			COALESCE(credit_limit, 0), 
			COALESCE(credit_used, 0), 
			COALESCE(payment_terms, 30), 
			COALESCE(credit_status, 'pending') 
		FROM users 
		WHERE id = $1
	`, userID).Scan(&creditLimit, &currentDebt, &paymentTerms, &creditStatus)

	if err != nil {
		return nil, err
	}

	// Avoid division by zero
	utilizationPct := float64(0)
	if creditLimit > 0 {
		utilizationPct = (currentDebt / creditLimit) * 100
	}

	return map[string]interface{}{
		"credit_limit":     creditLimit,
		"current_debt":     currentDebt,
		"available_credit": creditLimit - currentDebt,
		"payment_terms":    paymentTerms,
		"credit_status":    creditStatus,
		"utilization_pct":  utilizationPct,
	}, nil
}

// GetTransactionHistory returns transaction history for a user
func (s *CreditService) GetTransactionHistory(ctx context.Context, userID int, limit int) ([]Transaction, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT id, user_id, type, amount, reference_id, reference_type, balance_after, description, created_at
		FROM transactions
		WHERE user_id = $1
		ORDER BY created_at DESC
		LIMIT $2
	`, userID, limit)

	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var transactions []Transaction
	for rows.Next() {
		var t Transaction
		err := rows.Scan(&t.ID, &t.UserID, &t.Type, &t.Amount, &t.ReferenceID, &t.ReferenceType, &t.BalanceAfter, &t.Description, &t.CreatedAt)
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

// CreateInvoice records the BNPL invoice for an order. net and vat are the
// order's own figures, so the invoice total always equals the credit that
// was reserved for the order (and released when the invoice is settled).
func (s *CreditService) CreateInvoice(ctx context.Context, tx *sql.Tx, userID int, orderID int, net, vat float64) (*Invoice, error) {
	netP := ToMinorUnits(net)
	vatP := ToMinorUnits(vat)
	totalP := netP + vatP
	dueDate := time.Now().AddDate(0, 0, 30) // Net 30

	invoiceNumber := fmt.Sprintf("INV-%d-%d", time.Now().Unix(), orderID)

	var invoice Invoice
	err := tx.QueryRowContext(ctx, `
		INSERT INTO invoices (invoice_number, user_id, order_id, amount, tax_amount, total_amount, status, due_date, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, NOW())
		RETURNING id, invoice_number, user_id, order_id, amount, tax_amount, total_amount, status, due_date, created_at
	`, invoiceNumber, userID, orderID, FromMinorUnits(netP), FromMinorUnits(vatP), FromMinorUnits(totalP), dueDate).Scan(
		&invoice.ID, &invoice.InvoiceNumber, &invoice.UserID, &invoice.OrderID,
		&invoice.Amount, &invoice.TaxAmount, &invoice.TotalAmount, &invoice.Status,
		&invoice.DueDate, &invoice.CreatedAt,
	)

	if err != nil {
		return nil, fmt.Errorf("failed to create invoice: %w", err)
	}

	return &invoice, nil
}

// MarkInvoicePaid settles a BNPL invoice once an admin has confirmed the
// buyer's bank transfer. In one transaction it flips the invoice to paid,
// gives the buyer their credit back and writes the ledger row.
//
// The status guard in the UPDATE makes it safe to call twice: only the
// first call matches a row, so credit is never released twice.
func (s *CreditService) MarkInvoicePaid(ctx context.Context, invoiceID int, paymentRef string) (*Invoice, error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	var inv Invoice
	err = tx.QueryRowContext(ctx, `
		UPDATE invoices SET status = 'paid', paid_at = NOW()
		WHERE id = $1 AND status IN ('pending', 'issued', 'overdue')
		RETURNING id, invoice_number, user_id, order_id, amount, tax_amount, total_amount, status, due_date, paid_at, created_at
	`, invoiceID).Scan(&inv.ID, &inv.InvoiceNumber, &inv.UserID, &inv.OrderID, &inv.Amount,
		&inv.TaxAmount, &inv.TotalAmount, &inv.Status, &inv.DueDate, &inv.PaidAt, &inv.CreatedAt)
	if err == sql.ErrNoRows {
		var exists bool
		if err := tx.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM invoices WHERE id = $1)`, invoiceID).Scan(&exists); err != nil {
			return nil, err
		}
		if !exists {
			return nil, ErrInvoiceNotFound
		}
		return nil, ErrInvoiceNotPayable
	}
	if err != nil {
		return nil, fmt.Errorf("failed to mark invoice paid: %w", err)
	}

	var balanceAfter float64
	err = tx.QueryRowContext(ctx, `
		UPDATE users SET credit_used = GREATEST(0, credit_used - $1), updated_at = NOW()
		WHERE id = $2
		RETURNING credit_used
	`, inv.TotalAmount, inv.UserID).Scan(&balanceAfter)
	if err != nil {
		return nil, fmt.Errorf("failed to release credit: %w", err)
	}

	if _, err := tx.ExecContext(ctx, `
		INSERT INTO transactions (user_id, type, amount, reference_id, reference_type, balance_after, description, created_at)
		VALUES ($1, 'payment', $2, $3, 'invoice', $4, $5, NOW())
	`, inv.UserID, inv.TotalAmount, inv.ID, balanceAfter,
		fmt.Sprintf("Invoice %s paid - Ref: %s", inv.InvoiceNumber, paymentRef)); err != nil {
		return nil, fmt.Errorf("failed to record payment: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return &inv, nil
}

// GetOverdueInvoices returns all overdue invoices
func (s *CreditService) GetOverdueInvoices(ctx context.Context) ([]Invoice, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT i.id, i.invoice_number, i.user_id, i.order_id, i.amount, i.tax_amount, i.total_amount, i.status, i.due_date, i.created_at
		FROM invoices i
		WHERE i.status = 'pending' AND i.due_date < NOW()
		ORDER BY i.due_date ASC
	`)

	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var invoices []Invoice
	for rows.Next() {
		var inv Invoice
		err := rows.Scan(&inv.ID, &inv.InvoiceNumber, &inv.UserID, &inv.OrderID, &inv.Amount, &inv.TaxAmount, &inv.TotalAmount, &inv.Status, &inv.DueDate, &inv.CreatedAt)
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

// GetUserInvoices returns all invoices for a user
func (s *CreditService) GetUserInvoices(ctx context.Context, userID int) ([]Invoice, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT id, invoice_number, user_id, order_id, amount, tax_amount, total_amount, status, due_date, created_at
		FROM invoices
		WHERE user_id = $1
		ORDER BY created_at DESC
	`, userID)

	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var invoices []Invoice
	for rows.Next() {
		var inv Invoice
		err := rows.Scan(&inv.ID, &inv.InvoiceNumber, &inv.UserID, &inv.OrderID, &inv.Amount, &inv.TaxAmount, &inv.TotalAmount, &inv.Status, &inv.DueDate, &inv.CreatedAt)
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

// Credit line statuses. ReserveCredit only lends on "approved".
var creditStatuses = map[string]bool{"pending": true, "approved": true, "suspended": true, "rejected": true}

var ErrInvalidCreditUpdate = errors.New("credit limit must be >= 0 and status one of pending, approved, suspended, rejected")

// UpdateCreditLimit sets a buyer's BNPL limit. An empty status means:
// approve the line when a positive limit is granted, otherwise leave the
// status alone. (The admin UI only sends a limit; the old handler then
// wrote status "active", which ReserveCredit does not accept, so raising
// a limit silently switched the buyer's credit line off.)
func (s *CreditService) UpdateCreditLimit(ctx context.Context, userID int, newLimit float64, status string) error {
	if newLimit < 0 || (status != "" && !creditStatuses[status]) {
		return ErrInvalidCreditUpdate
	}
	if status == "" && newLimit > 0 {
		status = "approved"
	}
	res, err := s.db.ExecContext(ctx, `
		UPDATE users
		SET credit_limit = $1, credit_status = COALESCE(NULLIF($2, ''), credit_status), updated_at = NOW()
		WHERE id = $3
	`, newLimit, status, userID)
	if err != nil {
		return fmt.Errorf("failed to update credit limit: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrUserNotFound
	}
	return nil
}
