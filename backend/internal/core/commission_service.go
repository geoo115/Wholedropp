package core

import (
	"database/sql"
	"fmt"
	"time"
)

// CommissionService handles all commission-related operations
type CommissionService struct {
	db *sql.DB
}

// NewCommissionService creates a new commission service
func NewCommissionService(db *sql.DB) *CommissionService {
	return &CommissionService{db: db}
}

// GetVendorIDByUserID returns the vendor ID for a given user ID
func (s *CommissionService) GetVendorIDByUserID(userID int) (int, error) {
	var vendorID int
	err := s.db.QueryRow("SELECT id FROM vendors WHERE user_id = $1", userID).Scan(&vendorID)
	if err != nil {
		return 0, fmt.Errorf("vendor not found for user %d: %w", userID, err)
	}
	return vendorID, nil
}

// OrderCommission represents a commission record for a single order
type OrderCommission struct {
	ID               int       `json:"id"`
	VendorID         int       `json:"vendor_id"`
	OrderID          int       `json:"order_id"`
	OrderNumber      string    `json:"order_number"`
	OrderTotal       float64   `json:"order_total"`
	CommissionRate   float64   `json:"commission_rate"`
	CommissionAmount float64   `json:"commission_amount"`
	Status           string    `json:"status"`
	InvoiceID        *int      `json:"invoice_id,omitempty"`
	CreatedAt        time.Time `json:"created_at"`
}

// CommissionInvoice represents a monthly invoice sent to vendor
type CommissionInvoice struct {
	ID              int        `json:"id"`
	InvoiceNumber   string     `json:"invoice_number"`
	VendorID        int        `json:"vendor_id"`
	VendorName      string     `json:"vendor_name,omitempty"`
	PeriodStart     time.Time  `json:"period_start"`
	PeriodEnd       time.Time  `json:"period_end"`
	TotalOrders     int        `json:"total_orders"`
	TotalGMV        float64    `json:"total_gmv"`
	CommissionRate  float64    `json:"commission_rate"`
	TotalCommission float64    `json:"total_commission"`
	Status          string     `json:"status"`
	DueDate         time.Time  `json:"due_date"`
	PaidAt          *time.Time `json:"paid_at,omitempty"`
	Notes           string     `json:"notes,omitempty"`
	CreatedAt       time.Time  `json:"created_at"`
}

// CommissionSummary provides an overview of vendor's commission status
type CommissionSummary struct {
	VendorID          int     `json:"vendor_id"`
	VendorName        string  `json:"vendor_name"`
	CommissionRate    float64 `json:"commission_rate"`
	PendingOrders     int     `json:"pending_orders"`
	PendingCommission float64 `json:"pending_commission"`
	PaidOrders        int     `json:"paid_orders"`
	TotalPaid         float64 `json:"total_paid"`
	UnpaidInvoices    int     `json:"unpaid_invoices"`
}

// GetVendorCommissionSummary returns commission overview for a vendor
func (s *CommissionService) GetVendorCommissionSummary(vendorID int) (*CommissionSummary, error) {
	query := `
		SELECT 
			v.id,
			v.name,
			COALESCE(v.commission_rate, 5.00),
			COUNT(DISTINCT vc.order_id) FILTER (WHERE vc.status = 'pending'),
			COALESCE(SUM(vc.commission_amount) FILTER (WHERE vc.status = 'pending'), 0),
			COUNT(DISTINCT vc.order_id) FILTER (WHERE vc.status = 'paid'),
			COALESCE(SUM(vc.commission_amount) FILTER (WHERE vc.status = 'paid'), 0),
			COUNT(DISTINCT ci.id) FILTER (WHERE ci.status IN ('pending', 'sent'))
		FROM vendors v
		LEFT JOIN vendor_commissions vc ON v.id = vc.vendor_id
		LEFT JOIN commission_invoices ci ON v.id = ci.vendor_id
		WHERE v.id = $1
		GROUP BY v.id, v.name, v.commission_rate
	`

	var summary CommissionSummary
	err := s.db.QueryRow(query, vendorID).Scan(
		&summary.VendorID,
		&summary.VendorName,
		&summary.CommissionRate,
		&summary.PendingOrders,
		&summary.PendingCommission,
		&summary.PaidOrders,
		&summary.TotalPaid,
		&summary.UnpaidInvoices,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to get commission summary: %w", err)
	}

	return &summary, nil
}

