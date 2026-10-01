package errors

import (
	"errors"
	"fmt"
	"maps"
	"net/http"
)

// Error codes for API responses
const (
	// Authentication errors (1xxx)
	CodeInvalidCredentials = "AUTH_001"
	CodeTokenExpired       = "AUTH_002"
	CodeTokenInvalid       = "AUTH_003"
	CodeUnauthorized       = "AUTH_004"
	CodeForbidden          = "AUTH_005"
	CodeUserNotFound       = "AUTH_006"
	CodeUserExists         = "AUTH_007"
	CodeInvalidOTP         = "AUTH_008"
	CodeOTPExpired         = "AUTH_009"
	CodeAccountSuspended   = "AUTH_010"

	// Validation errors (2xxx)
	CodeValidationFailed = "VAL_001"
	CodeInvalidInput     = "VAL_002"
	CodeMissingField     = "VAL_003"
	CodeInvalidFormat    = "VAL_004"

	// Resource errors (3xxx)
	CodeNotFound      = "RES_001"
	CodeAlreadyExists = "RES_002"
	CodeConflict      = "RES_003"
	CodeGone          = "RES_004"

	// Business logic errors (4xxx)
	CodeInsufficientCredit  = "BIZ_001"
	CodeMinimumNotMet       = "BIZ_002"
	CodeOrderNotCancellable = "BIZ_003"
	CodeOrderNotDeliverable = "BIZ_004"
	CodeProductUnavailable  = "BIZ_005"
	CodeInsufficientStock   = "BIZ_006"
	CodeVendorInactive      = "BIZ_007"
	CodeRefundNotAllowed    = "BIZ_008"
	CodePaymentFailed       = "BIZ_009"
	CodePayoutMinimumNotMet = "BIZ_010"
	CodeCreditNotApproved   = "BIZ_011"

	// Payment errors (5xxx)
	CodeStripeError     = "PAY_001"
	CodePaymentDeclined = "PAY_003"
	CodeRefundFailed    = "PAY_004"
	CodeWebhookInvalid  = "PAY_005"

	// System errors (9xxx)
	CodeInternalError        = "SYS_001"
	CodeDatabaseError        = "SYS_002"
	CodeExternalServiceError = "SYS_003"
	CodeRateLimited          = "SYS_004"
	CodeServiceUnavailable   = "SYS_005"
)

// AppError represents an application error with context
type AppError struct {
	Code       string                 `json:"code"`
	Message    string                 `json:"message"`
	Details    string                 `json:"details,omitempty"`
	HTTPStatus int                    `json:"-"`
	Err        error                  `json:"-"`
	Fields     map[string]string      `json:"fields,omitempty"`
	Context    map[string]interface{} `json:"-"` // Internal context for logging
}

// Error implements the error interface
func (e *AppError) Error() string {
	if e.Err != nil {
		return fmt.Sprintf("%s: %s (%v)", e.Code, e.Message, e.Err)
	}
	return fmt.Sprintf("%s: %s", e.Code, e.Message)
}

// Unwrap returns the underlying error
func (e *AppError) Unwrap() error {
	return e.Err
}

// Is checks if the error matches
func (e *AppError) Is(target error) bool {
	t, ok := target.(*AppError)
	if !ok {
		return false
	}
	return e.Code == t.Code
}

// The With* methods return a modified copy. The predefined errors below
// (ErrBadRequest, ErrInternal, ...) are shared package-level values used
// by every request concurrently, so they must never be mutated in place.

func (e *AppError) clone() *AppError {
	c := *e
	c.Fields = maps.Clone(e.Fields)
	c.Context = maps.Clone(e.Context)
	return &c
}

// WithDetails returns a copy of e with additional context.
func (e *AppError) WithDetails(details string) *AppError {
	c := e.clone()
	c.Details = details
	return c
}

// WithError returns a copy of e wrapping an underlying error.
func (e *AppError) WithError(err error) *AppError {
	c := e.clone()
	c.Err = err
	return c
}

// WithFields returns a copy of e with field-specific errors.
func (e *AppError) WithFields(fields map[string]string) *AppError {
	c := e.clone()
	c.Fields = fields
	return c
}

// WithContext returns a copy of e with a key-value pair added to its
// logging context.
func (e *AppError) WithContext(key string, value interface{}) *AppError {
	c := e.clone()
	if c.Context == nil {
		c.Context = make(map[string]interface{})
	}
	c.Context[key] = value
	return c
}

// NewAppError creates a new AppError
func NewAppError(code, message string, httpStatus int) *AppError {
	return &AppError{
		Code:       code,
		Message:    message,
		HTTPStatus: httpStatus,
		Context:    make(map[string]interface{}),
	}
}

// --- Pre-defined Errors ---

// Authentication errors
var (
	ErrInvalidCredentials = NewAppError(CodeInvalidCredentials, "Invalid email or password", http.StatusUnauthorized)
	ErrTokenExpired       = NewAppError(CodeTokenExpired, "Authentication token has expired", http.StatusUnauthorized)
	ErrTokenInvalid       = NewAppError(CodeTokenInvalid, "Invalid authentication token", http.StatusUnauthorized)
	ErrUnauthorized       = NewAppError(CodeUnauthorized, "Authentication required", http.StatusUnauthorized)
	ErrForbidden          = NewAppError(CodeForbidden, "You do not have permission to perform this action", http.StatusForbidden)
	ErrUserNotFound       = NewAppError(CodeUserNotFound, "User not found", http.StatusNotFound)
	ErrUserExists         = NewAppError(CodeUserExists, "A user with this email already exists", http.StatusConflict)
	ErrUserAlreadyExists  = ErrUserExists // Alias
	ErrInvalidOTP         = NewAppError(CodeInvalidOTP, "Invalid verification code", http.StatusBadRequest)
	ErrOTPExpired         = NewAppError(CodeOTPExpired, "Verification code has expired", http.StatusBadRequest)
	ErrAccountSuspended   = NewAppError(CodeAccountSuspended, "Your account has been suspended", http.StatusForbidden)
	ErrBadRequest         = NewAppError(CodeInvalidInput, "Bad request", http.StatusBadRequest)
)

