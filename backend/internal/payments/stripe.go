package payments

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"time"

	"github.com/buyinggroup/platform/internal/config"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/sony/gobreaker"
	"github.com/stripe/stripe-go/v76"
	"github.com/stripe/stripe-go/v76/checkout/session"
	"github.com/stripe/stripe-go/v76/paymentintent"
	"github.com/stripe/stripe-go/v76/refund"
	"github.com/stripe/stripe-go/v76/webhook"
)

// StripeService handles Stripe payment operations
type StripeService struct {
	config *config.StripeConfig
	logger *logger.Logger
	cb     *gobreaker.CircuitBreaker
}

// NewStripeService creates a new Stripe service
func NewStripeService(cfg *config.StripeConfig, log *logger.Logger) *StripeService {
	// Set Stripe API key
	stripe.Key = cfg.SecretKey

	// Configure Circuit Breaker
	st := gobreaker.Settings{
		Name:        "Stripe",
		MaxRequests: 5,                // Max half-open requests
		Interval:    60 * time.Second, // Clear counts every 60s
		Timeout:     30 * time.Second, // Open state duration
		ReadyToTrip: func(counts gobreaker.Counts) bool {
			// Trip if >5 consecutive failures or failure rate > 50% (min 5 reqs)
			return counts.ConsecutiveFailures > 5 || (counts.Requests >= 5 && float64(counts.TotalFailures)/float64(counts.Requests) > 0.5)
		},
	}

	// A request that Stripe refuses for what is in it says nothing about
	// Stripe's health, so it must not stop the payments of everybody else.
	st.IsSuccessful = func(err error) bool {
		var refused *stripe.Error
		return err == nil || errors.As(err, &refused) &&
			refused.HTTPStatusCode >= 400 && refused.HTTPStatusCode < 500 &&
			refused.HTTPStatusCode != http.StatusTooManyRequests
	}

	return &StripeService{
		config: cfg,
		logger: log,
		cb:     gobreaker.NewCircuitBreaker(st),
	}
}

// CheckoutSessionRequest represents a request to create a checkout session
type CheckoutSessionRequest struct {
	OrderID       int
	OrderNumber   string
	CustomerEmail string
	CustomerName  string
	Items         []CheckoutItem
	Amount        float64 // Total in GBP
	SuccessURL    string
	CancelURL     string
	Metadata      map[string]string
	// ExpiresAt closes the payment page; Stripe then sends
	// checkout.session.expired. Zero means Stripe's default (24h).
	ExpiresAt time.Time
}

// CheckoutItem represents an item in the checkout
type CheckoutItem struct {
	Name        string
	Description string
	Quantity    int64
	UnitPrice   float64 // in GBP
	ImageURL    string
}

// CheckoutSessionResponse represents the response from creating a session
type CheckoutSessionResponse struct {
	SessionID   string `json:"session_id"`
	CheckoutURL string `json:"checkout_url"`
}

// CreateCheckoutSession creates a Stripe Checkout session
func (s *StripeService) CreateCheckoutSession(ctx context.Context, req CheckoutSessionRequest) (*CheckoutSessionResponse, error) {
	result, err := s.cb.Execute(func() (interface{}, error) {
		// Build line items
		lineItems := make([]*stripe.CheckoutSessionLineItemParams, len(req.Items))
		for i, item := range req.Items {
			// Convert GBP to pence with round to avoid IEEE-754 precision loss
			unitAmount := int64(math.Round(item.UnitPrice * 100))

			lineItems[i] = &stripe.CheckoutSessionLineItemParams{
				PriceData: &stripe.CheckoutSessionLineItemPriceDataParams{
					Currency: stripe.String(s.config.Currency),
					ProductData: &stripe.CheckoutSessionLineItemPriceDataProductDataParams{
						Name:        stripe.String(item.Name),
						Description: stripe.String(item.Description),
					},
					UnitAmount: stripe.Int64(unitAmount),
				},
				Quantity: stripe.Int64(item.Quantity),
			}

			// Add image if available
			if item.ImageURL != "" {
				lineItems[i].PriceData.ProductData.Images = []*string{stripe.String(item.ImageURL)}
			}
		}

		// Build metadata
		metadata := map[string]string{
			"order_id":     fmt.Sprintf("%d", req.OrderID),
			"order_number": req.OrderNumber,
		}
		for k, v := range req.Metadata {
			metadata[k] = v
		}

		// Set URLs
		successURL := req.SuccessURL
		if successURL == "" {
			successURL = s.config.SuccessURL + "?session_id={CHECKOUT_SESSION_ID}"
		}
		cancelURL := req.CancelURL
		if cancelURL == "" {
			cancelURL = s.config.CancelURL
		}

		// Create session params
		params := &stripe.CheckoutSessionParams{
			Mode:       stripe.String(string(stripe.CheckoutSessionModePayment)),
			LineItems:  lineItems,
			SuccessURL: stripe.String(successURL),
			CancelURL:  stripe.String(cancelURL),
			Metadata:   metadata,
			PaymentIntentData: &stripe.CheckoutSessionPaymentIntentDataParams{
				Metadata: metadata,
			},
		}

		if !req.ExpiresAt.IsZero() {
			params.ExpiresAt = stripe.Int64(req.ExpiresAt.Unix())
		}

		// Add customer info if available
		if req.CustomerEmail != "" {
			params.CustomerEmail = stripe.String(req.CustomerEmail)
		}

		// Create the session
		return session.New(params)
	})

	if err != nil {
		s.logger.LogPayment("checkout_session_failed", req.OrderID, req.Amount, "card", err)
		return nil, apperrors.Wrap(err, apperrors.ErrStripeError)
	}

	sess := result.(*stripe.CheckoutSession)
	s.logger.LogPayment("checkout_session_created", req.OrderID, req.Amount, "card", nil)

	return &CheckoutSessionResponse{
		SessionID:   sess.ID,
		CheckoutURL: sess.URL,
	}, nil
}

