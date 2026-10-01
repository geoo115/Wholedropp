package handlers

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/buyinggroup/platform/internal/validator"
)

// Response helpers
type Response struct {
	Success bool        `json:"success"`
	Data    interface{} `json:"data,omitempty"`
	Error   *ErrorBody  `json:"error,omitempty"`
	Meta    *Meta       `json:"meta,omitempty"`
}

type ErrorBody struct {
	Code    string            `json:"code"`
	Message string            `json:"message"`
	Details string            `json:"details,omitempty"`
	Fields  map[string]string `json:"fields,omitempty"`
}

type Meta struct {
	Page       int `json:"page,omitempty"`
	PageSize   int `json:"page_size,omitempty"`
	Total      int `json:"total,omitempty"`
	TotalPages int `json:"total_pages,omitempty"`
}

func respondJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(Response{
		Success: status >= 200 && status < 300,
		Data:    data,
	})
}

func respondError(w http.ResponseWriter, status int, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(Response{
		Success: false,
		Error: &ErrorBody{
			Code:    "ERROR",
			Message: message,
		},
	})
}

// RespondAppError responds with an AppError
func RespondAppError(w http.ResponseWriter, err error) {
	appErr := apperrors.GetAppError(err)
	if appErr == nil {
		// Wrap unknown errors
		appErr = apperrors.Internalf("An unexpected error occurred")
		appErr.Err = err
	}

	status := appErr.HTTPStatus
	if status == 0 {
		status = http.StatusInternalServerError
	}

	body := &ErrorBody{
		Code:    appErr.Code,
		Message: appErr.Message,
		Details: appErr.Details,
		Fields:  appErr.Fields,
	}
	// Server-side failures are logged in full and answered generically:
	// their messages and details can carry SQL errors and internal state.
	if status >= http.StatusInternalServerError {
		logger.Get().Error("request failed", "code", appErr.Code, "message", appErr.Message,
			"details", appErr.Details, "error", appErr.Err)
		body.Message, body.Details = "An unexpected error occurred", ""
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(Response{Success: false, Error: body})
}

// RespondValidationError responds with validation errors
func RespondValidationError(w http.ResponseWriter, errors validator.ValidationErrors) {
	fields := make(map[string]string)
	for _, e := range errors {
		if _, exists := fields[e.Field]; !exists {
			fields[e.Field] = e.Message
		}
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusBadRequest)
	json.NewEncoder(w).Encode(Response{
		Success: false,
		Error: &ErrorBody{
			Code:    apperrors.CodeValidationFailed,
			Message: "Validation failed",
			Fields:  fields,
		},
	})
}

// Context keys
type contextKey string

const (
	UserContextKey   contextKey = "user"
	VendorContextKey contextKey = "vendor_id"
	RequestIDKey     contextKey = "request_id"
)

// GetUserFromContext retrieves the user from context
func GetUserFromContext(ctx context.Context) *core.User {
	user, ok := ctx.Value(UserContextKey).(*core.User)
	if !ok {
		return nil
	}
	return user
}

// GetUserID returns the user ID from context (shorthand)
func GetUserID(r *http.Request) int {
	user := GetUserFromContext(r.Context())
	if user == nil {
		return 0
	}
	return user.ID
}

// GetIsAdmin returns true if the user in context is an admin
func GetIsAdmin(r *http.Request) bool {
	user := GetUserFromContext(r.Context())
	if user == nil {
		return false
	}
	return user.IsAdmin
}

// GetVendorID returns the vendor ID from context
func GetVendorID(r *http.Request) int {
	vendorID, ok := r.Context().Value(VendorContextKey).(int)
	if !ok {
		return 0
	}
	return vendorID
}

// AuthMiddleware validates JWT tokens
func AuthMiddleware(authService *core.AuthService) func(http.Handler) http.Handler {

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			tokenString := ""

			// 1. Try Authorization header
			authHeader := r.Header.Get("Authorization")
			if authHeader != "" {
				parts := strings.Split(authHeader, " ")
				if len(parts) == 2 && parts[0] == "Bearer" {
					tokenString = parts[1]
				}
			}

			// 2. Try Cookie if no header
			if tokenString == "" {
				cookie, err := r.Cookie("access_token")
				if err == nil {
					tokenString = cookie.Value
				}
			}

			if tokenString == "" {
				RespondAppError(w, apperrors.ErrUnauthorized.WithDetails("Missing authorization header or cookie"))
				return
			}

			// Validate token
			user, err := authService.ValidateToken(tokenString)
			if err != nil {
				switch {
				case errors.Is(err, core.ErrAccountSuspended):
					RespondAppError(w, apperrors.ErrAccountSuspended)
				case strings.Contains(err.Error(), "expired"):
					RespondAppError(w, apperrors.ErrTokenExpired)
				default:
					RespondAppError(w, apperrors.ErrTokenInvalid)
				}
				return
			}

			// Add user to context and logger context
			ctx := context.WithValue(r.Context(), UserContextKey, user)
			ctx = context.WithValue(ctx, logger.UserIDKey, user.ID)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// AdminMiddleware checks if user is admin
func AdminMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		user := GetUserFromContext(r.Context())
		if user == nil || !user.IsAdmin {
			RespondAppError(w, apperrors.ErrForbidden.WithDetails("Admin access required"))
			return
		}
		next.ServeHTTP(w, r)
	})
}

