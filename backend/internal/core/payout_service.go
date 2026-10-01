package core

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
)

// PayoutService handles vendor payout operations
type PayoutService struct {
	db *sql.DB
}

// NewPayoutService creates a new PayoutService
func NewPayoutService(db *sql.DB) *PayoutService {
	return &PayoutService{db: db}
}

// PayoutRequest represents a payout request
type PayoutRequest struct {
	VendorID    int        `json:"vendor_id"`
	Amount      float64    `json:"amount"`
	Status      string     `json:"status"`
	RequestedAt time.Time  `json:"requested_at"`
	ProcessedAt *time.Time `json:"processed_at,omitempty"`
	TransferID  string     `json:"transfer_id,omitempty"`
}

// VendorBalance represents vendor's current balance
type VendorBalance struct {
	VendorID         int     `json:"vendor_id"`
	TotalEarnings    float64 `json:"total_earnings"`
	PaidOut          float64 `json:"paid_out"`
	PendingPayout    float64 `json:"pending_payout"`
	AvailableBalance float64 `json:"available_balance"`
}

// MinPayoutAmount is the smallest payout a vendor can request, in GBP.
const MinPayoutAmount = 10.0

var (
	ErrPayoutBelowMinimum  = fmt.Errorf("minimum payout amount is £%.0f", MinPayoutAmount)
	ErrInsufficientBalance = errors.New("insufficient balance")
)

// GetVendorBalance reports the vendor's balance.
//
// vendors.balance is the single source of truth for what can be paid out:
// it is credited when an order is delivered and debited when a payout is
// requested, both inside transactions. The other figures are derived from
// it so the dashboard always shows the same number the payout check uses.
func (s *PayoutService) GetVendorBalance(vendorID int) (*VendorBalance, error) {
	balance := VendorBalance{VendorID: vendorID}

	err := s.db.QueryRow(`
		SELECT COALESCE(v.balance, 0),
		       COALESCE((SELECT SUM(amount) FROM vendor_payouts WHERE vendor_id = v.id AND status = 'pending'), 0),
		       COALESCE((SELECT SUM(amount) FROM vendor_payouts WHERE vendor_id = v.id AND status = 'completed'), 0)
		FROM vendors v WHERE v.id = $1
	`, vendorID).Scan(&balance.AvailableBalance, &balance.PendingPayout, &balance.PaidOut)
	if err != nil {
		return nil, fmt.Errorf("failed to get vendor balance: %w", err)
	}

	balance.TotalEarnings = FromMinorUnits(ToMinorUnits(balance.AvailableBalance) +
		ToMinorUnits(balance.PendingPayout) + ToMinorUnits(balance.PaidOut))
	return &balance, nil
}