// GetPendingCommissions returns all pending commission records for a vendor
func (s *CommissionService) GetPendingCommissions(vendorID int) ([]OrderCommission, error) {
	query := `
		SELECT id, vendor_id, order_id, order_number, order_total, 
		       commission_rate, commission_amount, status, invoice_id, created_at
		FROM vendor_commissions
		WHERE vendor_id = $1 AND status = 'pending'
		ORDER BY created_at DESC
	`

	rows, err := s.db.Query(query, vendorID)
	if err != nil {
		return nil, fmt.Errorf("failed to query pending commissions: %w", err)
	}
	defer rows.Close()

	var commissions []OrderCommission
	for rows.Next() {
		var c OrderCommission
		err := rows.Scan(
			&c.ID, &c.VendorID, &c.OrderID, &c.OrderNumber, &c.OrderTotal,
			&c.CommissionRate, &c.CommissionAmount, &c.Status, &c.InvoiceID, &c.CreatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan commission: %w", err)
		}
		commissions = append(commissions, c)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return commissions, nil
}

// GetVendorInvoices returns all invoices for a vendor
func (s *CommissionService) GetVendorInvoices(vendorID int) ([]CommissionInvoice, error) {
	query := `
		SELECT id, invoice_number, vendor_id, period_start, period_end,
		       total_orders, total_gmv, commission_rate, total_commission,
		       status, due_date, paid_at, notes, created_at
		FROM commission_invoices
		WHERE vendor_id = $1
		ORDER BY created_at DESC
	`

	rows, err := s.db.Query(query, vendorID)
	if err != nil {
		return nil, fmt.Errorf("failed to query invoices: %w", err)
	}
	defer rows.Close()

	var invoices []CommissionInvoice
	for rows.Next() {
		var inv CommissionInvoice
		err := rows.Scan(
			&inv.ID, &inv.InvoiceNumber, &inv.VendorID, &inv.PeriodStart, &inv.PeriodEnd,
			&inv.TotalOrders, &inv.TotalGMV, &inv.CommissionRate, &inv.TotalCommission,
			&inv.Status, &inv.DueDate, &inv.PaidAt, &inv.Notes, &inv.CreatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan invoice: %w", err)
		}
		invoices = append(invoices, inv)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return invoices, nil
}

// GenerateMonthlyInvoice creates an invoice for all pending commissions in a period
func (s *CommissionService) GenerateMonthlyInvoice(vendorID int, periodStart, periodEnd time.Time) (*CommissionInvoice, error) {
	tx, err := s.db.Begin()
	if err != nil {
		return nil, fmt.Errorf("failed to begin transaction: %w", err)
	}
	defer tx.Rollback()

	// Get vendor info
	var vendorName string
	var commissionRate float64
	err = tx.QueryRow(`SELECT name, COALESCE(commission_rate, 5.00) FROM vendors WHERE id = $1`, vendorID).
		Scan(&vendorName, &commissionRate)
	if err != nil {
		return nil, fmt.Errorf("failed to get vendor: %w", err)
	}

	// Calculate totals from pending commissions in period
	var totalOrders int
	var totalGMV, totalCommission float64
	err = tx.QueryRow(`
		SELECT COUNT(*), COALESCE(SUM(order_total), 0), COALESCE(SUM(commission_amount), 0)
		FROM vendor_commissions
		WHERE vendor_id = $1 AND status = 'pending'
		AND created_at >= $2 AND created_at < $3
	`, vendorID, periodStart, periodEnd).Scan(&totalOrders, &totalGMV, &totalCommission)
	if err != nil {
		return nil, fmt.Errorf("failed to calculate totals: %w", err)
	}

	if totalOrders == 0 {
		return nil, fmt.Errorf("no pending commissions for this period")
	}

	// Generate invoice number
	invoiceNumber := fmt.Sprintf("INV-%d-%s", vendorID, periodEnd.Format("200601"))

	// Create invoice
	var invoice CommissionInvoice
	dueDate := time.Now().AddDate(0, 0, 30) // 30 days to pay

	err = tx.QueryRow(`
		INSERT INTO commission_invoices 
		(invoice_number, vendor_id, period_start, period_end, total_orders, total_gmv, 
		 commission_rate, total_commission, status, due_date)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9)
		RETURNING id, invoice_number, vendor_id, period_start, period_end, total_orders,
		          total_gmv, commission_rate, total_commission, status, due_date, created_at
	`, invoiceNumber, vendorID, periodStart, periodEnd, totalOrders, totalGMV,
		commissionRate, totalCommission, dueDate).Scan(
		&invoice.ID, &invoice.InvoiceNumber, &invoice.VendorID,
		&invoice.PeriodStart, &invoice.PeriodEnd, &invoice.TotalOrders,
		&invoice.TotalGMV, &invoice.CommissionRate, &invoice.TotalCommission,
		&invoice.Status, &invoice.DueDate, &invoice.CreatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to create invoice: %w", err)
	}
	invoice.VendorName = vendorName

	// Update commission records to link to invoice
	_, err = tx.Exec(`
		UPDATE vendor_commissions
		SET status = 'invoiced', invoice_id = $1, updated_at = NOW()
		WHERE vendor_id = $2 AND status = 'pending'
		AND created_at >= $3 AND created_at < $4
	`, invoice.ID, vendorID, periodStart, periodEnd)
	if err != nil {
		return nil, fmt.Errorf("failed to update commission records: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return nil, fmt.Errorf("failed to commit: %w", err)
	}

	return &invoice, nil
}

// MarkInvoicePaid marks an invoice as paid
func (s *CommissionService) MarkInvoicePaid(invoiceID int) error {
	tx, err := s.db.Begin()
	if err != nil {
		return fmt.Errorf("failed to begin transaction: %w", err)
	}
	defer tx.Rollback()

	// Update invoice
	_, err = tx.Exec(`
		UPDATE commission_invoices
		SET status = 'paid', paid_at = NOW(), updated_at = NOW()
		WHERE id = $1
	`, invoiceID)
	if err != nil {
		return fmt.Errorf("failed to update invoice: %w", err)
	}

	// Update related commission records
	_, err = tx.Exec(`
		UPDATE vendor_commissions
		SET status = 'paid', updated_at = NOW()
		WHERE invoice_id = $1
	`, invoiceID)
	if err != nil {
		return fmt.Errorf("failed to update commissions: %w", err)
	}

	return tx.Commit()
}

// UpdateVendorCommissionRate updates the commission rate for a vendor
func (s *CommissionService) UpdateVendorCommissionRate(vendorID int, rate float64, tier string) error {
	_, err := s.db.Exec(`
		UPDATE vendors
		SET commission_rate = $1, commission_tier = $2, updated_at = NOW()
		WHERE id = $3
	`, rate, tier, vendorID)
	return err
}

// GetAllPendingCommissions returns summary of all vendors with pending commissions (admin)
func (s *CommissionService) GetAllPendingCommissions() ([]CommissionSummary, error) {
	query := `
		SELECT 
			v.id,
			v.name,
			COALESCE(v.commission_rate, 5.00)::float8,
			COUNT(DISTINCT vc.order_id) FILTER (WHERE vc.status = 'pending'),
			COALESCE(SUM(vc.commission_amount) FILTER (WHERE vc.status = 'pending'), 0)::float8,
			COUNT(DISTINCT vc.order_id) FILTER (WHERE vc.status = 'paid'),
			COALESCE(SUM(vc.commission_amount) FILTER (WHERE vc.status = 'paid'), 0)::float8,
			COUNT(DISTINCT ci.id) FILTER (WHERE ci.status IN ('pending', 'sent'))
		FROM vendors v
		LEFT JOIN vendor_commissions vc ON v.id = vc.vendor_id
		LEFT JOIN commission_invoices ci ON v.id = ci.vendor_id
		GROUP BY v.id, v.name, v.commission_rate
		ORDER BY SUM(vc.commission_amount) FILTER (WHERE vc.status = 'pending') DESC NULLS LAST
	`

	rows, err := s.db.Query(query)
	if err != nil {
		return nil, fmt.Errorf("failed to query pending commissions: %w", err)
	}
	defer rows.Close()

	var summaries []CommissionSummary
	for rows.Next() {
		var s CommissionSummary
		err := rows.Scan(
			&s.VendorID, &s.VendorName, &s.CommissionRate,
			&s.PendingOrders, &s.PendingCommission,
			&s.PaidOrders, &s.TotalPaid, &s.UnpaidInvoices,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan summary: %w", err)
		}
		summaries = append(summaries, s)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return summaries, nil
}
