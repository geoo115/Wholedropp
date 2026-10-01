package payments

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/buyinggroup/platform/internal/config"
	"github.com/buyinggroup/platform/internal/logger"
)

const testWebhookSecret = "whsec_test_harness_secret"

// signPayload builds a Stripe-Signature header the same way Stripe does:
// t=<unix>,v1=<hex HMAC-SHA256(secret, "t.payload")>.
func signPayload(secret string, payload []byte, ts time.Time) string {
	msg := fmt.Sprintf("%d.%s", ts.Unix(), payload)
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(msg))
	return fmt.Sprintf("t=%d,v1=%s", ts.Unix(), hex.EncodeToString(mac.Sum(nil)))
}

func testStripeService() *StripeService {
	logCfg := logger.LoggerConfig{Level: "error", Format: "text", Output: os.Stdout, ServiceName: "test"}
	return &StripeService{
		config: &config.StripeConfig{
			SecretKey:     "sk_test_harness",
			WebhookSecret: testWebhookSecret,
			Currency:      "gbp",
		},
		logger: logger.New(logCfg),
	}
}

func checkoutCompletedPayload(orderID int) []byte {
	return []byte(fmt.Sprintf(`{
		"id": "evt_test_completed",
		"api_version": "2023-10-16",
		"type": "checkout.session.completed",
		"data": {"object": {
			"id": "cs_test_123",
			"payment_status": "paid",
			"amount_total": 12000,
			"metadata": {"order_id": "%d", "order_number": "ORD-TEST"},
			"payment_intent": "pi_test_123"
		}}
	}`, orderID))
}

func TestWebhookHandler_MissingSignature(t *testing.T) {
	svc := testStripeService()
	h := svc.WebhookHandler(func(ctx context.Context, e *WebhookEvent) error { return nil })

	req := httptest.NewRequest("POST", "/webhook/stripe", strings.NewReader(`{}`))
	rec := httptest.NewRecorder()
	h(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("missing signature: got %d, want 400", rec.Code)
	}
}

func TestWebhookHandler_BadSignature(t *testing.T) {
	svc := testStripeService()
	called := false
	h := svc.WebhookHandler(func(ctx context.Context, e *WebhookEvent) error { called = true; return nil })

	payload := checkoutCompletedPayload(42)
	req := httptest.NewRequest("POST", "/webhook/stripe", strings.NewReader(string(payload)))
	req.Header.Set("Stripe-Signature", signPayload("wrong_secret", payload, time.Now()))
	rec := httptest.NewRecorder()
	h(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("bad signature: got %d, want 400", rec.Code)
	}
	if called {
		t.Fatalf("processEvent must not run on invalid signature")
	}
}

func TestWebhookHandler_CheckoutCompleted(t *testing.T) {
	svc := testStripeService()
	var got *WebhookEvent
	h := svc.WebhookHandler(func(ctx context.Context, e *WebhookEvent) error { got = e; return nil })

	payload := checkoutCompletedPayload(42)
	req := httptest.NewRequest("POST", "/webhook/stripe", strings.NewReader(string(payload)))
	req.Header.Set("Stripe-Signature", signPayload(testWebhookSecret, payload, time.Now()))
	rec := httptest.NewRecorder()
	h(rec, req)

	if rec.Code != http.StatusOK {
		body, _ := io.ReadAll(rec.Result().Body)
		t.Fatalf("valid webhook: got %d (%s), want 200", rec.Code, body)
	}
	if got == nil {
		t.Fatalf("processEvent was not called")
	}
	if got.OrderID != 42 || got.PaymentIntent != "pi_test_123" || got.Amount != 120.00 {
		t.Fatalf("unexpected parsed event: %+v", got)
	}
}

// Stripe retries delivery until 2xx: the handler must accept repeats.
// Exactly-once semantics live in the service layer (ConfirmCardPayment is
// idempotent on already-paid orders); the transport must never 5xx a retry.
func TestWebhookHandler_RedeliveryAccepted(t *testing.T) {
	svc := testStripeService()
	calls := 0
	h := svc.WebhookHandler(func(ctx context.Context, e *WebhookEvent) error { calls++; return nil })

	payload := checkoutCompletedPayload(7)
	for i := 0; i < 2; i++ {
		req := httptest.NewRequest("POST", "/webhook/stripe", strings.NewReader(string(payload)))
		req.Header.Set("Stripe-Signature", signPayload(testWebhookSecret, payload, time.Now()))
		rec := httptest.NewRecorder()
		h(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("delivery %d: got %d, want 200", i, rec.Code)
		}
	}
	if calls != 2 {
		t.Fatalf("expected 2 deliveries, got %d", calls)
	}
}

func TestWebhookHandler_OversizedBody(t *testing.T) {
	svc := testStripeService()
	h := svc.WebhookHandler(func(ctx context.Context, e *WebhookEvent) error { return nil })

	big := strings.Repeat("x", 70000)
	req := httptest.NewRequest("POST", "/webhook/stripe", strings.NewReader(big))
	rec := httptest.NewRecorder()
	h(rec, req)

	if rec.Code == http.StatusOK {
		t.Fatalf("oversized body must not be accepted")
	}
}
