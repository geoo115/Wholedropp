package core

import (
	"context"
	"errors"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// The request context now reaches every query on the checkout path, so a
// client that has gone away (or a request past its deadline) stops
// holding database connections and writes nothing.
func TestCheckout_StopsOnCancelledContext(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	buyer := fxUser(t, db, fxUserOpts{CreditLimit: 100})
	vendorID := fxVendor(t, db, fxVendorOpts{})
	productID := fxProduct(t, db, vendorID, 10, 10, 20)

	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	_, _, err := svc.CreateOrderFromSync(ctx, buyer, offlineOrder(vendorID, productID, 1))
	if !errors.Is(err, context.Canceled) {
		t.Fatalf("err = %v, want context.Canceled", err)
	}
	if n := scalar[int](t, db, `SELECT COUNT(*) FROM orders WHERE user_id = $1`, buyer); n != 0 {
		t.Fatalf("%d orders written, want 0", n)
	}
}