// VendorMiddleware resolves the caller's vendor account and blocks
// suspended vendors. Pending vendors keep access so they can finish
// onboarding (their products stay hidden until an admin approves them).
func VendorMiddleware(db *sql.DB) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			user := GetUserFromContext(r.Context())
			if user == nil {
				RespondAppError(w, apperrors.ErrUnauthorized)
				return
			}

			// Prefer the vendor linked on the user row; fall back to the
			// vendor the user owns (older accounts were not linked).
			linkedID := 0
			if user.VendorID != nil {
				linkedID = *user.VendorID
			}
			var vendorID int
			var status string
			err := db.QueryRowContext(r.Context(), `
				SELECT id, COALESCE(status, 'active') FROM vendors
				WHERE ($1 > 0 AND id = $1) OR ($1 = 0 AND user_id = $2)
				ORDER BY id LIMIT 1
			`, linkedID, user.ID).Scan(&vendorID, &status)
			if err == sql.ErrNoRows {
				RespondAppError(w, apperrors.ErrForbidden.WithDetails("Vendor account required. Please contact support to set up your vendor profile."))
				return
			}
			if err != nil {
				logger.FromContext(r.Context()).Error("vendor lookup failed", "user_id", user.ID, "error", err)
				RespondAppError(w, apperrors.ErrInternal)
				return
			}
			if status == "suspended" {
				RespondAppError(w, apperrors.ErrForbidden.WithDetails("This vendor account is suspended."))
				return
			}

			ctx := context.WithValue(r.Context(), VendorContextKey, vendorID)
			ctx = context.WithValue(ctx, logger.VendorIDKey, vendorID)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// DriverMiddleware checks if user has the driver role
func DriverMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		user := GetUserFromContext(r.Context())
		if user == nil || user.Role != "driver" {
			RespondAppError(w, apperrors.ErrForbidden.WithDetails("Driver access required"))
			return
		}
		next.ServeHTTP(w, r)
	})
}

// MaintenanceModeMiddleware blocks requests when maintenance mode is enabled
func MaintenanceModeMiddleware(enabled bool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if enabled {
				// Allow health checks
				if r.URL.Path == "/health" || r.URL.Path == "/ready" {
					next.ServeHTTP(w, r)
					return
				}
				RespondAppError(w, apperrors.ErrServiceUnavailable.WithDetails("System is under maintenance"))
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
