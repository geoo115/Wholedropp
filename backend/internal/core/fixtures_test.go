package core

import (
	"database/sql"
	"fmt"
	"sync/atomic"
	"testing"
)

// Fixture helpers for integration tests that run against pgtest.New.
// Each inserts the minimum columns a row needs and returns its ID.

var fxSeq atomic.Int64

type fxUserOpts struct {
	Role         string
	CreditLimit  float64
	CreditUsed   float64
	CreditStatus string
}

func fxUser(t *testing.T, db *sql.DB, o fxUserOpts) int {
	t.Helper()
	if o.Role == "" {
		o.Role = "shop_owner"
	}
	if o.CreditStatus == "" {
		o.CreditStatus = "approved"
	}
	var id int
	err := db.QueryRow(`
		INSERT INTO users (email, password_hash, role, business_name, credit_limit, credit_used, credit_status, verification_status)
		VALUES ($1, 'x', $2, 'Test Shop', $3, $4, $5, 'verified') RETURNING id`,
		fmt.Sprintf("u%d@test.local", fxSeq.Add(1)), o.Role, o.CreditLimit, o.CreditUsed, o.CreditStatus,
	).Scan(&id)
	if err != nil {
		t.Fatalf("fxUser: %v", err)
	}
	return id
}

type fxVendorOpts struct {
	OwnerID        int
	CommissionRate float64 // percent
	DeliveryFee    float64
	Balance        float64
}

func fxVendor(t *testing.T, db *sql.DB, o fxVendorOpts) int {
	t.Helper()
	if o.OwnerID == 0 {
		o.OwnerID = fxUser(t, db, fxUserOpts{Role: "vendor"})
	}
	var id int
	err := db.QueryRow(`
		INSERT INTO vendors (user_id, name, status, commission_rate, min_order_value, delivery_fee, balance, allow_delivery, allow_pickup)
		VALUES ($1, $2, 'active', $3, 0, $4, $5, true, true) RETURNING id`,
		o.OwnerID, fmt.Sprintf("Vendor %d", fxSeq.Add(1)), o.CommissionRate, o.DeliveryFee, o.Balance,
	).Scan(&id)
	if err != nil {
		t.Fatalf("fxVendor: %v", err)
	}
	if _, err := db.Exec(`UPDATE users SET vendor_id = $1 WHERE id = $2`, id, o.OwnerID); err != nil {
		t.Fatalf("fxVendor link owner: %v", err)
	}
	return id
}

func fxProduct(t *testing.T, db *sql.DB, vendorID int, price float64, stock int, vatRate float64) int {
	t.Helper()
	var id int
	err := db.QueryRow(`
		INSERT INTO products (vendor_id, sku, name, unit_price, stock_qty, vat_rate, is_active, is_available)
		VALUES ($1, $2, 'Test product', $3, $4, $5, true, true) RETURNING id`,
		vendorID, fmt.Sprintf("SKU-%d", fxSeq.Add(1)), price, stock, vatRate,
	).Scan(&id)
	if err != nil {
		t.Fatalf("fxProduct: %v", err)
	}
	return id
}

type fxOrderOpts struct {
	Status        string
	PaymentMethod string
	PaymentStatus string
	Total         float64
	VendorPayout  float64
	DriverID      int
	DeliveryOTP   string
}

func fxOrder(t *testing.T, db *sql.DB, userID, vendorID int, o fxOrderOpts) int {
	t.Helper()
	if o.Status == "" {
		o.Status = "pending"
	}
	if o.PaymentMethod == "" {
		o.PaymentMethod = "credit_line"
	}
	if o.PaymentStatus == "" {
		o.PaymentStatus = "pending"
	}
	var driver any
	if o.DriverID != 0 {
		driver = o.DriverID
	}
	var id int
	err := db.QueryRow(`
		INSERT INTO orders (order_number, user_id, vendor_id, status, subtotal, vat_amount, total_amount,
		                    vendor_payout, payment_method, payment_status, delivery_method, delivery_address,
		                    delivery_otp, assigned_driver_id)
		VALUES ($1, $2, $3, $4, $5, 0, $5, $6, $7, $8, 'delivery', '1 Test St', NULLIF($9, ''), $10) RETURNING id`,
		fmt.Sprintf("ORD-T-%d", fxSeq.Add(1)), userID, vendorID, o.Status, o.Total, o.VendorPayout,
		o.PaymentMethod, o.PaymentStatus, o.DeliveryOTP, driver,
	).Scan(&id)
	if err != nil {
		t.Fatalf("fxOrder: %v", err)
	}
	return id
}

func fxInvoice(t *testing.T, db *sql.DB, userID int, net, vat float64) int {
	t.Helper()
	var id int
	err := db.QueryRow(`
		INSERT INTO invoices (invoice_number, user_id, amount, tax_amount, total_amount, status, due_date)
		VALUES ($1, $2, $3, $4, $5, 'pending', NOW() + interval '30 days') RETURNING id`,
		fmt.Sprintf("INV-T-%d", fxSeq.Add(1)), userID, net, vat, net+vat,
	).Scan(&id)
	if err != nil {
		t.Fatalf("fxInvoice: %v", err)
	}
	return id
}

func scalar[T any](t *testing.T, db *sql.DB, query string, args ...any) T {
	t.Helper()
	var v T
	if err := db.QueryRow(query, args...).Scan(&v); err != nil {
		t.Fatalf("scalar %q: %v", query, err)
	}
	return v
}
