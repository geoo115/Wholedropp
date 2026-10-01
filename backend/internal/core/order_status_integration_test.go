package core

import (
	"context"
	"errors"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

func TestUpdateOrderStatus_VendorFlow(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	ctx := context.Background()

	buyer := fxUser(t, db, fxUserOpts{CreditLimit: 100})
	vendorID := fxVendor(t, db, fxVendorOpts{})
	otherVendor := fxVendor(t, db, fxVendorOpts{})
	productID := fxProduct(t, db, vendorID, 10, 10, 20)
	order, _, err := svc.CreateOrderFromSync(ctx, buyer, offlineOrder(vendorID, productID, 2))
	if err != nil {
		t.Fatal(err)
	}

	if err := svc.UpdateOrderStatus(ctx, otherVendor, order.ID, "confirmed"); !errors.Is(err, ErrOrderNotFound) {
		t.Fatalf("other vendor: err = %v, want ErrOrderNotFound", err)
	}
	if err := svc.UpdateOrderStatus(ctx, vendorID, order.ID, "delivered"); !errors.Is(err, ErrUseDeliveryConfirmation) {
		t.Fatalf("vendor marking delivered: err = %v, want ErrUseDeliveryConfirmation", err)
	}
	if err := svc.UpdateOrderStatus(ctx, vendorID, order.ID, "confirmed"); err != nil {
		t.Fatal(err)
	}
	if err := svc.UpdateOrderStatus(ctx, vendorID, order.ID, "out_for_delivery"); !errors.Is(err, ErrInvalidStatusTransition) {
		t.Fatalf("confirmed -> out_for_delivery: err = %v, want ErrInvalidStatusTransition", err)
	}

	// A vendor cancellation used to be a bare status flip: stock and the
	// buyer's credit stayed reserved for an order that would never ship.
	if err := svc.UpdateOrderStatus(ctx, vendorID, order.ID, "cancelled"); err != nil {
		t.Fatal(err)
	}
	if got := scalar[int](t, db, `SELECT stock_qty FROM products WHERE id = $1`, productID); got != 10 {
		t.Fatalf("stock = %d, want 10", got)
	}
	if got := scalar[float64](t, db, `SELECT credit_used FROM users WHERE id = $1`, buyer); got != 0 {
		t.Fatalf("credit_used = %.2f, want 0", got)
	}
}
