package handlers

import (
	"database/sql"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/go-chi/chi/v5"
)

// AlertHandler handles price alert HTTP requests
type AlertHandler struct {
	service *core.AlertService
}

// NewAlertHandler creates a new AlertHandler
func NewAlertHandler(db *sql.DB) *AlertHandler {
	return &AlertHandler{
		service: core.NewAlertService(db),
	}
}

// ToggleAlert subscribes or unsubscribes user from price alerts
// POST /api/products/{id}/price-alert
func (h *AlertHandler) ToggleAlert(w http.ResponseWriter, r *http.Request) {
	productID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid product ID")
		return
	}

	userID := GetUserID(r)
	if userID == 0 {
		respondError(w, http.StatusUnauthorized, "Login required")
		return
	}

	isSubscribed, err := h.service.TogglePriceAlert(userID, productID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update price alert")
		return
	}

	message := "Price alert disabled"
	if isSubscribed {
		message = "Price alert enabled! We'll notify you when the price drops."
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"subscribed": isSubscribed,
		"message":    message,
	})
}

// ListUserAlerts returns all price alerts for authenticated user
// GET /api/me/price-alerts
func (h *AlertHandler) ListUserAlerts(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		respondError(w, http.StatusUnauthorized, "Login required")
		return
	}

	alerts, err := h.service.GetUserAlerts(userID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch alerts")
		return
	}

	respondJSON(w, http.StatusOK, alerts)
}

// CheckAlertStatus checks if user is subscribed to a product's price alerts
// GET /api/products/{id}/price-alert
func (h *AlertHandler) CheckAlertStatus(w http.ResponseWriter, r *http.Request) {
	productID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid product ID")
		return
	}

	userID := GetUserID(r)
	if userID == 0 {
		respondJSON(w, http.StatusOK, map[string]bool{"subscribed": false})
		return
	}

	isSubscribed := h.service.IsSubscribed(userID, productID)
	respondJSON(w, http.StatusOK, map[string]bool{"subscribed": isSubscribed})
}
