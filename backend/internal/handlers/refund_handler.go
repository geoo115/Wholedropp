package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/api/ws"
	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/validator"
	"github.com/go-chi/chi/v5"
)

// RefundHandler handles refund-related HTTP requests
type RefundHandler struct {
	refundService       *core.RefundService
	notificationService *core.NotificationService
	hub                 *ws.Hub
}

// NewRefundHandler creates a new RefundHandler
func NewRefundHandler(refundService *core.RefundService, notificationService *core.NotificationService, hub *ws.Hub) *RefundHandler {
	return &RefundHandler{refundService: refundService, notificationService: notificationService, hub: hub}
}

// CreateRefund handles POST /refunds
func (h *RefundHandler) CreateRefund(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var req core.RefundRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrInvalidInput.WithDetails("Invalid JSON body"))
		return
	}

	// Validate request
	v := validator.New()
	v.RequiredInt(req.OrderID, "order_id")
	v.NotEmpty(len(req.Items), "items")
	v.OneOf(string(req.Reason), "reason", []string{
		"damaged", "wrong_item", "not_as_described", "quality", "not_received", "other",
	})

	if req.Reason == "other" {
		v.Required(req.Description, "description")
	}

	for i, item := range req.Items {
		v.RequiredInt(item.ProductID, "items["+strconv.Itoa(i)+"].product_id")
		v.Min(item.Quantity, "items["+strconv.Itoa(i)+"].quantity", 1)
	}

	if !v.Valid() {
		RespondValidationError(w, v.Errors())
		return
	}

	refund, err := h.refundService.CreateRefund(r.Context(), userID, req)
	if err != nil {
		RespondAppError(w, err)
		return
	}

	// Broadcast to admins
	if h.hub != nil {
		h.hub.BroadcastToAdmins(map[string]interface{}{
			"type":  "admin_event",
			"event": "refund_requested",
			"data": map[string]interface{}{
				"refund_id":     refund.ID,
				"refund_number": refund.RefundNumber,
				"order_id":      refund.OrderID,
				"amount":        refund.Amount,
				"reason":        refund.Reason,
			},
		})
	}

	// Admin Notification
	h.notificationService.NotifyAdmins(
		"refund_request",
		"⚠️ New Refund Request",
		fmt.Sprintf("Dispute %s created for Order #%d.", refund.RefundNumber, refund.OrderID),
		fmt.Sprintf("/admin/disputes/%d", refund.ID),
	)

	respondJSON(w, http.StatusCreated, refund)
}

// ListRefunds handles GET /refunds
func (h *RefundHandler) ListRefunds(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	status := r.URL.Query().Get("status")
	limit := 50
	if limitStr := r.URL.Query().Get("limit"); limitStr != "" {
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 && l <= 100 {
			limit = l
		}
	}

	refunds, err := h.refundService.ListUserRefunds(r.Context(), userID, status, limit)
	if err != nil {
		RespondAppError(w, err)
		return
	}

	respondJSON(w, http.StatusOK, refunds)
}

// GetRefund handles GET /refunds/{id}
func (h *RefundHandler) GetRefund(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	refundID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrInvalidInput.WithDetails("Invalid refund ID"))
		return
	}

	refund, err := h.refundService.GetRefund(r.Context(), userID, refundID)
	if err != nil {
		RespondAppError(w, err)
		return
	}

	respondJSON(w, http.StatusOK, refund)
}

// --- Vendor Endpoints ---

// ListVendorRefunds handles GET /seller/refunds
func (h *RefundHandler) ListVendorRefunds(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		RespondAppError(w, apperrors.ErrForbidden)
		return
	}

	status := r.URL.Query().Get("status")
	limit := 50
	if limitStr := r.URL.Query().Get("limit"); limitStr != "" {
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 && l <= 100 {
			limit = l
		}
	}

	refunds, err := h.refundService.ListVendorRefunds(r.Context(), vendorID, status, limit)
	if err != nil {
		RespondAppError(w, err)
		return
	}

	respondJSON(w, http.StatusOK, refunds)
}

