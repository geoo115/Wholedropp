package core

import (
	"context"
	"errors"
	"fmt"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// cardOrderFixture places a real card order for 3 x £10 out of 10 in stock.
func cardOrderFixture(t *testing.T, svc *OrderService) (buyer, productID int, order *Order) {
	t.Helper()
	db := svc.db
	buyer = fxUser(t, db, fxUserOpts{})
	vendorID := fxVendor(t, db, fxVendorOpts{})
	productID = fxProduct(t, db, vendorID, 10, 10, 20)
	if _, err := svc.cartService.AddItem(context.Background(), buyer, productID, nil, 3); err != nil {
		t.Fatalf("AddItem: %v", err)
	}
	order, err := svc.CreateOrderFromCart(context.Background(), buyer, CheckoutRequest{
		VendorID: vendorID, PaymentMethod: "card", DeliveryMethod: "delivery", DeliveryAddress: "1 High St",
	})
	if err != nil {
		t.Fatalf("CreateOrderFromCart: %v", err)
	}
	return buyer, productID, order
}

// Checkout lets the buyer retry after a decline, so payment_failed must not
// release stock: the old handler restored it, and the later success left
// the order paid with its units back on sale (oversell).
func TestCardPayment_FailedAttemptThenSuccessKeepsStockReserved(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	ctx := context.Background()
	buyer, productID, order := cardOrderFixture(t, svc)

	if err := svc.MarkCardPaymentAttemptFailed(ctx, order.ID); err != nil {
		t.Fatal(err)
	}
	if got := scalar[int](t, db, `SELECT stock_qty FROM products WHERE id = $1`, productID); got != 7 {
		t.Fatalf("stock after declined attempt = %d, want 7 (still reserved)", got)
	}
	if got := scalar[int](t, db, `SELECT COUNT(*) FROM cart_items ci JOIN carts c ON c.id = ci.cart_id WHERE c.user_id = $1`, buyer); got != 1 {
		t.Fatalf("cart items after declined attempt = %d, want 1 (kept for retry)", got)
	}

	if err := svc.ConfirmCardPayment(ctx, order.ID, "pi_ok"); err != nil {
		t.Fatal(err)
	}
	// A late redelivery of the old failure must not un-pay the order.
	if err := svc.MarkCardPaymentAttemptFailed(ctx, order.ID); err != nil {
		t.Fatal(err)
	}

	if got := scalar[string](t, db, `SELECT payment_status FROM orders WHERE id = $1`, order.ID); got != "paid" {
		t.Fatalf("payment_status = %q, want paid", got)
	}
	if got := scalar[int](t, db, `SELECT stock_qty FROM products WHERE id = $1`, productID); got != 7 {
		t.Fatalf("stock = %d, want 7", got)
	}
	if got := scalar[int](t, db, `SELECT COUNT(*) FROM cart_items ci JOIN carts c ON c.id = ci.cart_id WHERE c.user_id = $1`, buyer); got != 0 {
		t.Fatalf("cart items after payment = %d, want 0", got)
	}
}

// Expiry can arrive from the webhook (and its redeliveries) and from the
// abandoned-order sweep at the same time: stock comes back exactly once.
func TestCardPayment_ExpiryReleasesStockOnce(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	_, productID, order := cardOrderFixture(t, svc)

	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if err := svc.ExpireCardCheckout(context.Background(), order.ID, ""); err != nil {
				t.Errorf("ExpireCardCheckout: %v", err)
			}
		}()
	}
	wg.Wait()

	if got := scalar[int](t, db, `SELECT stock_qty FROM products WHERE id = $1`, productID); got != 10 {
		t.Fatalf("stock = %d, want 10 (restored once)", got)
	}
	if got := scalar[string](t, db, `SELECT status || '/' || payment_status FROM orders WHERE id = $1`, order.ID); got != "cancelled/expired" {
		t.Fatalf("order = %s, want cancelled/expired", got)
	}
}

func TestCardPayment_ExpiryNeverTouchesPaidOrders(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	ctx := context.Background()
	_, productID, order := cardOrderFixture(t, svc)

	if err := svc.ConfirmCardPayment(ctx, order.ID, "pi_ok"); err != nil {
		t.Fatal(err)
	}
	if err := svc.ExpireCardCheckout(ctx, order.ID, ""); err != nil {
		t.Fatal(err)
	}
	if got := scalar[int](t, db, `SELECT stock_qty FROM products WHERE id = $1`, productID); got != 7 {
		t.Fatalf("stock = %d, want 7", got)
	}
	if got := scalar[string](t, db, `SELECT status FROM orders WHERE id = $1`, order.ID); got == "cancelled" {
		t.Fatal("paid order was cancelled by expiry")
	}
}

