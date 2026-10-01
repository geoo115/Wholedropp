package logger

import (
	"bytes"
	"context"
	"encoding/json"
	"testing"

	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/stretchr/testify/assert"
)

func TestWithError_AppErrorContext(t *testing.T) {
	// Setup logger with buffer
	var buf bytes.Buffer
	cfg := LoggerConfig{
		Level:  "info",
		Format: "json",
		Output: &buf,
	}
	l := New(cfg)

	// Create AppError with context
	err := apperrors.NewAppError("TEST_ERR", "Test error message", 500).
		WithContext("request_id", "req-123").
		WithContext("user_id", 456).
		WithDetails("Some details")

	// Log with error
	l.WithError(err).Info("test log")

	// Parse log output
	var logEntry map[string]interface{}
	if err := json.Unmarshal(buf.Bytes(), &logEntry); err != nil {
		t.Fatalf("Failed to parse log output: %v", err)
	}

	// Verify fields
	assert.Equal(t, "test log", logEntry["msg"])
	assert.Equal(t, "Test error message", logEntry["error"])
	assert.Equal(t, "TEST_ERR", logEntry["error_code"])
	assert.Equal(t, "Some details", logEntry["error_details"])
	assert.Equal(t, "req-123", logEntry["request_id"])
	assert.Equal(t, float64(456), logEntry["user_id"]) // JSON numbers are float64
}

func TestWithContext_RequestID(t *testing.T) {
	// Setup logger with buffer
	var buf bytes.Buffer
	cfg := LoggerConfig{
		Level:  "info",
		Format: "json",
		Output: &buf,
	}
	l := New(cfg)

	// Create context with IDs
	ctx := context.Background()
	ctx = context.WithValue(ctx, RequestIDKey, "req-abc")
	ctx = context.WithValue(ctx, UserIDKey, 789)

	// Log with context
	l.WithContext(ctx).Info("context log")

	// Parse log output
	var logEntry map[string]interface{}
	if err := json.Unmarshal(buf.Bytes(), &logEntry); err != nil {
		t.Fatalf("Failed to parse log output: %v", err)
	}

	// Verify fields
	assert.Equal(t, "req-abc", logEntry["request_id"])
	assert.Equal(t, float64(789), logEntry["user_id"])
}
