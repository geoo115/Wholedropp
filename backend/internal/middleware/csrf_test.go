package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/buyinggroup/platform/internal/config"
)

func TestCSRFMiddleware(t *testing.T) {
	cfg := &config.Config{CORS: config.CORSConfig{AllowedOrigins: []string{"https://wholedropp.com"}}}
	h := CSRFMiddleware(cfg)(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusNoContent) }))

	cases := []struct {
		name, method, path, origin, referer string
		want                                int
	}{
		{"safe method passes", http.MethodGet, "/api/v1/orders", "https://evil.example", "", http.StatusNoContent},
		{"same-site POST passes", http.MethodPost, "/api/v1/orders", "https://wholedropp.com", "", http.StatusNoContent},
		{"referer fallback passes", http.MethodPost, "/api/v1/orders", "", "https://wholedropp.com/checkout", http.StatusNoContent},
		{"cross-site POST is blocked", http.MethodPost, "/api/v1/orders", "https://evil.example", "", http.StatusForbidden},
		{"look-alike host is blocked", http.MethodPost, "/api/v1/orders", "https://wholedropp.com.evil.example", "", http.StatusForbidden},
		{"no Origin and no Referer is blocked", http.MethodDelete, "/api/v1/cart", "", "", http.StatusForbidden},
		{"signed webhooks are exempt", http.MethodPost, "/webhook/stripe", "", "", http.StatusNoContent},
		{"same host (behind Caddy) passes", http.MethodPost, "/api/v1/auth/login", "http://example.com", "", http.StatusNoContent},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			req := httptest.NewRequest(c.method, c.path, nil)
			if c.origin != "" {
				req.Header.Set("Origin", c.origin)
			}
			if c.referer != "" {
				req.Header.Set("Referer", c.referer)
			}
			rec := httptest.NewRecorder()
			h.ServeHTTP(rec, req)
			if rec.Code != c.want {
				t.Fatalf("status = %d, want %d", rec.Code, c.want)
			}
		})
	}
}
