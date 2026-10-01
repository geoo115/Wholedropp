package core

import (
	"context"
	"errors"
	"sync"
	"sync/atomic"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// A driver double-tapping "delivered" (or the driver app and an admin
// confirming at the same time) used to credit the vendor twice: both
// requests read status = out_for_delivery before either updated it.
func TestCompleteDelivery_CreditsVendorExactlyOnce(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)

	buyer := fxUser(t, db, fxUserOpts{})
	driver := fxUser(t, db, fxUserOpts{Role: "driver"})
	vendorID := fxVendor(t, db, fxVendorOpts{Balance: 0})
	orderID := fxOrder(t, db, buyer, vendorID, fxOrderOpts{
		Status: "out_for_delivery", Total: 120, VendorPayout: 95, DriverID: driver, DeliveryOTP: "123456",
	})

	var ok, refused atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 10; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			err := svc.CompleteDelivery(context.Background(), DeliveryCompletion{OrderID: orderID, OTP: "123456", ActorID: driver})
			switch {
			case err == nil:
				ok.Add(1)
			case errors.Is(err, ErrOrderNotDeliverable):
				refused.Add(1)
			default:
				t.Errorf("CompleteDelivery: %v", err)
			}
		}()
	}
	wg.Wait()

	if ok.Load() != 1 || refused.Load() != 9 {
		t.Fatalf("ok=%d refused=%d, want 1 and 9", ok.Load(), refused.Load())
	}
	if got := scalar[float64](t, db, `SELECT balance FROM vendors WHERE id = $1`, vendorID); got != 95 {
		t.Fatalf("vendor balance = %.2f, want 95 (credited once)", got)
	}
	if got := scalar[string](t, db, `SELECT status FROM orders WHERE id = $1`, orderID); got != "delivered" {
		t.Fatalf("order status = %q, want delivered", got)
	}
}

func TestCompleteDelivery_Authorization(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	ctx := context.Background()

	buyer := fxUser(t, db, fxUserOpts{})
	driver := fxUser(t, db, fxUserOpts{Role: "driver"})
	otherDriver := fxUser(t, db, fxUserOpts{Role: "driver"})
	vendorID := fxVendor(t, db, fxVendorOpts{})
	orderID := fxOrder(t, db, buyer, vendorID, fxOrderOpts{
		Status: "out_for_delivery", VendorPayout: 10, DriverID: driver, DeliveryOTP: "654321",
	})

	cases := []struct {
		name string
		in   DeliveryCompletion
		want error
	}{
		{"another driver", DeliveryCompletion{OrderID: orderID, OTP: "654321", ActorID: otherDriver}, ErrUnauthorized},
		{"wrong OTP", DeliveryCompletion{OrderID: orderID, OTP: "000000", ActorID: driver}, ErrInvalidOTP},
		{"unknown order", DeliveryCompletion{OrderID: 999999, OTP: "654321", ActorID: driver}, ErrOrderNotFound},
	}
	for _, c := range cases {
		if err := svc.CompleteDelivery(ctx, c.in); !errors.Is(err, c.want) {
			t.Errorf("%s: err = %v, want %v", c.name, err, c.want)
		}
	}
	if got := scalar[float64](t, db, `SELECT balance FROM vendors WHERE id = $1`, vendorID); got != 0 {
		t.Fatalf("vendor balance = %.2f after rejected attempts, want 0", got)
	}

	// Admins may confirm on the driver's behalf (with the customer's OTP).
	if err := svc.CompleteDelivery(ctx, DeliveryCompletion{OrderID: orderID, OTP: "654321", ActorID: buyer, IsAdmin: true}); err != nil {
		t.Fatalf("admin confirmation: %v", err)
	}
}