// GetCheckoutSession retrieves a checkout session by ID
func (s *StripeService) GetCheckoutSession(ctx context.Context, sessionID string) (*stripe.CheckoutSession, error) {
	result, err := s.cb.Execute(func() (interface{}, error) {
		return session.Get(sessionID, nil)
	})

	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrStripeError)
	}
	return result.(*stripe.CheckoutSession), nil
}

// RefundRequest represents a refund request
type RefundRequest struct {
	PaymentIntentID string
	Amount          float64 // in GBP, 0 for full refund
	Reason          string
	Metadata        map[string]string
	// IdempotencyKey makes retries return the original refund instead of
	// refunding twice (Stripe keeps keys for 24h).
	IdempotencyKey string
}

// RefundResponse represents the result of a refund
type RefundResponse struct {
	RefundID  string    `json:"refund_id"`
	Status    string    `json:"status"`
	Amount    float64   `json:"amount"`
	Currency  string    `json:"currency"`
	CreatedAt time.Time `json:"created_at"`
}

// CreateRefund creates a refund for a payment
func (s *StripeService) CreateRefund(ctx context.Context, req RefundRequest) (*RefundResponse, error) {
	result, err := s.cb.Execute(func() (interface{}, error) {
		params := &stripe.RefundParams{
			PaymentIntent: stripe.String(req.PaymentIntentID),
			Metadata:      req.Metadata,
		}
		if req.IdempotencyKey != "" {
			params.SetIdempotencyKey(req.IdempotencyKey)
		}

		// Set amount if partial refund (convert to pence with round)
		if req.Amount > 0 {
			params.Amount = stripe.Int64(int64(math.Round(req.Amount * 100)))
		}

		// Set reason if provided
		if req.Reason != "" {
			switch req.Reason {
			case "duplicate":
				params.Reason = stripe.String(string(stripe.RefundReasonDuplicate))
			case "fraudulent":
				params.Reason = stripe.String(string(stripe.RefundReasonFraudulent))
			default:
				params.Reason = stripe.String(string(stripe.RefundReasonRequestedByCustomer))
			}
		}

		return refund.New(params)
	})

	if err != nil {
		s.logger.Error("stripe refund failed",
			"payment_intent_id", req.PaymentIntentID,
			"amount", req.Amount,
			"error", err.Error(),
		)
		return nil, apperrors.Wrap(err, apperrors.ErrRefundFailed)
	}

	r := result.(*stripe.Refund)

	return &RefundResponse{
		RefundID:  r.ID,
		Status:    string(r.Status),
		Amount:    float64(r.Amount) / 100,
		Currency:  string(r.Currency),
		CreatedAt: time.Unix(r.Created, 0),
	}, nil
}

// GetPaymentIntent retrieves a payment intent by ID
func (s *StripeService) GetPaymentIntent(ctx context.Context, paymentIntentID string) (*stripe.PaymentIntent, error) {
	result, err := s.cb.Execute(func() (interface{}, error) {
		return paymentintent.Get(paymentIntentID, nil)
	})

	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrStripeError)
	}
	return result.(*stripe.PaymentIntent), nil
}

// WebhookEvent represents a parsed Stripe webhook event
type WebhookEvent struct {
	Type          string
	EventID       string
	OrderID       int
	OrderNumber   string
	PaymentIntent string
	SessionID     string
	Amount        float64
	Status        string
	Raw           *stripe.Event
}

