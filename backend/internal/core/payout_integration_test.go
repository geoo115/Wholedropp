package core

import (
	"context"
	"errors"
	"sync"
	"sync/atomic"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// A negative amount used to *increase* the balance (balance - (-X)).
func TestRequestPayout_RejectsNonPositiveAmounts(t *testing.T) {
	db := pgtest.New(t)
	svc := NewPayoutService(db)
	vendorID := fxVendor(t, db, fxVendorOpts{Balance: 100})

	for _, amount := range []float64{-100000, 0, 9.99} {
		if _, err := svc.RequestPayout(context.Background(), vendorID, amount, ""); !errors.Is(err, ErrPayoutBelowMinimum) {
			t.Fatalf("amount %.2f: err = %v, want ErrPayoutBelowMinimum", amount, err)
		}
	}
	if got := scalar[float64](t, db, `SELECT balance FROM vendors WHERE id = $1`, vendorID); got != 100 {
		t.Fatalf("balance = %.2f, want 100 (unchanged)", got)
	}
}

// Five parallel £30 requests against £100: three fit, two must be refused,
// and the balance can never go negative.
func TestRequestPayout_ConcurrentRequestsCannotOverdraw(t *testing.T) {
	db := pgtest.New(t)
	svc := NewPayoutService(db)
	vendorID := fxVendor(t, db, fxVendorOpts{Balance: 100})

	var ok, refused atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 5; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, err := svc.RequestPayout(context.Background(), vendorID, 30, "bank_transfer")
			switch {
			case err == nil:
				ok.Add(1)
			case errors.Is(err, ErrInsufficientBalance):
				refused.Add(1)
			default:
				t.Errorf("RequestPayout: %v", err)
			}
		}()
	}
	wg.Wait()

	if ok.Load() != 3 || refused.Load() != 2 {
		t.Fatalf("ok=%d refused=%d, want 3 and 2", ok.Load(), refused.Load())
	}
	bal, err := svc.GetVendorBalance(vendorID)
	if err != nil {
		t.Fatal(err)
	}
	if bal.AvailableBalance != 10 || bal.PendingPayout != 90 || bal.TotalEarnings != 100 {
		t.Fatalf("balance = %+v, want available 10, pending 90, total 100", bal)
	}
}
