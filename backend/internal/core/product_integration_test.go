package core

import (
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// Found by the k6 run: GET /products/{id} returned 500 for every product
// that was not on clearance, because NULL original_price (and the other
// optional columns a vendor-created product leaves NULL) were scanned
// into non-pointer Go fields.
func TestGetProduct_MinimalProductLoads(t *testing.T) {
	db := pgtest.New(t)
	svc := NewProductService(db, nil)
	vendorID := fxVendor(t, db, fxVendorOpts{})
	id := fxProduct(t, db, vendorID, 12.5, 3, 20) // only the required columns

	p, err := svc.GetProduct(id)
	if err != nil {
		t.Fatalf("GetProduct: %v", err)
	}
	if p == nil || p.UnitPrice != 12.5 || p.OriginalPrice != 12.5 || p.MinOrderQty != 1 {
		t.Fatalf("product = %+v, want price 12.50, original 12.50, min qty 1", p)
	}
}