// ApproveRefund handles POST /seller/refunds/{id}/approve
func (h *RefundHandler) ApproveRefund(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		RespondAppError(w, apperrors.ErrForbidden)
		return
	}

	refundID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrInvalidInput.WithDetails("Invalid refund ID"))
		return
	}

	var req struct {
		Notes string `json:"notes"`
	}
	json.NewDecoder(r.Body).Decode(&req)

	refund, err := h.refundService.ApproveRefund(r.Context(), vendorID, refundID, req.Notes)
	if err != nil {
		RespondAppError(w, err)
		return
	}

	respondJSON(w, http.StatusOK, refund)
}

// RejectRefund handles POST /seller/refunds/{id}/reject
func (h *RefundHandler) RejectRefund(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		RespondAppError(w, apperrors.ErrForbidden)
		return
	}

	refundID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrInvalidInput.WithDetails("Invalid refund ID"))
		return
	}

	var req struct {
		Reason string `json:"reason"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrInvalidInput)
		return
	}

	v := validator.New()
	v.Required(req.Reason, "reason")
	if !v.Valid() {
		RespondValidationError(w, v.Errors())
		return
	}

	refund, err := h.refundService.RejectRefund(r.Context(), vendorID, refundID, req.Reason)
	if err != nil {
		RespondAppError(w, err)
		return
	}

	respondJSON(w, http.StatusOK, refund)
}

// --- Admin Endpoints ---

// AdminListRefunds handles GET /admin/disputes
func (h *RefundHandler) AdminListRefunds(w http.ResponseWriter, r *http.Request) {
	status := r.URL.Query().Get("status")
	limit := 50
	if limitStr := r.URL.Query().Get("limit"); limitStr != "" {
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 && l <= 100 {
			limit = l
		}
	}

	refunds, err := h.refundService.ListAllRefunds(r.Context(), status, limit)
	if err != nil {
		RespondAppError(w, err)
		return
	}

	respondJSON(w, http.StatusOK, refunds)
}

// AdminGetRefund handles GET /admin/disputes/{id}
func (h *RefundHandler) AdminGetRefund(w http.ResponseWriter, r *http.Request) {
	refundID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrInvalidInput.WithDetails("Invalid refund ID"))
		return
	}

	refund, err := h.refundService.AdminGetRefund(r.Context(), refundID)
	if err != nil {
		RespondAppError(w, err)
		return
	}

	respondJSON(w, http.StatusOK, refund)
}

// AdminResolveRefund handles POST /admin/disputes/{id}/resolve
func (h *RefundHandler) AdminResolveRefund(w http.ResponseWriter, r *http.Request) {
	refundID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrInvalidInput.WithDetails("Invalid refund ID"))
		return
	}

	var req struct {
		Status string `json:"status"`
		Notes  string `json:"notes"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrInvalidInput)
		return
	}

	adminID := GetUserID(r)

	refund, err := h.refundService.AdminResolveRefund(r.Context(), refundID, core.RefundStatus(req.Status), req.Notes, adminID)
	if err != nil {
		RespondAppError(w, err)
		return
	}

	respondJSON(w, http.StatusOK, refund)
}

// AdminProcessRefund completes an approved refund that is still pending fund
// movement (e.g. card refund approved while Stripe was unwired). Idempotent.
func (h *RefundHandler) AdminProcessRefund(w http.ResponseWriter, r *http.Request) {
	refundID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrInvalidInput.WithDetails("Invalid refund ID"))
		return
	}

	var req struct {
		StripeRefundID string `json:"stripe_refund_id"`
	}
	_ = json.NewDecoder(r.Body).Decode(&req)

	if err := h.refundService.ProcessRefund(r.Context(), refundID, req.StripeRefundID); err != nil {
		RespondAppError(w, err)
		return
	}

	refund, err := h.refundService.AdminGetRefund(r.Context(), refundID)
	if err != nil {
		RespondAppError(w, err)
		return
	}

	respondJSON(w, http.StatusOK, refund)
}
