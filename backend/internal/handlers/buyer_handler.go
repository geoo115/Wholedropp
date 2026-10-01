package handlers

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/go-chi/chi/v5"
)

// BuyerHandler handles buyer-related HTTP requests
type BuyerHandler struct {
	buyerService *core.WishlistService
}

// NewBuyerHandler creates a new BuyerHandler
func NewBuyerHandler(buyerService *core.WishlistService) *BuyerHandler {
	return &BuyerHandler{buyerService: buyerService}
}

// GetWishlist returns user's wishlist
func (h *BuyerHandler) GetWishlist(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	wishlist, err := h.buyerService.GetWishlist(userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get wishlist: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, wishlist)
}

// AddToWishlist adds a product to wishlist
func (h *BuyerHandler) AddToWishlist(w http.ResponseWriter, r *http.Request) {
	var req struct {
		ProductID int `json:"product_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	err := h.buyerService.AddToWishlist(userID, req.ProductID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to add to wishlist: %v", err))
		return
	}

	respondJSON(w, http.StatusCreated, map[string]string{"message": "Added to wishlist"})
}

// RemoveFromWishlist removes a product from wishlist
func (h *BuyerHandler) RemoveFromWishlist(w http.ResponseWriter, r *http.Request) {
	wishlistID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid wishlist ID"))
		return
	}

	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	err = h.buyerService.RemoveFromWishlist(wishlistID, userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to remove from wishlist: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Removed from wishlist"})
}

// GetDeliveryTracking returns delivery tracking information
func (h *BuyerHandler) GetDeliveryTracking(w http.ResponseWriter, r *http.Request) {
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid order ID"))
		return
	}

	tracking, err := h.buyerService.GetDeliveryTracking(r.Context(), GetUserID(r), orderID)
	if errors.Is(err, core.ErrOrderNotFound) {
		RespondAppError(w, apperrors.NotFoundf("Order", orderID))
		return
	}
	if err != nil {
		logger.FromContext(r.Context()).Error("get tracking failed", "order_id", orderID, "error", err)
		RespondAppError(w, apperrors.ErrInternal)
		return
	}

	respondJSON(w, http.StatusOK, tracking)
}

// GetInvoice returns invoice data
func (h *BuyerHandler) GetInvoice(w http.ResponseWriter, r *http.Request) {
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid order ID"))
		return
	}

	invoice, err := h.buyerService.GetInvoiceData(r.Context(), GetUserID(r), orderID)
	if errors.Is(err, core.ErrOrderNotFound) {
		RespondAppError(w, apperrors.NotFoundf("Order", orderID))
		return
	}
	if err != nil {
		logger.FromContext(r.Context()).Error("get invoice failed", "order_id", orderID, "error", err)
		RespondAppError(w, apperrors.ErrInternal)
		return
	}

	respondJSON(w, http.StatusOK, invoice)
}
