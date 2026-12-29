package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/go-chi/chi/v5"
)

// deliveryCompleter marks orders delivered (implemented by OrderService).
type deliveryCompleter interface {
	CompleteDelivery(ctx context.Context, in core.DeliveryCompletion) error
}

// DriverHandler handles driver-specific HTTP requests
type DriverHandler struct {
	driverService *core.DriverService
	deliveries    deliveryCompleter
}

// NewDriverHandler creates a new DriverHandler
func NewDriverHandler(driverService *core.DriverService, deliveries deliveryCompleter) *DriverHandler {
	return &DriverHandler{driverService: driverService, deliveries: deliveries}
}

// GetDashboard returns a summary for the driver dashboard.
func (h *DriverHandler) GetDashboard(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)

	performance, err := h.driverService.GetDashboard(driverID)
	if err != nil {
		logger.FromContext(r.Context()).Error("driver dashboard failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to get dashboard statistics")
		return
	}

	respondJSON(w, http.StatusOK, performance)
}

// GetDriverAnalytics returns comprehensive driver analytics
func (h *DriverHandler) GetDriverAnalytics(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)

	analytics, err := h.driverService.GetDriverAnalytics(driverID)
	if err != nil {
		// ENHANCED LOGGING: Log detailed error information for debugging
		logger.FromContext(r.Context()).Error("driver analytics failed", "driver_id", driverID, "error", err)
		RespondAppError(w, apperrors.Internalf("Failed to get analytics: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, analytics)
}

// GetDeliveryStats returns delivery statistics
func (h *DriverHandler) GetDeliveryStats(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)
	days := 30 // Default to 30 days

	stats, err := h.driverService.GetDeliveryStats(driverID, days)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get stats: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, stats)
}

// GetNotificationPreferences returns notification preferences
func (h *DriverHandler) GetNotificationPreferences(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)

	prefs, err := h.driverService.GetNotificationPreferences(driverID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get preferences: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, prefs)
}

// UpdateNotificationPreferences updates notification preferences
func (h *DriverHandler) UpdateNotificationPreferences(w http.ResponseWriter, r *http.Request) {
	var prefs core.DriverNotificationPreferences
	if err := json.NewDecoder(r.Body).Decode(&prefs); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	prefs.DriverID = GetUserID(r)

	err := h.driverService.UpdateNotificationPreferences(prefs)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to update preferences: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Preferences updated"})
}

// GetDeliveries returns a list of assigned deliveries
func (h *DriverHandler) GetDeliveries(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)
	status := r.URL.Query().Get("status")
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit == 0 {
		limit = 20
	}

	deliveries, err := h.driverService.GetDeliveries(driverID, status, limit)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get deliveries")
		return
	}

	if deliveries == nil {
		deliveries = []core.Order{}
	}

	respondJSON(w, http.StatusOK, deliveries)
}

// GetDelivery returns details for a specific delivery
func (h *DriverHandler) GetDelivery(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)
	deliveryID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid delivery ID")
		return
	}

	delivery, err := h.driverService.GetDelivery(driverID, deliveryID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, delivery)
}

// StartDelivery handles setting an order status to 'out_for_delivery'
func (h *DriverHandler) StartDelivery(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}

	err = h.driverService.StartDelivery(driverID, orderID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Delivery started, status updated to out_for_delivery"})
}

// CompleteDelivery handles the completion of an order by a driver
func (h *DriverHandler) CompleteDelivery(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}

	var req struct {
		OTP              string `json:"otp"`
		DeliveryProofURL string `json:"delivery_proof_url"`
		SignatureURL     string `json:"signature_url"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	err = h.deliveries.CompleteDelivery(r.Context(), core.DeliveryCompletion{
		OrderID: orderID, OTP: req.OTP, ActorID: driverID,
		ProofURL: req.DeliveryProofURL, SignatureURL: req.SignatureURL,
	})
	if err != nil {
		respondDeliveryError(w, r, err)
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Delivery completed successfully"})
}

// FailDelivery handles marking an order as failed by a driver
func (h *DriverHandler) FailDelivery(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}

	var req struct {
		Reason string `json:"reason"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if req.Reason == "" {
		respondError(w, http.StatusBadRequest, "Reason is required to fail a delivery")
		return
	}

	err = h.driverService.FailDelivery(r.Context(), driverID, orderID, req.Reason)
	if err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Delivery marked as failed"})
}

// UpdateLocation handles updates to a driver's location
func (h *DriverHandler) UpdateLocation(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)

	var req struct {
		Latitude  *float64 `json:"latitude"`
		Longitude *float64 `json:"longitude"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if req.Latitude == nil || req.Longitude == nil {
		respondError(w, http.StatusBadRequest, "Latitude and longitude are required")
		return
	}

	err := h.driverService.UpdateLocation(driverID, *req.Latitude, *req.Longitude)
	if err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Location updated"})
}

// AdminGetDriverLocations returns the latest location for all drivers (admin only)
func (h *DriverHandler) AdminGetDriverLocations(w http.ResponseWriter, r *http.Request) {
	locations, err := h.driverService.AdminGetDriverLocations(r.Context())
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get driver locations")
		return
	}

	if locations == nil {
		locations = []core.DriverLocation{}
	}

	respondJSON(w, http.StatusOK, locations)
}

// respondDeliveryError maps delivery-completion failures to HTTP statuses.
func respondDeliveryError(w http.ResponseWriter, r *http.Request, err error) {
	switch {
	case errors.Is(err, core.ErrOrderNotFound):
		respondError(w, http.StatusNotFound, "Order not found")
	case errors.Is(err, core.ErrUnauthorized):
		respondError(w, http.StatusForbidden, "Order is not assigned to you")
	case errors.Is(err, core.ErrOrderNotDeliverable), errors.Is(err, core.ErrOrderNotPaid):
		respondError(w, http.StatusConflict, err.Error())
	case errors.Is(err, core.ErrInvalidOTP):
		respondError(w, http.StatusBadRequest, err.Error())
	default:
		logger.FromContext(r.Context()).Error("complete delivery failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to complete delivery")
	}
}
