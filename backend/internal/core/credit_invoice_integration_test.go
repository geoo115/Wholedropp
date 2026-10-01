package core

import (
	"context"
	"errors"
	"sync"
	"sync/atomic"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// Ten admins clicking "mark paid" at once must release the buyer's credit
// exactly once and write exactly one ledger row.
func TestMarkInvoicePaid_ReleasesCreditExactlyOnce(t *testing.T) {
	db := pgtest.New(t)
	svc := NewCreditService(db)

	userID := fxUser(t, db, fxUserOpts{CreditLimit: 1000, CreditUsed: 240})
	invoiceID := fxInvoice(t, db, userID, 200, 40)

	var paid, rejected atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 10; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, err := svc.MarkInvoicePaid(context.Background(), invoiceID, "BACS-123")
			switch {
			case err == nil:
				paid.Add(1)
			case errors.Is(err, ErrInvoiceNotPayable):
				rejected.Add(1)
			default:
				t.Errorf("MarkInvoicePaid: %v", err)
			}
		}()
	}
	wg.Wait()

	if paid.Load() != 1 || rejected.Load() != 9 {
		t.Fatalf("paid=%d rejected=%d, want 1 and 9", paid.Load(), rejected.Load())
	}
	if got := scalar[float64](t, db, `SELECT credit_used FROM users WHERE id = $1`, userID); got != 0 {
		t.Fatalf("credit_used = %.2f, want 0", got)
	}
	if got := scalar[int](t, db, `SELECT COUNT(*) FROM transactions WHERE reference_type = 'invoice' AND reference_id = $1`, invoiceID); got != 1 {
		t.Fatalf("ledger rows = %d, want 1", got)
	}
}

func TestMarkInvoicePaid_UnknownInvoice(t *testing.T) {
	db := pgtest.New(t)
	_, err := NewCreditService(db).MarkInvoicePaid(context.Background(), 999999, "BACS-1")
	if !errors.Is(err, ErrInvoiceNotFound) {
		t.Fatalf("err = %v, want ErrInvoiceNotFound", err)
	}
}
