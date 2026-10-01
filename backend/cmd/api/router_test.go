package main

import (
	"net/http"
	"reflect"
	"strings"
	"testing"

	"github.com/buyinggroup/platform/internal/config"
	"github.com/buyinggroup/platform/internal/handlers"
	"github.com/buyinggroup/platform/internal/payments"
	"github.com/go-chi/chi/v5"
)

// testDeps gives every handler a zero value: routing only needs method
// values, nothing is invoked.
func testDeps(t *testing.T) routerDeps {
	var h apiHandlers
	v := reflect.ValueOf(&h).Elem()
	for i := 0; i < v.NumField(); i++ {
		f := v.Field(i)
		reflect.NewAt(f.Type(), f.Addr().UnsafePointer()).Elem().Set(reflect.New(f.Type().Elem()))
	}
	return routerDeps{cfg: &config.Config{}, uploadDir: t.TempDir(), h: h}
}

func routes(t *testing.T, handler http.Handler) map[string]bool {
	t.Helper()
	got := map[string]bool{}
	err := chi.Walk(handler.(chi.Routes), func(method, route string, _ http.Handler, _ ...func(http.Handler) http.Handler) error {
		got[method+" "+strings.ReplaceAll(route, "/*/", "/")] = true
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	return got
}

func TestNewRouter_BuildsWithoutDuplicates(t *testing.T) {
	handler, err := newRouter(testDeps(t))
	if err != nil {
		t.Fatalf("newRouter: %v", err)
	}
	got := routes(t, handler)

	for _, want := range []string{
		"POST /api/v1/orders",
		"POST /api/v1/admin/credit/invoices/{id}/mark-paid",
		"PUT /api/v1/admin/users/{id}/credit-limit",
		"POST /api/v1/driver/deliveries/{id}/complete",
	} {
		if !got[want] {
			t.Errorf("route %q missing", want)
		}
	}
	for _, gone := range []string{
		"POST /api/v1/credit/invoices/{id}/pay", // buyers cannot settle their own invoices
		"POST /api/v1/auth/request-otp",         // OTP login is off by default
		"POST /webhook/stripe",                  // only mounted when Stripe is configured
	} {
		if got[gone] {
			t.Errorf("route %q should not be mounted", gone)
		}
	}
}

func TestNewRouter_StripeWebhookWhenConfigured(t *testing.T) {
	d := testDeps(t)
	d.stripe = new(payments.StripeService)
	d.stripeWebhook = new(handlers.StripeWebhook)
	handler, err := newRouter(d)
	if err != nil {
		t.Fatal(err)
	}
	if !routes(t, handler)["POST /webhook/stripe"] {
		t.Fatal("stripe webhook not mounted")
	}
}

func TestStrictRouter_ReportsDuplicates(t *testing.T) {
	r := newStrictRouter()
	noop := func(http.ResponseWriter, *http.Request) {}
	r.Route("/admin", func(r chi.Router) {
		r.Get("/stats", noop)
		r.Group(func(r chi.Router) { r.Get("/stats", noop) })
	})
	if dups := r.duplicates(); len(dups) != 1 || dups[0] != "GET /admin/stats" {
		t.Fatalf("duplicates = %v, want [GET /admin/stats]", dups)
	}
}
