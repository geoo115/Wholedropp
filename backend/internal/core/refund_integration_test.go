package core

import (
	"context"
	"errors"
	"io"
	"sync"
	"sync/atomic"
	"testing"

	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

type refundFixture struct {
	svc      *RefundService
	buyer    int
	vendorID int
	product  int
	orderID  int
}

// newRefundFixture: a delivered order of 2 x £10 (20% VAT) paid by method.
func newRefundFixture(t *testing.T, method string) refundFixture {
	t.Helper()
	db := pgtest.New(t)
	log := logger.New(logger.LoggerConfig{Level: "error", Format: "text", Output: io.Discard})
	f := refundFixture{svc: NewRefundService(db, NewCreditService(db), log)}
	f.buyer = fxUser(t, db, fxUserOpts{CreditLimit: 1000, CreditUsed: 24})
	f.vendorID = fxVendor(t, db, fxVendorOpts{})
	f.product = fxProduct(t, db, f.vendorID, 10, 10, 20)
	f.orderID = fxOrder(t, db, f.buyer, f.vendorID, fxOrderOpts{Status: "delivered", PaymentMethod: method, PaymentStatus: "paid", Total: 24})
	if _, err := db.Exec(`
		INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price, vat_rate, vat_amount)
		VALUES ($1, $2, 2, 10, 20, 20, 4)`, f.orderID, f.product); err != nil {
		t.Fatal(err)
	}
	if method == "card" {
		if _, err := db.Exec(`UPDATE orders SET stripe_payment_intent = 'pi_test' WHERE id = $1`, f.orderID); err != nil {
			t.Fatal(err)
		}
	}
	return f
}

func (f refundFixture) request(t *testing.T, qty int) (*Refund, error) {
	t.Helper()
	return f.svc.CreateRefund(context.Background(), f.buyer, RefundRequest{
		OrderID: f.orderID, Reason: RefundReasonDamaged,
		Items: []RefundItemRequest{{ProductID: f.product, Quantity: qty}},
	})
}

func isConflict(err error) bool {
	var appErr *apperrors.AppError
	return errors.As(err, &appErr) && appErr.Code == apperrors.ErrConflict.Code
}

// Every refund used to 500 on read (NULL stripe_refund_id/admin_notes
// scanned into strings), and amounts left out the VAT the buyer paid.
func TestRefund_BNPLLifecycle(t *testing.T) {
	f := newRefundFixture(t, "credit_line")
	db, ctx := f.svc.db, context.Background()

	r1, err := f.request(t, 1)
	if err != nil {
		t.Fatalf("CreateRefund: %v", err)
	}
	if r1.Amount != 12 {
		t.Fatalf("refund amount = %.2f, want 12.00 (£10 + 20%% VAT)", r1.Amount)
	}
	if _, err := f.svc.GetRefund(ctx, f.buyer, r1.ID); err != nil {
		t.Fatalf("GetRefund on a fresh refund: %v", err)
	}

	approved, err := f.svc.ApproveRefund(ctx, f.vendorID, r1.ID, "")
	if err != nil || approved.Status != RefundStatusCompleted {
		t.Fatalf("ApproveRefund = %v, %v; want completed", approved, err)
	}
	if got := scalar[float64](t, db, `SELECT credit_used FROM users WHERE id = $1`, f.buyer); got != 12 {
		t.Fatalf("credit_used = %.2f, want 12 (24 - 12)", got)
	}
	if got := scalar[string](t, db, `SELECT status FROM orders WHERE id = $1`, f.orderID); got != "delivered" {
		t.Fatalf("order status after partial refund = %q, want delivered", got)
	}

	// The remaining unit can be refunded; after that nothing is left.
	r2, err := f.request(t, 1)
	if err != nil {
		t.Fatalf("second CreateRefund: %v", err)
	}
	if _, err := f.svc.ApproveRefund(ctx, f.vendorID, r2.ID, ""); err != nil {
		t.Fatal(err)
	}
	if got := scalar[string](t, db, `SELECT status FROM orders WHERE id = $1`, f.orderID); got != "refunded" {
		t.Fatalf("order status after full refund = %q, want refunded", got)
	}
	if _, err := f.request(t, 1); err == nil {
		t.Fatal("third refund of an already fully refunded item was accepted")
	}
}

func TestRefund_ConcurrentApprovalsSettleOnce(t *testing.T) {
	f := newRefundFixture(t, "credit_line")
	r, err := f.request(t, 2)
	if err != nil {
		t.Fatal(err)
	}

	var ok, conflict atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 5; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			var err error
			if i%2 == 0 {
				_, err = f.svc.ApproveRefund(context.Background(), f.vendorID, r.ID, "")
			} else {
				_, err = f.svc.AdminResolveRefund(context.Background(), r.ID, RefundStatusApproved, "", 1)
			}
			switch {
			case err == nil:
				ok.Add(1)
			case isConflict(err):
				conflict.Add(1)
			default:
				t.Errorf("approve: %v", err)
			}
		}(i)
	}
	wg.Wait()

	if ok.Load() != 1 || conflict.Load() != 4 {
		t.Fatalf("ok=%d conflict=%d, want 1 and 4", ok.Load(), conflict.Load())
	}
	if got := scalar[float64](t, f.svc.db, `SELECT credit_used FROM users WHERE id = $1`, f.buyer); got != 0 {
		t.Fatalf("credit_used = %.2f, want 0 (released once)", got)
	}
}

