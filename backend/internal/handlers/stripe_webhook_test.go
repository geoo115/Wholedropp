package handlers

import (
	"context"
	"errors"
	"fmt"
	"testing"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/payments"
)

type fakeCardPayments struct {
	confirmed, failed, expired int
	confirmErr                 error
	sessionID                  string
}

func (f *fakeCardPayments) ConfirmCardPayment(context.Context, int, string) error {
	f.confirmed++
	return f.confirmErr
}
func (f *fakeCardPayments) MarkCardPaymentAttemptFailed(context.Context, int) error {
	f.failed++
	return nil
}
func (f *fakeCardPayments) ExpireCardCheckout(_ context.Context, _ int, sessionID string) error {
	f.sessionID = sessionID
	f.expired++
	return nil
}

type memEventLog map[string]string

func (m memEventLog) Seen(_ context.Context, id string) (bool, error) { _, ok := m[id]; return ok, nil }
func (m memEventLog) Record(_ context.Context, id, typ string) error  { m[id] = typ; return nil }

func TestStripeWebhook_ReplayIsAcknowledgedNotReapplied(t *testing.T) {
	orders, log := &fakeCardPayments{}, memEventLog{}
	h := NewStripeWebhook(orders, log)
	ev := &payments.WebhookEvent{EventID: "evt_1", Type: "checkout.session.completed", OrderID: 7, Status: "paid", PaymentIntent: "pi_1"}

	for i := 0; i < 3; i++ {
		if err := h.Process(context.Background(), ev); err != nil {
			t.Fatalf("delivery %d: %v", i, err)
		}
	}
	if orders.confirmed != 1 {
		t.Fatalf("ConfirmCardPayment called %d times, want 1", orders.confirmed)
	}
}

func TestStripeWebhook_Routing(t *testing.T) {
	cases := []struct {
		ev                 payments.WebhookEvent
		confirm, fail, exp int
	}{
		{payments.WebhookEvent{Type: "checkout.session.completed", Status: "paid"}, 1, 0, 0},
		{payments.WebhookEvent{Type: "checkout.session.completed", Status: "unpaid"}, 0, 0, 0},
		{payments.WebhookEvent{Type: "payment_intent.succeeded"}, 1, 0, 0},
		{payments.WebhookEvent{Type: "payment_intent.payment_failed"}, 0, 1, 0},
		{payments.WebhookEvent{Type: "checkout.session.expired", SessionID: "cs_1"}, 0, 0, 1},
		{payments.WebhookEvent{Type: "charge.refunded"}, 0, 0, 0},
	}
	for i, c := range cases {
		orders := &fakeCardPayments{}
		ev := c.ev
		ev.EventID, ev.OrderID = fmt.Sprintf("evt_%d", i), 7
		if err := NewStripeWebhook(orders, memEventLog{}).Process(context.Background(), &ev); err != nil {
			t.Fatalf("%s/%s: %v", ev.Type, ev.Status, err)
		}
		if orders.sessionID != ev.SessionID {
			t.Errorf("%s: session %q was not passed on", ev.Type, ev.SessionID)
		}
		if orders.confirmed != c.confirm || orders.failed != c.fail || orders.expired != c.exp {
			t.Errorf("%s/%s: confirm=%d fail=%d expire=%d, want %d/%d/%d", ev.Type, ev.Status,
				orders.confirmed, orders.failed, orders.expired, c.confirm, c.fail, c.exp)
		}
	}
}

// A failed update must not be recorded, so Stripe's retry applies it later.
func TestStripeWebhook_FailureIsRetried(t *testing.T) {
	orders, log := &fakeCardPayments{confirmErr: errors.New("db down")}, memEventLog{}
	h := NewStripeWebhook(orders, log)
	ev := &payments.WebhookEvent{EventID: "evt_retry", Type: "payment_intent.succeeded", OrderID: 7}

	if err := h.Process(context.Background(), ev); err == nil {
		t.Fatal("expected an error so Stripe retries")
	}
	if _, recorded := log["evt_retry"]; recorded {
		t.Fatal("failed event was recorded as applied")
	}

	orders.confirmErr = nil
	if err := h.Process(context.Background(), ev); err != nil || orders.confirmed != 2 {
		t.Fatalf("retry: err=%v confirmed=%d, want nil and 2", err, orders.confirmed)
	}
}

// Money captured for a cancelled order is not retryable: acknowledge it
// (so Stripe stops retrying) and leave it for a manual refund.
func TestStripeWebhook_PaidAfterCancelIsAcknowledged(t *testing.T) {
	orders, log := &fakeCardPayments{confirmErr: fmt.Errorf("%w: order 7", core.ErrPaidAfterCancel)}, memEventLog{}
	ev := &payments.WebhookEvent{EventID: "evt_late", Type: "payment_intent.succeeded", OrderID: 7}
	if err := NewStripeWebhook(orders, log).Process(context.Background(), ev); err != nil {
		t.Fatalf("err = %v, want nil", err)
	}
	if _, recorded := log["evt_late"]; !recorded {
		t.Fatal("event not recorded")
	}
}
