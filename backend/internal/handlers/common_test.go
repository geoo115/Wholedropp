package handlers

import (
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	apperrors "github.com/buyinggroup/platform/internal/errors"
)

func TestRespondAppError_HidesServerErrorDetails(t *testing.T) {
	rec := httptest.NewRecorder()
	RespondAppError(rec, apperrors.Internalf("Failed to get balance: %v", errors.New(`pq: relation "vendors" does not exist`)).
		WithDetails("SELECT balance FROM vendors"))

	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", rec.Code)
	}
	if body := rec.Body.String(); strings.Contains(body, "vendors") || strings.Contains(body, "SELECT") {
		t.Fatalf("500 response leaks internals: %s", body)
	}
}

func TestRespondAppError_KeepsClientErrorDetails(t *testing.T) {
	rec := httptest.NewRecorder()
	RespondAppError(rec, apperrors.ErrBadRequest.WithDetails("quantity must be positive"))

	var resp Response
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatal(err)
	}
	if rec.Code != http.StatusBadRequest || resp.Error.Details != "quantity must be positive" {
		t.Fatalf("got %d %+v, want 400 with details", rec.Code, resp.Error)
	}
}
