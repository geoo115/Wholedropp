package middleware

import (
	"context"
	"net/http"
	"time"

	"github.com/buyinggroup/platform/internal/logger"
	"github.com/go-chi/chi/v5/middleware"
)

// RequestLogger is a middleware that logs the start and end of each request
func RequestLogger(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()

		// Get request ID from chi middleware
		reqID := middleware.GetReqID(r.Context())

		// Add to logger context
		ctx := context.WithValue(r.Context(), logger.RequestIDKey, reqID)

		// Wrap writer to capture status and size
		ww := middleware.NewWrapResponseWriter(w, r.ProtoMajor)

		// Serve request with updated context
		next.ServeHTTP(ww, r.WithContext(ctx))

		// Log request
		logger.Get().LogRequest(logger.HTTPRequest{
			Method:     r.Method,
			Path:       r.URL.Path,
			RemoteAddr: r.RemoteAddr,
			UserAgent:  r.UserAgent(),
			Latency:    time.Since(start),
			Status:     ww.Status(),
			Size:       int64(ww.BytesWritten()),
		})
	})
}
