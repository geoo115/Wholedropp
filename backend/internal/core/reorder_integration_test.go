package core

import (
	"context"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// The suggestions query referenced columns that do not exist (p.price,
// p.stock_quantity, p.status), so GET /reorder/suggestions and the daily
// reminder job failed on every call.
func TestGetReorderSuggestions(t *testing.T) {
	db := pgtest.New(t)
	svc := NewReorderService(db)
	buyer := fxUser(t, db, fxUserOpts{})
	vendorID := fxVendor(t, db, fxVendorOpts{})
	due := fxProduct(t, db, vendorID, 4.50, 10, 20)
	notDue := fxProduct(t, db, vendorID, 2.00, 10, 20)

	if _, err := db.Exec(`
		INSERT INTO purchase_patterns (user_id, product_id, last_order_date, average_days_between, total_orders, next_predicted_date)
		VALUES ($1, $2, CURRENT_DATE - 7, 7, 3, CURRENT_DATE + 1),
		       ($1, $3, CURRENT_DATE - 1, 30, 2, CURRENT_DATE + 29)`, buyer, due, notDue); err != nil {
		t.Fatal(err)
	}
	orderID := fxOrder(t, db, buyer, vendorID, fxOrderOpts{Status: "delivered"})
	if _, err := db.Exec(`INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price) VALUES ($1, $2, 6, 4.5, 27)`, orderID, due); err != nil {
		t.Fatal(err)
	}

	got, err := svc.GetReorderSuggestions(context.Background(), buyer, 7)
	if err != nil {
		t.Fatalf("GetReorderSuggestions: %v", err)
	}
	if len(got) != 1 || got[0].Product.ID != due || got[0].AverageQuantity != 6 || got[0].Product.Price != 4.5 {
		t.Fatalf("suggestions = %+v, want one for product %d with avg qty 6 and price 4.50", got, due)
	}
}
