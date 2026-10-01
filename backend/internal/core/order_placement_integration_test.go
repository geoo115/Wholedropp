package core

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/buyinggroup/platform/internal/logger"
	"github.com/buyinggroup/platform/internal/platform/background"
	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

type noopEmail struct{}

func (noopEmail) SendOrderConfirmation(*Order, string) error      { return nil }
func (noopEmail) SendDeliveryUpdate(*Order, string) error         { return nil }
func (noopEmail) SendWelcomeEmail(string, string) error           { return nil }
func (noopEmail) SendReferralInvite(string, string, string) error { return nil }

func newTestOrderService(t *testing.T, db *sql.DB) *OrderService {
	t.Helper()
	log := logger.New(logger.LoggerConfig{Level: "error", Format: "text", Output: io.Discard})
	bg := background.New(2, 100, time.Minute, log)
	t.Cleanup(func() { _ = bg.Shutdown(context.Background()) }) // runs before the DB is closed
	return NewOrderService(db, NewCartService(db, nil), NewCreditService(db),
		NewIntegrationService(db, "", "", ""), NewLoyaltyService(db), noopEmail{}, log, bg)
}

func offlineOrder(vendorID, productID, qty int) OfflineOrder {
	return OfflineOrder{
		ClientOrderID: fmt.Sprintf("client-%d", fxSeq.Add(1)),
		Checkout: CheckoutRequest{
			VendorID: vendorID, PaymentMethod: "credit_line", DeliveryMethod: "delivery",
			DeliveryAddress: "1 High St, London",
		},
		Items: []SimpleItem{{ProductID: productID, Quantity: qty}},
	}
}

// Offline sync used to insert orders directly: no credit check, no
// platform fee or vendor payout, no delivery OTP, flat 20% VAT.
func TestCreateOrderFromSync_GoesThroughFullCheckout(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)

	buyer := fxUser(t, db, fxUserOpts{CreditLimit: 100})
	vendorID := fxVendor(t, db, fxVendorOpts{CommissionRate: 5})
	productID := fxProduct(t, db, vendorID, 10, 10, 5) // £10, 10 in stock, 5% VAT

	order, dup, err := svc.CreateOrderFromSync(context.Background(), buyer, offlineOrder(vendorID, productID, 3))
	if err != nil || dup {
		t.Fatalf("CreateOrderFromSync = dup %v, err %v", dup, err)
	}

	// £30 net + £1.50 VAT (5%), commission 5% of £30 = £1.50.
	if order.TotalAmount != 31.5 || order.PlatformFee != 1.5 || order.VendorPayout != 28.5 {
		t.Fatalf("order totals = total %.2f fee %.2f payout %.2f; want 31.50 / 1.50 / 28.50",
			order.TotalAmount, order.PlatformFee, order.VendorPayout)
	}
	if order.DeliveryOTP == "" {
		t.Fatal("delivery OTP not set")
	}
	if got := scalar[float64](t, db, `SELECT credit_used FROM users WHERE id = $1`, buyer); got != 31.5 {
		t.Fatalf("credit_used = %.2f, want 31.50 reserved", got)
	}
	if got := scalar[float64](t, db, `SELECT total_amount FROM invoices WHERE order_id = $1`, order.ID); got != 31.5 {
		t.Fatalf("invoice total = %.2f, want 31.50", got)
	}
	if got := scalar[int](t, db, `SELECT stock_qty FROM products WHERE id = $1`, productID); got != 7 {
		t.Fatalf("stock = %d, want 7", got)
	}
}