func TestRefund_OneOpenRequestPerOrder(t *testing.T) {
	f := newRefundFixture(t, "credit_line")
	var created, conflict atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 5; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			switch _, err := f.request(t, 1); {
			case err == nil:
				created.Add(1)
			case isConflict(err):
				conflict.Add(1)
			default:
				t.Errorf("CreateRefund: %v", err)
			}
		}()
	}
	wg.Wait()
	if created.Load() != 1 || conflict.Load() != 4 {
		t.Fatalf("created=%d conflict=%d, want 1 and 4", created.Load(), conflict.Load())
	}
}

// A Stripe failure parks the refund as 'approved'; the retry sends the same
// idempotency key, so Stripe cannot refund twice even if the first call
// actually went through.
func TestRefund_CardRetryUsesSameIdempotencyKey(t *testing.T) {
	f := newRefundFixture(t, "card")
	var keys []string
	fail := true
	f.svc.SetStripeRefundFunc(func(_ context.Context, pi string, amount float64, key string) (string, error) {
		keys = append(keys, key)
		if fail {
			return "", errors.New("stripe timeout")
		}
		return "re_123", nil
	})

	r, err := f.request(t, 2)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := f.svc.ApproveRefund(context.Background(), f.vendorID, r.ID, ""); err == nil {
		t.Fatal("expected the Stripe error to surface")
	}
	if got := scalar[string](t, f.svc.db, `SELECT status FROM refunds WHERE id = $1`, r.ID); got != "approved" {
		t.Fatalf("status after Stripe failure = %q, want approved", got)
	}

	fail = false
	if err := f.svc.ProcessRefund(context.Background(), r.ID, ""); err != nil {
		t.Fatalf("ProcessRefund: %v", err)
	}
	if err := f.svc.ProcessRefund(context.Background(), r.ID, ""); err != nil {
		t.Fatalf("ProcessRefund on completed refund: %v", err)
	}
	if len(keys) != 2 || keys[0] != keys[1] {
		t.Fatalf("Stripe idempotency keys = %v, want the same key twice", keys)
	}
	if got := scalar[string](t, f.svc.db, `SELECT status || '/' || stripe_refund_id FROM refunds WHERE id = $1`, r.ID); got != "completed/re_123" {
		t.Fatalf("refund = %s, want completed/re_123", got)
	}
}
