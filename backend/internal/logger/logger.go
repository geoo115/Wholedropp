package logger

import (
	"context"
	"io"
	"log/slog"
	"os"
	"runtime"
	"time"

	apperrors "github.com/buyinggroup/platform/internal/errors"
)

// ContextKey for request context values
type ContextKey string

const (
	RequestIDKey ContextKey = "request_id"
	UserIDKey    ContextKey = "user_id"
	VendorIDKey  ContextKey = "vendor_id"
)

// Logger wraps slog.Logger with additional context-aware methods
type Logger struct {
	*slog.Logger
}

// Config for logger initialization
type LoggerConfig struct {
	Level       string // "debug", "info", "warn", "error"
	Format      string // "json", "text"
	Output      io.Writer
	AddSource   bool
	ServiceName string
	Environment string
}

// DefaultConfig returns sensible defaults
func DefaultConfig() LoggerConfig {
	return LoggerConfig{
		Level:       "info",
		Format:      "json",
		Output:      os.Stdout,
		AddSource:   false,
		ServiceName: "wholedropp-api",
		Environment: "development",
	}
}

// New creates a new structured logger
func New(cfg LoggerConfig) *Logger {
	var level slog.Level
	switch cfg.Level {
	case "debug":
		level = slog.LevelDebug
	case "warn":
		level = slog.LevelWarn
	case "error":
		level = slog.LevelError
	default:
		level = slog.LevelInfo
	}

	opts := &slog.HandlerOptions{
		Level:     level,
		AddSource: cfg.AddSource,
		ReplaceAttr: func(groups []string, a slog.Attr) slog.Attr {
			// Customize timestamp format
			if a.Key == slog.TimeKey {
				return slog.Attr{
					Key:   "timestamp",
					Value: slog.StringValue(a.Value.Time().Format(time.RFC3339Nano)),
				}
			}
			return a
		},
	}

	var handler slog.Handler
	if cfg.Format == "text" {
		handler = slog.NewTextHandler(cfg.Output, opts)
	} else {
		handler = slog.NewJSONHandler(cfg.Output, opts)
	}

	// Add default attributes
	handler = handler.WithAttrs([]slog.Attr{
		slog.String("service", cfg.ServiceName),
		slog.String("environment", cfg.Environment),
	})

	return &Logger{slog.New(handler)}
}

// WithContext returns a logger with context values extracted
func (l *Logger) WithContext(ctx context.Context) *Logger {
	attrs := []any{}

	if requestID, ok := ctx.Value(RequestIDKey).(string); ok && requestID != "" {
		attrs = append(attrs, slog.String("request_id", requestID))
	}

	if userID, ok := ctx.Value(UserIDKey).(int); ok && userID != 0 {
		attrs = append(attrs, slog.Int("user_id", userID))
	}

	if vendorID, ok := ctx.Value(VendorIDKey).(int); ok && vendorID != 0 {
		attrs = append(attrs, slog.Int("vendor_id", vendorID))
	}

	return &Logger{l.Logger.With(attrs...)}
}

// WithField adds a single field
func (l *Logger) WithField(key string, value any) *Logger {
	return &Logger{l.Logger.With(key, value)}
}

// WithFields adds multiple fields
func (l *Logger) WithFields(fields map[string]any) *Logger {
	attrs := make([]any, 0, len(fields)*2)
	for k, v := range fields {
		attrs = append(attrs, k, v)
	}
	return &Logger{l.Logger.With(attrs...)}
}

// WithError adds error context
func (l *Logger) WithError(err error) *Logger {
	if appErr, ok := err.(*apperrors.AppError); ok {
		logger := l.Logger.With("error", appErr.Message)
		logger = logger.With("error_code", appErr.Code)

		if appErr.Details != "" {
			logger = logger.With("error_details", appErr.Details)
		}

		if len(appErr.Context) > 0 {
			attrs := make([]any, 0, len(appErr.Context)*2)
			for k, v := range appErr.Context {
				attrs = append(attrs, k, v)
			}
			logger = logger.With(attrs...)
		}
		return &Logger{logger}
	}

	return &Logger{l.Logger.With("error", err.Error())}
}

// WithCaller adds caller information (file:line)
func (l *Logger) WithCaller() *Logger {
	_, file, line, ok := runtime.Caller(1)
	if !ok {
		return l
	}
	return &Logger{l.Logger.With(
		slog.String("file", file),
		slog.Int("line", line),
	)}
}