func TestCreateOrderFromSync_RefusesWithoutApprovedCredit(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)

	buyer := fxUser(t, db, fxUserOpts{CreditLimit: 1000, CreditStatus: "pending"})
	vendorID := fxVendor(t, db, fxVendorOpts{})
	productID := fxProduct(t, db, vendorID, 10, 10, 20)

	_, _, err := svc.CreateOrderFromSync(context.Background(), buyer, offlineOrder(vendorID, productID, 1))
	if !errors.Is(err, ErrInsufficientCredit) {
		t.Fatalf("err = %v, want ErrInsufficientCredit", err)
	}
	if n := scalar[int](t, db, `SELECT COUNT(*) FROM orders WHERE user_id = $1`, buyer); n != 0 {
		t.Fatalf("%d orders created, want 0", n)
	}
	if got := scalar[int](t, db, `SELECT stock_qty FROM products WHERE id = $1`, productID); got != 10 {
		t.Fatalf("stock = %d, want 10 (untouched)", got)
	}

	card := offlineOrder(vendorID, productID, 1)
	card.Checkout.PaymentMethod = "card"
	if _, _, err := svc.CreateOrderFromSync(context.Background(), buyer, card); !errors.Is(err, ErrOfflinePayment) {
		t.Fatalf("card offline order: err = %v, want ErrOfflinePayment", err)
	}
}

// A flaky connection makes the client retry the same queued order. Five
// concurrent retries must create one order and reserve credit once.
func TestCreateOrderFromSync_IdempotentUnderConcurrentRetries(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)

	buyer := fxUser(t, db, fxUserOpts{CreditLimit: 1000})
	vendorID := fxVendor(t, db, fxVendorOpts{})
	productID := fxProduct(t, db, vendorID, 10, 100, 20)
	in := offlineOrder(vendorID, productID, 2)

	var created, dups atomic.Int64
	ids := make(chan int, 5)
	var wg sync.WaitGroup
	for i := 0; i < 5; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			order, dup, err := svc.CreateOrderFromSync(context.Background(), buyer, in)
			if err != nil {
				t.Errorf("CreateOrderFromSync: %v", err)
				return
			}
			if dup {
				dups.Add(1)
			} else {
				created.Add(1)
			}
			ids <- order.ID
		}()
	}
	wg.Wait()
	close(ids)

	if created.Load() != 1 || dups.Load() != 4 {
		t.Fatalf("created=%d duplicates=%d, want 1 and 4", created.Load(), dups.Load())
	}
	first := -1
	for id := range ids {
		if first == -1 {
			first = id
		} else if id != first {
			t.Fatalf("retries returned different orders: %d vs %d", id, first)
		}
	}
	if got := scalar[float64](t, db, `SELECT credit_used FROM users WHERE id = $1`, buyer); got != 24 {
		t.Fatalf("credit_used = %.2f, want 24 (reserved once)", got)
	}
}

// Twenty buyers race for five units through the real order path (this
// replaces the old probe-table test, which only exercised Postgres).
func TestPlaceOrder_ConcurrentBuyersCannotOversell(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)

	vendorID := fxVendor(t, db, fxVendorOpts{})
	productID := fxProduct(t, db, vendorID, 10, 5, 20)
	buyers := make([]int, 20)
	for i := range buyers {
		buyers[i] = fxUser(t, db, fxUserOpts{CreditLimit: 1000})
	}

	var won, soldOut atomic.Int64
	var wg sync.WaitGroup
	for _, buyer := range buyers {
		wg.Add(1)
		go func(buyer int) {
			defer wg.Done()
			_, _, err := svc.CreateOrderFromSync(context.Background(), buyer, offlineOrder(vendorID, productID, 1))
			switch {
			case err == nil:
				won.Add(1)
			case errors.Is(err, ErrInsufficientStock):
				soldOut.Add(1)
			default:
				t.Errorf("CreateOrderFromSync: %v", err)
			}
		}(buyer)
	}
	wg.Wait()

	if won.Load() != 5 || soldOut.Load() != 15 {
		t.Fatalf("won=%d soldOut=%d, want 5 and 15", won.Load(), soldOut.Load())
	}
	if got := scalar[int](t, db, `SELECT stock_qty FROM products WHERE id = $1`, productID); got != 0 {
		t.Fatalf("stock = %d, want 0", got)
	}
	// Losers' transactions rolled back: no credit is held for them.
	if got := scalar[float64](t, db, `SELECT SUM(credit_used) FROM users WHERE id = ANY($1)`, intArray(buyers)); got != 60 {
		t.Fatalf("total credit reserved = %.2f, want 60 (5 x £12)", got)
	}
}

func intArray(ids []int) string {
	s := "{"
	for i, id := range ids {
		if i > 0 {
			s += ","
		}
		s += fmt.Sprint(id)
	}
	return s + "}"
}