// VerifyWebhook verifies and parses a Stripe webhook
func (s *StripeService) VerifyWebhook(payload []byte, signature string) (*WebhookEvent, error) {
	event, err := webhook.ConstructEvent(payload, signature, s.config.WebhookSecret)
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrWebhookInvalid)
	}

	webhookEvent := &WebhookEvent{
		Type:    string(event.Type),
		EventID: event.ID,
		Raw:     &event,
	}

	// Parse based on event type
	switch event.Type {
	case "checkout.session.completed", "checkout.session.expired":
		var sess stripe.CheckoutSession
		if err := json.Unmarshal(event.Data.Raw, &sess); err != nil {
			return nil, err
		}
		webhookEvent.SessionID = sess.ID
		webhookEvent.Status = string(sess.PaymentStatus)
		webhookEvent.Amount = float64(sess.AmountTotal) / 100

		// Extract order info from metadata
		if sess.Metadata != nil {
			if orderID, ok := sess.Metadata["order_id"]; ok {
				fmt.Sscanf(orderID, "%d", &webhookEvent.OrderID)
			}
			if orderNumber, ok := sess.Metadata["order_number"]; ok {
				webhookEvent.OrderNumber = orderNumber
			}
		}

		if sess.PaymentIntent != nil {
			webhookEvent.PaymentIntent = sess.PaymentIntent.ID
		}

	case "payment_intent.succeeded":
		var pi stripe.PaymentIntent
		if err := json.Unmarshal(event.Data.Raw, &pi); err != nil {
			return nil, err
		}
		webhookEvent.PaymentIntent = pi.ID
		webhookEvent.Status = string(pi.Status)
		webhookEvent.Amount = float64(pi.Amount) / 100

		// Extract order info from metadata
		if pi.Metadata != nil {
			if orderID, ok := pi.Metadata["order_id"]; ok {
				fmt.Sscanf(orderID, "%d", &webhookEvent.OrderID)
			}
			if orderNumber, ok := pi.Metadata["order_number"]; ok {
				webhookEvent.OrderNumber = orderNumber
			}
		}

	case "payment_intent.payment_failed":
		var pi stripe.PaymentIntent
		if err := json.Unmarshal(event.Data.Raw, &pi); err != nil {
			return nil, err
		}
		webhookEvent.PaymentIntent = pi.ID
		webhookEvent.Status = "failed"
		webhookEvent.Amount = float64(pi.Amount) / 100

		// Extract order info
		if pi.Metadata != nil {
			if orderID, ok := pi.Metadata["order_id"]; ok {
				fmt.Sscanf(orderID, "%d", &webhookEvent.OrderID)
			}
		}

	case "charge.refunded":
		var charge stripe.Charge
		if err := json.Unmarshal(event.Data.Raw, &charge); err != nil {
			return nil, err
		}
		webhookEvent.Amount = float64(charge.AmountRefunded) / 100
		webhookEvent.Status = "refunded"
		if charge.PaymentIntent != nil {
			webhookEvent.PaymentIntent = charge.PaymentIntent.ID
		}
	}

	s.logger.Info("stripe webhook received",
		"type", webhookEvent.Type,
		"order_id", webhookEvent.OrderID,
		"amount", webhookEvent.Amount,
	)

	return webhookEvent, nil
}

// WebhookHandler creates an HTTP handler for Stripe webhooks
func (s *StripeService) WebhookHandler(processEvent func(ctx context.Context, event *WebhookEvent) error) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		const MaxBodyBytes = int64(65536)
		r.Body = http.MaxBytesReader(w, r.Body, MaxBodyBytes)

		payload, err := io.ReadAll(r.Body)
		if err != nil {
			s.logger.Error("webhook read body failed", "error", err)
			http.Error(w, "Error reading request body", http.StatusServiceUnavailable)
			return
		}

		signature := r.Header.Get("Stripe-Signature")
		if signature == "" {
			http.Error(w, "Missing Stripe-Signature header", http.StatusBadRequest)
			return
		}

		event, err := s.VerifyWebhook(payload, signature)
		if err != nil {
			s.logger.Error("webhook verification failed", "error", err)
			http.Error(w, "Invalid signature", http.StatusBadRequest)
			return
		}

		// Process the event
		if err := processEvent(r.Context(), event); err != nil {
			s.logger.Error("webhook processing failed", "error", err, "event_type", event.Type)
			http.Error(w, "Error processing webhook", http.StatusInternalServerError)
			return
		}

		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"received": true}`))
	}
}

// IsEnabled returns true if Stripe is configured
func (s *StripeService) IsEnabled() bool {
	return s.config.SecretKey != ""
}