// RequestPayout moves amount from the vendor's balance into a pending
// payout request.
//
// The balance check and the debit are one conditional UPDATE
// (`WHERE balance >= $1`), so two concurrent requests cannot both spend
// the same money, and the payout row is written in the same transaction.
func (s *PayoutService) RequestPayout(ctx context.Context, vendorID int, amount float64, method string) (int, error) {
	// Written as a negated >= so NaN is rejected too.
	if !(amount >= MinPayoutAmount) {
		return 0, ErrPayoutBelowMinimum
	}
	amount = FromMinorUnits(ToMinorUnits(amount))

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()

	res, err := tx.ExecContext(ctx, `
		UPDATE vendors SET balance = balance - $1, updated_at = NOW()
		WHERE id = $2 AND balance >= $1
	`, amount, vendorID)
	if err != nil {
		return 0, fmt.Errorf("failed to debit vendor balance: %w", err)
	}
	if n, err := res.RowsAffected(); err != nil {
		return 0, err
	} else if n == 0 {
		return 0, ErrInsufficientBalance
	}

	var payoutID int
	err = tx.QueryRowContext(ctx, `
		INSERT INTO vendor_payouts (vendor_id, amount, status, payment_method, created_at)
		VALUES ($1, $2, 'pending', NULLIF($3, ''), NOW())
		RETURNING id
	`, vendorID, amount, method).Scan(&payoutID)
	if err != nil {
		return 0, fmt.Errorf("failed to create payout request: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return 0, err
	}
	return payoutID, nil
}

// GetPayoutHistory retrieves payout history for a vendor
func (s *PayoutService) GetPayoutHistory(vendorID int, limit int) ([]VendorPayout, error) {
	if limit <= 0 {
		limit = 20
	}

	rows, err := s.db.Query(`
		SELECT 
			id, vendor_id, COALESCE(amount, 0), COALESCE(status, 'pending'), COALESCE(stripe_transfer_id, ''),
			period_start, period_end, COALESCE(orders_count, 0), COALESCE(gross_amount, 0),
			COALESCE(commission_amount, 0), COALESCE(net_amount, 0),
			COALESCE(created_at, NOW()), processed_at, completed_at
		FROM vendor_payouts
		WHERE vendor_id = $1
		ORDER BY created_at DESC
		LIMIT $2
	`, vendorID, limit)

	if err != nil {
		return nil, fmt.Errorf("failed to get payout history: %w", err)
	}
	defer rows.Close()

	var payouts []VendorPayout
	for rows.Next() {
		var p VendorPayout
		err := rows.Scan(
			&p.ID, &p.VendorID, &p.Amount, &p.Status, &p.StripeTransferID,
			&p.PeriodStart, &p.PeriodEnd, &p.OrdersCount, &p.GrossAmount,
			&p.CommissionAmount, &p.NetAmount,
			&p.CreatedAt, &p.ProcessedAt, &p.PaidAt,
		)
		if err != nil {
			return nil, err
		}
		payouts = append(payouts, p)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if payouts == nil {
		payouts = []VendorPayout{}
	}

	return payouts, nil
}

// InventoryAlert represents a low stock alert
type InventoryAlert struct {
	ID             int       `json:"id"`
	ProductID      int       `json:"product_id"`
	ProductName    string    `json:"product_name"`
	CurrentStock   int       `json:"current_stock"`
	StockThreshold int       `json:"stock_threshold"`
	AlertLevel     string    `json:"alert_level"` // low, critical
	CreatedAt      time.Time `json:"created_at"`
}

// GetInventoryAlerts retrieves low stock alerts for a vendor
// GetInventoryAlerts retrieves low stock alerts for a vendor
func (s *PayoutService) GetInventoryAlerts(vendorID int) ([]InventoryAlert, error) {
	rows, err := s.db.Query(`
		SELECT 
			p.id, p.name, COALESCE(p.stock_qty, 0), COALESCE(p.min_order_qty, 0),
			CASE 
				WHEN COALESCE(p.stock_qty, 0) = 0 THEN 'critical'
				WHEN COALESCE(p.stock_qty, 0) <= COALESCE(p.min_order_qty, 0) THEN 'low'
				ELSE 'low'
			END as alert_level
		FROM products p
		WHERE p.vendor_id = $1 
		AND COALESCE(p.stock_qty, 0) <= COALESCE(p.min_order_qty, 1) * 2
		AND p.is_active = true
		ORDER BY p.stock_qty ASC
	`, vendorID)

	if err != nil {
		return nil, fmt.Errorf("failed to get inventory alerts: %w", err)
	}
	defer rows.Close()

	var alerts []InventoryAlert
	for rows.Next() {
		var alert InventoryAlert
		// Corrected column scan order and count based on query above
		err := rows.Scan(
			&alert.ProductID, &alert.ProductName, &alert.CurrentStock,
			&alert.StockThreshold, &alert.AlertLevel,
		)
		if err != nil {
			// Log scan error but don't fail entire request? Better to return error.
			return nil, fmt.Errorf("scan error: %w", err)
		}
		alert.ID = alert.ProductID // Map product ID to ID for frontend
		alert.CreatedAt = time.Now()
		alerts = append(alerts, alert)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if alerts == nil {
		alerts = []InventoryAlert{}
	}

	return alerts, nil
}

// UpdateStockThreshold updates the stock threshold for a product
func (s *PayoutService) UpdateStockThreshold(vendorID, productID, threshold int) error {
	result, err := s.db.Exec(`
		UPDATE products
		SET stock_threshold = $1
		WHERE id = $2 AND vendor_id = $3
	`, threshold, productID, vendorID)

	if err != nil {
		return fmt.Errorf("failed to update stock threshold: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return ErrProductNotFound
	}

	return nil
}

// Coupon represents a discount coupon
type Coupon struct {
	ID            int        `json:"id"`
	VendorID      int        `json:"vendor_id"`
	Code          string     `json:"code"`
	Description   string     `json:"description"`
	DiscountType  string     `json:"discount_type"` // percentage, fixed
	DiscountValue float64    `json:"discount_value"`
	MinOrderValue float64    `json:"min_order_value"`
	MaxUses       int        `json:"max_uses"`
	UsedCount     int        `json:"used_count"`
	ValidFrom     *time.Time `json:"valid_from"`
	ValidUntil    *time.Time `json:"valid_until"`
	IsActive      bool       `json:"is_active"`
	CreatedAt     time.Time  `json:"created_at"`
}

// CreateCoupon creates a new coupon
func (s *PayoutService) CreateCoupon(coupon Coupon) (int, error) {
	var couponID int
	err := s.db.QueryRow(`
		INSERT INTO coupons (
			vendor_id, code, description, discount_type, discount_value,
			min_order_value, max_uses, valid_from, valid_until, is_active, created_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
		RETURNING id
	`, coupon.VendorID, coupon.Code, coupon.Description, coupon.DiscountType,
		coupon.DiscountValue, coupon.MinOrderValue, coupon.MaxUses,
		coupon.ValidFrom, coupon.ValidUntil, coupon.IsActive).Scan(&couponID)

	if err != nil {
		return 0, fmt.Errorf("failed to create coupon: %w", err)
	}

	return couponID, nil
}

// GetVendorCoupons retrieves coupons for a vendor
func (s *PayoutService) GetVendorCoupons(vendorID int) ([]Coupon, error) {
	rows, err := s.db.Query(`
		SELECT 
			id, vendor_id, code, COALESCE(description, ''), discount_type, discount_value,
			min_order_value, max_uses, COALESCE(used_count, 0), valid_from, valid_until,
			is_active, created_at
		FROM coupons
		WHERE vendor_id = $1
		ORDER BY created_at DESC
	`, vendorID)

	if err != nil {
		return nil, fmt.Errorf("failed to get coupons: %w", err)
	}
	defer rows.Close()

	var coupons []Coupon
	for rows.Next() {
		var c Coupon
		err := rows.Scan(
			&c.ID, &c.VendorID, &c.Code, &c.Description, &c.DiscountType,
			&c.DiscountValue, &c.MinOrderValue, &c.MaxUses, &c.UsedCount,
			&c.ValidFrom, &c.ValidUntil, &c.IsActive, &c.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		coupons = append(coupons, c)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if coupons == nil {
		coupons = []Coupon{}
	}

	return coupons, nil
}

// ToggleFeaturedProduct toggles featured status for a product
func (s *PayoutService) ToggleFeaturedProduct(vendorID, productID int, featured bool) error {
	result, err := s.db.Exec(`
		UPDATE products
		SET is_featured = $1
		WHERE id = $2 AND vendor_id = $3
	`, featured, productID, vendorID)

	if err != nil {
		return fmt.Errorf("failed to update featured status: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return ErrProductNotFound
	}

	return nil
}
