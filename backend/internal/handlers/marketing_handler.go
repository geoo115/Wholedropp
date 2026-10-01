package handlers

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"regexp"
	"strings"

	"github.com/buyinggroup/platform/internal/core"
)

// MarketingHandler handles marketing-related HTTP requests
type MarketingHandler struct {
	service *core.MarketingService
}

// NewMarketingHandler creates a new MarketingHandler
func NewMarketingHandler(db *sql.DB) *MarketingHandler {
	return &MarketingHandler{
		service: core.NewMarketingService(db),
	}
}

// Subscribe handles email subscription (exit intent popup)
// POST /api/marketing/subscribe
func (h *MarketingHandler) Subscribe(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Email  string `json:"email"`
		Source string `json:"source"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	// Validate email
	email := strings.TrimSpace(strings.ToLower(input.Email))
	if !isValidEmail(email) {
		respondError(w, http.StatusBadRequest, "Invalid email address")
		return
	}

	source := input.Source
	if source == "" {
		source = "exit_intent"
	}

	subscriber, err := h.service.Subscribe(email, source)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to subscribe")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"success":       true,
		"message":       "Thank you for subscribing! Check your email for your discount code.",
		"discount_code": subscriber.DiscountCode,
		"discount":      10,
	})
}

// Unsubscribe handles email unsubscription
// POST /api/marketing/unsubscribe
func (h *MarketingHandler) Unsubscribe(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Email string `json:"email"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	email := strings.TrimSpace(strings.ToLower(input.Email))
	if email == "" {
		respondError(w, http.StatusBadRequest, "Email is required")
		return
	}

	if err := h.service.Unsubscribe(email); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to unsubscribe")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"success": true,
		"message": "You have been unsubscribed.",
	})
}

// ValidateDiscount checks if a discount code is valid
// POST /api/marketing/validate-discount
func (h *MarketingHandler) ValidateDiscount(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Code string `json:"code"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	code := strings.TrimSpace(strings.ToUpper(input.Code))
	if code == "" {
		respondError(w, http.StatusBadRequest, "Discount code is required")
		return
	}

	valid, discount, err := h.service.ValidateDiscountCode(code)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to validate code")
		return
	}

	if !valid {
		respondJSON(w, http.StatusOK, map[string]interface{}{
			"valid":   false,
			"message": "Invalid or expired discount code",
		})
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"valid":    true,
		"discount": discount,
		"message":  "Discount code applied!",
	})
}

// isValidEmail validates email format
func isValidEmail(email string) bool {
	emailRegex := regexp.MustCompile(`^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$`)
	return emailRegex.MatchString(email)
}
