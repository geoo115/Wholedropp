package core

import (
	"context"
	"io"
	"sync/atomic"
	"testing"
	"time"

	"github.com/buyinggroup/platform/internal/logger"
	"github.com/buyinggroup/platform/internal/platform/background"
	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

type countingEmail struct {
	noopEmail
	confirmations atomic.Int64
}

func (c *countingEmail) SendOrderConfirmation(*Order, string) error {
	c.confirmations.Add(1)
	return nil
}

// Confirmation emails used to be bare goroutines: a deploy could cut
// them off and nothing waited for them. They now go through the runner,
// whose Shutdown drains queued work before the process exits.
func TestOrderConfirmationEmail_DrainedOnShutdown(t *testing.T) {
	db := pgtest.New(t)
	log := logger.New(logger.LoggerConfig{Level: "error", Format: "text", Output: io.Discard})
	bg := background.New(1, 10, time.Minute, log)
	email := &countingEmail{}
	svc := NewOrderService(db, NewCartService(db, nil), NewCreditService(db),
		NewIntegrationService(db, "", "", ""), NewLoyaltyService(db), email, log, bg)

	buyer := fxUser(t, db, fxUserOpts{CreditLimit: 100})
	vendorID := fxVendor(t, db, fxVendorOpts{})
	productID := fxProduct(t, db, vendorID, 10, 10, 20)
	if _, _, err := svc.CreateOrderFromSync(context.Background(), buyer, offlineOrder(vendorID, productID, 1)); err != nil {
		t.Fatal(err)
	}

	if err := bg.Shutdown(context.Background()); err != nil {
		t.Fatal(err)
	}
	if got := email.confirmations.Load(); got != 1 {
		t.Fatalf("confirmation emails sent = %d, want 1", got)
	}
}