// HTTP request logging helpers

// HTTPRequest logs HTTP request details
type HTTPRequest struct {
	Method     string
	Path       string
	RemoteAddr string
	UserAgent  string
	Latency    time.Duration
	Status     int
	Size       int64
}

// LogRequest logs an HTTP request
func (l *Logger) LogRequest(req HTTPRequest) {
	l.Info("http request",
		slog.String("method", req.Method),
		slog.String("path", req.Path),
		slog.String("remote_addr", req.RemoteAddr),
		slog.String("user_agent", req.UserAgent),
		slog.Duration("latency", req.Latency),
		slog.Int("status", req.Status),
		slog.Int64("size", req.Size),
	)
}

// Database operation logging

// DBOperation logs database operations
type DBOperation struct {
	Operation string // "query", "exec", "transaction"
	Table     string
	Duration  time.Duration
	RowCount  int64
	Error     error
}

// LogDBOperation logs a database operation
func (l *Logger) LogDBOperation(op DBOperation) {
	logger := l.With(
		slog.String("db_operation", op.Operation),
		slog.String("table", op.Table),
		slog.Duration("duration", op.Duration),
		slog.Int64("rows", op.RowCount),
	)

	if op.Error != nil {
		logger.Error("database operation failed", slog.String("error", op.Error.Error()))
	} else if op.Duration > 100*time.Millisecond {
		logger.Warn("slow database operation")
	} else {
		logger.Debug("database operation completed")
	}
}

// Business event logging

// LogPayment logs payment events
func (l *Logger) LogPayment(eventType string, orderID int, amount float64, method string, err error) {
	logger := l.With(
		slog.String("event", "payment"),
		slog.String("type", eventType),
		slog.Int("order_id", orderID),
		slog.Float64("amount", amount),
		slog.String("method", method),
	)

	if err != nil {
		logger.Error("payment failed", slog.String("error", err.Error()))
	} else {
		logger.Info("payment event")
	}
}

// LogOrder logs order events
func (l *Logger) LogOrder(eventType string, orderID int, userID int, vendorID int, amount float64) {
	l.Info("order event",
		slog.String("event", "order"),
		slog.String("type", eventType),
		slog.Int("order_id", orderID),
		slog.Int("user_id", userID),
		slog.Int("vendor_id", vendorID),
		slog.Float64("amount", amount),
	)
}

// LogRefund logs refund events
func (l *Logger) LogRefund(eventType string, refundID int, orderID int, amount float64, reason string) {
	l.Info("refund event",
		slog.String("event", "refund"),
		slog.String("type", eventType),
		slog.Int("refund_id", refundID),
		slog.Int("order_id", orderID),
		slog.Float64("amount", amount),
		slog.String("reason", reason),
	)
}

// Security logging

// LogAuth logs authentication events
func (l *Logger) LogAuth(eventType string, userID int, email string, success bool, reason string) {
	level := slog.LevelInfo
	if !success {
		level = slog.LevelWarn
	}

	l.Log(context.Background(), level, "auth event",
		slog.String("event", "auth"),
		slog.String("type", eventType),
		slog.Int("user_id", userID),
		slog.String("email", maskEmail(email)),
		slog.Bool("success", success),
		slog.String("reason", reason),
	)
}

// Helper to mask email for logs
func maskEmail(email string) string {
	if len(email) < 5 {
		return "***"
	}
	atIdx := -1
	for i, c := range email {
		if c == '@' {
			atIdx = i
			break
		}
	}
	if atIdx < 2 {
		return "***"
	}
	return email[:2] + "***" + email[atIdx:]
}

// Global logger instance
var globalLogger *Logger

// SetDefault makes l the logger returned by Get and FromContext.
// Call it once at startup, before serving requests.
func SetDefault(l *Logger) {
	globalLogger = l
}

// FromContext returns the default logger enriched with the request-scoped
// fields (request ID, user ID, vendor ID) found in ctx.
func FromContext(ctx context.Context) *Logger {
	return Get().WithContext(ctx)
}

// Get returns the global logger
func Get() *Logger {
	if globalLogger == nil {
		globalLogger = New(DefaultConfig())
	}
	return globalLogger
}

// Convenience functions using global logger
