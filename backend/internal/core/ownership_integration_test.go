package core

import (
	"context"
	"errors"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// Invoice and tracking views used to load any order by ID, exposing other
// buyers' names, emails, addresses and totals.
func TestBuyerOrderViews_OnlyOwnOrders(t *testing.T) {
	db := pgtest.New(t)
	svc := NewWishlistService(db)
	ctx := context.Background()

	owner := fxUser(t, db, fxUserOpts{})
	stranger := fxUser(t, db, fxUserOpts{})
	vendorID := fxVendor(t, db, fxVendorOpts{})
	orderID := fxOrder(t, db, owner, vendorID, fxOrderOpts{Total: 120})

	if _, err := svc.GetInvoiceData(ctx, stranger, orderID); !errors.Is(err, ErrOrderNotFound) {
		t.Fatalf("stranger GetInvoiceData: err = %v, want ErrOrderNotFound", err)
	}
	if _, err := svc.GetDeliveryTracking(ctx, stranger, orderID); !errors.Is(err, ErrOrderNotFound) {
		t.Fatalf("stranger GetDeliveryTracking: err = %v, want ErrOrderNotFound", err)
	}

	inv, err := svc.GetInvoiceData(ctx, owner, orderID)
	if err != nil || inv.Total != 120 {
		t.Fatalf("owner GetInvoiceData = %+v, %v; want total 120", inv, err)
	}
	if _, err := svc.GetDeliveryTracking(ctx, owner, orderID); err != nil {
		t.Fatalf("owner GetDeliveryTracking: %v", err)
	}
}

func TestVendorProductSettings_OnlyOwnProducts(t *testing.T) {
	db := pgtest.New(t)
	svc := NewPayoutService(db)

	vendorA := fxVendor(t, db, fxVendorOpts{})
	vendorB := fxVendor(t, db, fxVendorOpts{})
	productOfA := fxProduct(t, db, vendorA, 5, 10, 20)

	if err := svc.ToggleFeaturedProduct(vendorB, productOfA, true); !errors.Is(err, ErrProductNotFound) {
		t.Fatalf("other vendor ToggleFeatured: err = %v, want ErrProductNotFound", err)
	}
	if err := svc.UpdateStockThreshold(vendorB, productOfA, 99); !errors.Is(err, ErrProductNotFound) {
		t.Fatalf("other vendor UpdateStockThreshold: err = %v, want ErrProductNotFound", err)
	}
	if featured := scalar[bool](t, db, `SELECT COALESCE(is_featured, false) FROM products WHERE id = $1`, productOfA); featured {
		t.Fatal("product was featured by another vendor")
	}

	if err := svc.ToggleFeaturedProduct(vendorA, productOfA, true); err != nil {
		t.Fatalf("owner ToggleFeatured: %v", err)
	}
}
