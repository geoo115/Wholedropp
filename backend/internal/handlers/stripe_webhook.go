package handlers

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/buyinggroup/platform/internal/payments"
)

// cardPayments is the slice of OrderService the Stripe webhook drives.
type cardPayments interface {
	ConfirmCardPayment(ctx context.Context, orderID int, paymentIntent string) error
	MarkCardPaymentAttemptFailed(ctx context.Context, orderID int) error
	ExpireCardCheckout(ctx context.Context, orderID int, sessionID string) error
}

// stripeEventLog records which webhook events were already applied.
type stripeEventLog interface {
	Seen(ctx context.Context, eventID string) (bool, error)
	Record(ctx context.Context, eventID, eventType string) error
}

// StripeWebhook applies verified Stripe events to orders.
//
// Stripe delivers at least once and retries on any non-2xx, so: a replay
// of an applied event is acknowledged without re-applying it, an error
// is returned (-> 500 -> Stripe retries) and the event is only recorded
// as applied after the order update committed.
type StripeWebhook struct {
	orders cardPayments
	events stripeEventLog
}

func NewStripeWebhook(orders cardPayments, events stripeEventLog) *StripeWebhook {
	return &StripeWebhook{orders: orders, events: events}
}

// Process is passed to payments.StripeService.WebhookHandler.
func (h *StripeWebhook) Process(ctx context.Context, ev *payments.WebhookEvent) error {
	log := logger.FromContext(ctx).WithFields(map[string]any{"event_id": ev.EventID, "type": ev.Type, "order_id": ev.OrderID})

	if seen, err := h.events.Seen(ctx, ev.EventID); err != nil {
		return err
	} else if seen {
		log.Info("stripe event already applied, acknowledging replay")
		return nil
	}

	if err := h.apply(ctx, ev); err != nil {
		if errors.Is(err, core.ErrPaidAfterCancel) {
			// Not retryable: the payment is recorded, a human must refund it.
			log.Error("REFUND NEEDED: card payment captured for a cancelled order", "error", err)
		} else {
			return err
		}
	}
	return h.events.Record(ctx, ev.EventID, ev.Type)
}

func (h *StripeWebhook) apply(ctx context.Context, ev *payments.WebhookEvent) error {
	if ev.OrderID <= 0 {
		return nil // not one of our orders (e.g. created in the Stripe dashboard)
	}
	switch ev.Type {
	case "checkout.session.completed":
		// Card payments complete as "paid"; anything else (e.g. delayed
		// bank debits) is not supported and must not mark the order paid.
		if ev.Status != "paid" {
			return nil
		}
		return h.orders.ConfirmCardPayment(ctx, ev.OrderID, ev.PaymentIntent)
	case "payment_intent.succeeded":
		return h.orders.ConfirmCardPayment(ctx, ev.OrderID, ev.PaymentIntent)
	case "payment_intent.payment_failed":
		// One declined attempt; the buyer can retry on the same page.
		return h.orders.MarkCardPaymentAttemptFailed(ctx, ev.OrderID)
	case "checkout.session.expired":
		return h.orders.ExpireCardCheckout(ctx, ev.OrderID, ev.SessionID)
	}
	return nil
}

// stripeCheckoutSessions adapts payments.StripeService to core.CheckoutSessions.
type stripeCheckoutSessions struct {
	stripe *payments.StripeService
}

func (s stripeCheckoutSessions) Create(ctx context.Context, order *core.Order, expiresAt time.Time) (string, string, error) {
	sess, err := s.stripe.CreateCheckoutSession(ctx, payments.CheckoutSessionRequest{
		OrderID:     order.ID,
		OrderNumber: order.OrderNumber,
		Amount:      order.TotalAmount,
		ExpiresAt:   expiresAt,
		Items: []payments.CheckoutItem{{
			Name:        fmt.Sprintf("Order %s", order.OrderNumber),
			Description: fmt.Sprintf("Payment for order %s", order.OrderNumber),
			Quantity:    1,
			UnitPrice:   order.TotalAmount,
		}},
	})
	if err != nil {
		return "", "", err
	}
	return sess.SessionID, sess.CheckoutURL, nil
}

func (s stripeCheckoutSessions) Lookup(ctx context.Context, id string) (string, bool, error) {
	sess, err := s.stripe.GetCheckoutSession(ctx, id)
	if err != nil {
		return "", false, err
	}
	return sess.URL, sess.Status == "open", nil
}
