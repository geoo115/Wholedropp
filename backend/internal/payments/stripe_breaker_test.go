package payments

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/buyinggroup/platform/internal/config"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/stripe/stripe-go/v76"
)

// Requests that Stripe refuses for their content must not stop the payments of
// everybody else; failures of Stripe itself still must.
func TestCircuitBreaker_CountsOnlyStripesOwnFailures(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		switch {
		case strings.Contains(string(body), "pi_refunded"):
			w.WriteHeader(http.StatusBadRequest)
			_, _ = io.WriteString(w, `{"error":{"type":"invalid_request_error","code":"charge_already_refunded","message":"already refunded"}}`)
		case strings.Contains(string(body), "pi_down"):
			w.WriteHeader(http.StatusBadGateway)
			_, _ = io.WriteString(w, `{"error":{"type":"api_error","message":"down"}}`)
		default:
			_, _ = io.WriteString(w, `{"id":"re_1","object":"refund","status":"succeeded","amount":500,"currency":"gbp"}`)
		}
	}))
	defer server.Close()
	previous := stripe.GetBackend(stripe.APIBackend)
	stripe.SetBackend(stripe.APIBackend, stripe.GetBackendWithConfig(stripe.APIBackend, &stripe.BackendConfig{
		URL: stripe.String(server.URL), MaxNetworkRetries: stripe.Int64(0),
	}))
	defer stripe.SetBackend(stripe.APIBackend, previous)

	for intent, wantOpen := range map[string]bool{"pi_refunded": false, "pi_down": true} {
		svc := NewStripeService(&config.StripeConfig{SecretKey: "sk_test_x", Currency: "gbp"}, logger.Get())
		for range 8 {
			if _, err := svc.CreateRefund(context.Background(), RefundRequest{PaymentIntentID: intent, Amount: 5}); err == nil {
				t.Fatalf("%s: a refused refund was reported as done", intent)
			}
		}
		_, err := svc.CreateRefund(context.Background(), RefundRequest{PaymentIntentID: "pi_good", Amount: 5})
		if open := err != nil; open != wantOpen {
			t.Errorf("after failures of %s: breaker open = %v, want %v (%v)", intent, open, wantOpen, err)
		}
	}
}