// Validation errors
var (
	ErrValidationFailed = NewAppError(CodeValidationFailed, "Validation failed", http.StatusBadRequest)
	ErrInvalidInput     = NewAppError(CodeInvalidInput, "Invalid input provided", http.StatusBadRequest)
	ErrMissingField     = NewAppError(CodeMissingField, "Required field is missing", http.StatusBadRequest)
)

// Resource errors
var (
	ErrNotFound      = NewAppError(CodeNotFound, "Resource not found", http.StatusNotFound)
	ErrAlreadyExists = NewAppError(CodeAlreadyExists, "Resource already exists", http.StatusConflict)
	ErrConflict      = NewAppError(CodeConflict, "Resource conflict", http.StatusConflict)
)

// Business logic errors
var (
	ErrInsufficientCredit  = NewAppError(CodeInsufficientCredit, "Insufficient credit available", http.StatusPaymentRequired)
	ErrMinimumNotMet       = NewAppError(CodeMinimumNotMet, "Minimum order value not met", http.StatusBadRequest)
	ErrOrderNotCancellable = NewAppError(CodeOrderNotCancellable, "Order cannot be cancelled in its current status", http.StatusBadRequest)
	ErrOrderNotDeliverable = NewAppError(CodeOrderNotDeliverable, "Order cannot be delivered in its current status", http.StatusBadRequest)
	ErrProductUnavailable  = NewAppError(CodeProductUnavailable, "Product is not available", http.StatusBadRequest)
	ErrInsufficientStock   = NewAppError(CodeInsufficientStock, "Insufficient stock available", http.StatusBadRequest)
	ErrVendorInactive      = NewAppError(CodeVendorInactive, "Vendor is not active", http.StatusBadRequest)
	ErrRefundNotAllowed    = NewAppError(CodeRefundNotAllowed, "Refund is not allowed for this order", http.StatusBadRequest)
	ErrPaymentFailed       = NewAppError(CodePaymentFailed, "Payment processing failed", http.StatusPaymentRequired)
	ErrCreditNotApproved   = NewAppError(CodeCreditNotApproved, "Credit line not approved", http.StatusPaymentRequired)
)

// Payment errors
var (
	ErrStripeError     = NewAppError(CodeStripeError, "Stripe payment error", http.StatusBadGateway)
	ErrPaymentDeclined = NewAppError(CodePaymentDeclined, "Payment was declined", http.StatusPaymentRequired)
	ErrRefundFailed    = NewAppError(CodeRefundFailed, "Refund processing failed", http.StatusBadGateway)
	ErrWebhookInvalid  = NewAppError(CodeWebhookInvalid, "Invalid webhook signature", http.StatusBadRequest)
)

// System errors
var (
	ErrInternal           = NewAppError(CodeInternalError, "An internal error occurred", http.StatusInternalServerError)
	ErrDatabase           = NewAppError(CodeDatabaseError, "Database operation failed", http.StatusInternalServerError)
	ErrExternalService    = NewAppError(CodeExternalServiceError, "External service unavailable", http.StatusBadGateway)
	ErrRateLimited        = NewAppError(CodeRateLimited, "Too many requests, please try again later", http.StatusTooManyRequests)
	ErrServiceUnavailable = NewAppError(CodeServiceUnavailable, "Service temporarily unavailable", http.StatusServiceUnavailable)
)

// --- Helper Functions ---

// GetAppError extracts AppError from an error
func GetAppError(err error) *AppError {
	var appErr *AppError
	if errors.As(err, &appErr) {
		return appErr
	}
	return nil
}

// Wrap wraps an error with an AppError
func Wrap(err error, appErr *AppError) *AppError {
	// Create a copy to avoid modifying the original global error var
	newErr := &AppError{
		Code:       appErr.Code,
		Message:    appErr.Message,
		HTTPStatus: appErr.HTTPStatus,
		Err:        err,
		Context:    make(map[string]interface{}),
	}

	// Copy context if exists in original
	if len(appErr.Context) > 0 {
		for k, v := range appErr.Context {
			newErr.Context[k] = v
		}
	}

	return newErr
}

// NotFoundf creates a not found error with formatted message
func NotFoundf(resource string, id interface{}) *AppError {
	return NewAppError(CodeNotFound, fmt.Sprintf("%s with ID %v not found", resource, id), http.StatusNotFound)
}

// BadRequestf creates a bad request error with formatted message
func BadRequestf(format string, args ...interface{}) *AppError {
	return NewAppError(CodeInvalidInput, fmt.Sprintf(format, args...), http.StatusBadRequest)
}

// Internalf creates an internal error with formatted message
func Internalf(format string, args ...interface{}) *AppError {
	return NewAppError(CodeInternalError, fmt.Sprintf(format, args...), http.StatusInternalServerError)
}