func TestExpireAbandonedCardOrders_OnlyOldUnpaidCardOrders(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	_, productID, old := cardOrderFixture(t, svc)
	_, _, recent := cardOrderFixture(t, svc)
	if _, err := db.Exec(`UPDATE orders SET created_at = NOW() - interval '3 hours' WHERE id = $1`, old.ID); err != nil {
		t.Fatal(err)
	}

	n, err := svc.ExpireAbandonedCardOrders(context.Background())
	if err != nil || n != 1 {
		t.Fatalf("ExpireAbandonedCardOrders = %d, %v; want 1", n, err)
	}
	if got := scalar[string](t, db, `SELECT status FROM orders WHERE id = $1`, old.ID); got != "cancelled" {
		t.Fatalf("old order status = %q, want cancelled", got)
	}
	if got := scalar[string](t, db, `SELECT status FROM orders WHERE id = $1`, recent.ID); got != "pending" {
		t.Fatalf("recent order status = %q, want pending", got)
	}
	if got := scalar[int](t, db, `SELECT stock_qty FROM products WHERE id = $1`, productID); got != 10 {
		t.Fatalf("stock of expired order's product = %d, want 10", got)
	}
}

type fakeSessions struct {
	mu      sync.Mutex
	created int
	open    map[string]bool
}

func (f *fakeSessions) Create(_ context.Context, o *Order, _ time.Time) (string, string, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.created++
	id := fmt.Sprintf("cs_%d_%d", o.ID, f.created)
	if f.open == nil {
		f.open = map[string]bool{}
	}
	f.open[id] = true
	time.Sleep(20 * time.Millisecond) // a real Stripe call takes a while
	return id, "https://pay.test/" + id, nil
}

func (f *fakeSessions) Lookup(_ context.Context, id string) (string, bool, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	return "https://pay.test/" + id, f.open[id], nil
}

// Several "Pay" clicks used to open several payable Stripe sessions for one
// order (a buyer could be charged twice). Now they all get the same one.
func TestStartCardCheckout_ReusesOneSessionUnderConcurrentClicks(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	buyer, _, order := cardOrderFixture(t, svc)
	sessions := &fakeSessions{}

	urls := make(chan string, 6)
	var wg sync.WaitGroup
	for i := 0; i < 6; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			url, err := svc.StartCardCheckout(context.Background(), buyer, order.ID, sessions)
			if err != nil {
				t.Errorf("StartCardCheckout: %v", err)
				return
			}
			urls <- url
		}()
	}
	wg.Wait()
	close(urls)

	if sessions.created != 1 {
		t.Fatalf("Stripe sessions created = %d, want 1", sessions.created)
	}
	var first string
	for u := range urls {
		if first == "" {
			first = u
		} else if u != first {
			t.Fatalf("got different checkout URLs %q and %q", first, u)
		}
	}

	stranger := fxUser(t, db, fxUserOpts{})
	if _, err := svc.StartCardCheckout(context.Background(), stranger, order.ID, sessions); !errors.Is(err, ErrOrderNotFound) {
		t.Fatalf("stranger: err = %v, want ErrOrderNotFound", err)
	}
	if err := svc.ConfirmCardPayment(context.Background(), order.ID, "pi_ok"); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.StartCardCheckout(context.Background(), buyer, order.ID, sessions); !errors.Is(err, ErrOrderAlreadyPaid) {
		t.Fatalf("paid order: err = %v, want ErrOrderAlreadyPaid", err)
	}
}

// Five concurrent cancel requests used to each restore stock and release
// credit (no lock, no status guard on the UPDATE).
func TestCancelOrder_ReturnsReservationsOnce(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)

	buyer := fxUser(t, db, fxUserOpts{CreditLimit: 100})
	vendorID := fxVendor(t, db, fxVendorOpts{})
	productID := fxProduct(t, db, vendorID, 10, 10, 20)
	order, _, err := svc.CreateOrderFromSync(context.Background(), buyer, offlineOrder(vendorID, productID, 2))
	if err != nil {
		t.Fatal(err)
	}

	var ok, refused atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 5; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			switch err := svc.CancelOrder(context.Background(), buyer, order.ID); {
			case err == nil:
				ok.Add(1)
			case errors.Is(err, ErrOrderCancelled):
				refused.Add(1)
			default:
				t.Errorf("CancelOrder: %v", err)
			}
		}()
	}
	wg.Wait()

	if ok.Load() != 1 || refused.Load() != 4 {
		t.Fatalf("ok=%d refused=%d, want 1 and 4", ok.Load(), refused.Load())
	}
	if got := scalar[int](t, db, `SELECT stock_qty FROM products WHERE id = $1`, productID); got != 10 {
		t.Fatalf("stock = %d, want 10", got)
	}
	if got := scalar[float64](t, db, `SELECT credit_used FROM users WHERE id = $1`, buyer); got != 0 {
		t.Fatalf("credit_used = %.2f, want 0", got)
	}
	if got := scalar[string](t, db, `SELECT status FROM invoices WHERE order_id = $1`, order.ID); got != "cancelled" {
		t.Fatalf("invoice status = %q, want cancelled", got)
	}
}
