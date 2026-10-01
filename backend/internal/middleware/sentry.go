package middleware

import (
	"net/http"
	"time"

	"github.com/getsentry/sentry-go"
)

// InitSentry initializes Sentry when SENTRY_DSN is set; otherwise a no-op
// (local dev stays dependency-free at runtime).
func InitSentry(dsn, environment string) error {
	if dsn == "" {
		return nil
	}
	return sentry.Init(sentry.ClientOptions{
		Dsn:         dsn,
		Environment: environment,
	})
}

// SentryRecoverer is a chi-compatible panic recoverer: always logs and
// returns 500 like the stdlib recoverer, and additionally reports the panic
// to Sentry when initialized.
func SentryRecoverer(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if rec := recover(); rec != nil {
				sentry.CurrentHub().Recover(rec)
				sentry.Flush(2 * time.Second)
				http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
			}
		}()
		next.ServeHTTP(w, r)
	})
}
