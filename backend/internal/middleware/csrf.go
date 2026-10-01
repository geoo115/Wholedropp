package middleware

import (
	"net/http"
	"net/url"
	"strings"

	"github.com/buyinggroup/platform/internal/config"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/handlers"
)

// CSRFMiddleware enforces strict Origin/Referer checking for state-changing requests
func CSRFMiddleware(cfg *config.Config) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// Skip for safe methods (GET, HEAD, OPTIONS)
			if r.Method == http.MethodGet || r.Method == http.MethodHead || r.Method == http.MethodOptions {
				next.ServeHTTP(w, r)
				return
			}

			// SECURITY & WEBHOOK FIX: Webhook endpoints (e.g. Stripe, external services)
			// do not send browser Origin/Referer headers and rely on signature verification.
			path := r.URL.Path
			if strings.HasPrefix(path, "/webhook") || strings.HasPrefix(path, "/api/v1/webhook") {
				next.ServeHTTP(w, r)
				return
			}

			// Get Origin and Referer
			origin := r.Header.Get("Origin")
			referer := r.Header.Get("Referer")

			// Allow mobile/native clients (Capacitor/Ionic)
			if origin == "capacitor://localhost" || origin == "ionic://localhost" {
				next.ServeHTTP(w, r)
				return
			}

			// If no Origin or Referer, block (strict mode for browser APIs)
			if origin == "" && referer == "" {
				handlers.RespondAppError(w, apperrors.ErrForbidden.WithDetails("Missing Origin or Referer header"))
				return
			}

			// Same allowlist as CORS, plus same-host requests: a cross-site
			// page controls its own Origin but not our Host header, so an
			// Origin naming this host is not a cross-site request.
			allowedOrigins := cfg.CORS.AllowedOrigins

			valid := false
			if u, err := url.Parse(origin); origin != "" && err == nil && u.Host != "" && strings.EqualFold(u.Host, r.Host) {
				valid = true
			} else if origin != "" {
				for _, allowed := range allowedOrigins {
					if originAllowed(origin, allowed) {
						valid = true
						break
					}
				}
			} else if referer != "" {
				for _, allowed := range allowedOrigins {
					if refererAllowed(referer, allowed) {
						valid = true
						break
					}
				}
			}

			if !valid {
				handlers.RespondAppError(w, apperrors.ErrForbidden.WithDetails("CSRF validation failed: Origin/Referer mismatch"))
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}

func originAllowed(origin string, allowed string) bool {
	if allowed == "*" {
		return true
	}

	originURL, err := url.Parse(origin)
	if err != nil || originURL.Scheme == "" || originURL.Host == "" {
		return false
	}

	allowedURL, err := url.Parse(allowed)
	if err != nil || allowedURL.Scheme == "" || allowedURL.Host == "" {
		return false
	}

	return strings.EqualFold(originURL.Scheme, allowedURL.Scheme) &&
		strings.EqualFold(originURL.Host, allowedURL.Host)
}

func refererAllowed(referer string, allowed string) bool {
	if allowed == "*" {
		return true
	}

	refererURL, err := url.Parse(referer)
	if err != nil || refererURL.Scheme == "" || refererURL.Host == "" {
		return false
	}

	allowedURL, err := url.Parse(allowed)
	if err != nil || allowedURL.Scheme == "" || allowedURL.Host == "" {
		return false
	}

	return strings.EqualFold(refererURL.Scheme, allowedURL.Scheme) &&
		strings.EqualFold(refererURL.Host, allowedURL.Host)
}
