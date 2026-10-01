package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/go-chi/chi/v5"
)

type CartHandler struct {
	cartService *core.CartService
}

func NewCartHandler(cartService *core.CartService) *CartHandler {
	return &CartHandler{cartService: cartService}
}

// GetCart returns the user's cart grouped by vendor
func (h *CartHandler) GetCart(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	cart, err := h.cartService.GetOrCreateCart(r.Context(), userID)
	if err != nil {
		logger.FromContext(r.Context()).Error("get cart failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to get cart")
		return
	}

	respondJSON(w, http.StatusOK, cart)
}

// AddItem adds an item to cart
func (h *CartHandler) AddItem(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)

	var req struct {
		ProductID int  `json:"product_id"`
		VariantID *int `json:"variant_id"` // Optional
		Quantity  int  `json:"quantity"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request")
		return
	}

	if req.Quantity <= 0 {
		req.Quantity = 1
	}

	cart, err := h.cartService.AddItem(r.Context(), userID, req.ProductID, req.VariantID, req.Quantity)
	if err != nil {
		respondError(w, http.StatusBadRequest, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, cart)
}

// UpdateItem updates item quantity
func (h *CartHandler) UpdateItem(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	productID, _ := strconv.Atoi(chi.URLParam(r, "productId"))

	var req struct {
		VariantID *int `json:"variant_id"` // Optional
		Quantity  int  `json:"quantity"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request")
		return
	}

	cart, err := h.cartService.UpdateItemQuantity(r.Context(), userID, productID, req.VariantID, req.Quantity)
	if err != nil {
		respondError(w, http.StatusBadRequest, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, cart)
}

// RemoveItem removes an item from cart
func (h *CartHandler) RemoveItem(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	productID, _ := strconv.Atoi(chi.URLParam(r, "productId"))

	// Parse optional variant_id from query
	var variantID *int
	if vidStr := r.URL.Query().Get("variant_id"); vidStr != "" {
		if vid, err := strconv.Atoi(vidStr); err == nil {
			variantID = &vid
		}
	}

	cart, err := h.cartService.RemoveItem(r.Context(), userID, productID, variantID)
	if err != nil {
		respondError(w, http.StatusBadRequest, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, cart)
}

// ClearCart clears all cart items
func (h *CartHandler) ClearCart(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if err := h.cartService.ClearCart(r.Context(), userID); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to clear cart")
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Cart cleared"})
}

// GetCheckoutReady returns vendors with items meeting minimum order value
func (h *CartHandler) GetCheckoutReady(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	vendors, err := h.cartService.GetCheckoutableVendors(r.Context(), userID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get checkout info")
		return
	}

	respondJSON(w, http.StatusOK, vendors)
}
