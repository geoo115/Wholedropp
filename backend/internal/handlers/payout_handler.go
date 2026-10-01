package handlers

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/go-chi/chi/v5"
)

// adminNotifier tells admins about events that need their attention.
type adminNotifier interface {
	NotifyAdmins(notifType, title, message, link string) error
}

// adminBroadcaster pushes live events to connected admin dashboards.
type adminBroadcaster interface {
	BroadcastToAdmins(event interface{})
}

// PayoutHandler handles payout-related HTTP requests
type PayoutHandler struct {
	payoutService *core.PayoutService
	notifier      adminNotifier
	broadcaster   adminBroadcaster
}

// NewPayoutHandler creates a new PayoutHandler
func NewPayoutHandler(payoutService *core.PayoutService, notifier adminNotifier, broadcaster adminBroadcaster) *PayoutHandler {
	return &PayoutHandler{payoutService: payoutService, notifier: notifier, broadcaster: broadcaster}
}

// GetVendorBalance returns vendor's current balance
func (h *PayoutHandler) GetVendorBalance(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	balance, err := h.payoutService.GetVendorBalance(vendorID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get balance: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, balance)
}

// RequestPayout creates a new payout request
func (h *PayoutHandler) RequestPayout(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var req struct {
		Amount        float64 `json:"amount"`
		PaymentMethod string  `json:"payment_method"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	payoutID, err := h.payoutService.RequestPayout(r.Context(), vendorID, req.Amount, req.PaymentMethod)
	switch {
	case errors.Is(err, core.ErrPayoutBelowMinimum), errors.Is(err, core.ErrInsufficientBalance):
		respondError(w, http.StatusBadRequest, err.Error())
		return
	case err != nil:
		logger.FromContext(r.Context()).Error("payout request failed", "vendor_id", vendorID, "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to request payout")
		return
	}

	if h.broadcaster != nil {
		h.broadcaster.BroadcastToAdmins(map[string]interface{}{
			"type":  "admin_event",
			"event": "payout_requested",
			"data": map[string]interface{}{
				"payout_id": payoutID,
				"vendor_id": vendorID,
				"amount":    req.Amount,
				"timestamp": time.Now(),
			},
		})
	}
	if h.notifier != nil {
		_ = h.notifier.NotifyAdmins(
			"payout_request",
			"💰 New Payout Requested",
			fmt.Sprintf("Vendor ID #%d has requested a payout of £%.2f.", vendorID, req.Amount),
			"/admin/finance",
		)
	}

	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"message":   "Payout requested successfully",
		"payout_id": payoutID,
	})
}

// GetPayoutHistory returns payout history
func (h *PayoutHandler) GetPayoutHistory(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit == 0 {
		limit = 20
	}

	payouts, err := h.payoutService.GetPayoutHistory(vendorID, limit)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get payout history: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, payouts)
}

// GetInventoryAlerts returns low stock alerts
func (h *PayoutHandler) GetInventoryAlerts(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	alerts, err := h.payoutService.GetInventoryAlerts(vendorID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get inventory alerts: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, alerts)
}

// UpdateStockThreshold updates stock threshold for a product
func (h *PayoutHandler) UpdateStockThreshold(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	productID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid product ID"))
		return
	}

	var req struct {
		Threshold int `json:"threshold"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	err = h.payoutService.UpdateStockThreshold(vendorID, productID, req.Threshold)
	if errors.Is(err, core.ErrProductNotFound) {
		RespondAppError(w, apperrors.NotFoundf("Product", productID))
		return
	}
	if err != nil {
		logger.FromContext(r.Context()).Error("update stock threshold failed", "product_id", productID, "error", err)
		RespondAppError(w, apperrors.ErrInternal)
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Threshold updated"})
}

// CreateCoupon creates a new coupon
func (h *PayoutHandler) CreateCoupon(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var coupon core.Coupon
	if err := json.NewDecoder(r.Body).Decode(&coupon); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	coupon.VendorID = vendorID

	couponID, err := h.payoutService.CreateCoupon(coupon)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to create coupon: %v", err))
		return
	}

	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"message":   "Coupon created successfully",
		"coupon_id": couponID,
	})
}

// GetVendorCoupons returns vendor's coupons
func (h *PayoutHandler) GetVendorCoupons(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	coupons, err := h.payoutService.GetVendorCoupons(vendorID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get coupons: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, coupons)
}

// ToggleFeaturedProduct toggles featured status
func (h *PayoutHandler) ToggleFeaturedProduct(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	productID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid product ID"))
		return
	}

	var req struct {
		Featured bool `json:"featured"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	err = h.payoutService.ToggleFeaturedProduct(vendorID, productID, req.Featured)
	if errors.Is(err, core.ErrProductNotFound) {
		RespondAppError(w, apperrors.NotFoundf("Product", productID))
		return
	}
	if err != nil {
		logger.FromContext(r.Context()).Error("toggle featured failed", "product_id", productID, "error", err)
		RespondAppError(w, apperrors.ErrInternal)
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Featured status updated"})
}
