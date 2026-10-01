package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
)

type ReorderHandler struct {
	reorderService *core.ReorderService
	cartService    *core.CartService
}

func NewReorderHandler(reorderService *core.ReorderService, cartService *core.CartService) *ReorderHandler {
	return &ReorderHandler{
		reorderService: reorderService,
		cartService:    cartService,
	}
}

// GET /api/reorder/suggestions - Get reorder suggestions for user
func (h *ReorderHandler) GetSuggestions(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	// Default to weekly prep list (7 days)
	daysLookahead := 7
	if daysStr := r.URL.Query().Get("days_lookahead"); daysStr != "" {
		if d, err := strconv.Atoi(daysStr); err == nil && d > 0 {
			daysLookahead = d
		}
	}

	suggestions, err := h.reorderService.GetReorderSuggestions(r.Context(), userID, daysLookahead)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Track view interaction
	for _, s := range suggestions {
		h.reorderService.TrackInteraction(r.Context(), userID, s.Product.ID, "view", s.DaysUntilDue)
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"suggestions": suggestions,
		"count":       len(suggestions),
	})
}

// POST /api/reorder/quick-add - Quick add suggested item to cart
func (h *ReorderHandler) QuickAddToCart(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	var req struct {
		ProductID    int `json:"product_id"`
		Quantity     int `json:"quantity"`
		DaysUntilDue int `json:"days_until_due"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	if req.Quantity <= 0 {
		req.Quantity = 1
	}

	// Add to cart
	// TODO: Support variant_id in reorder suggestions if we track it
	_, err := h.cartService.AddItem(r.Context(), userID, req.ProductID, nil, req.Quantity)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Track interaction
	h.reorderService.TrackInteraction(r.Context(), userID, req.ProductID, "add_to_cart", req.DaysUntilDue)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"message": "Added to cart successfully",
	})
}

// POST /api/reorder/skip - Skip a reorder suggestion
func (h *ReorderHandler) SkipSuggestion(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	var req struct {
		ProductID    int `json:"product_id"`
		DaysUntilDue int `json:"days_until_due"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	// Track skip interaction
	h.reorderService.TrackInteraction(r.Context(), userID, req.ProductID, "skip", req.DaysUntilDue)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"message": "Suggestion skipped",
	})
}

// POST /api/reorder/update-patterns - Update purchase patterns (called after order delivery)
func (h *ReorderHandler) UpdatePatterns(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	var req struct {
		ProductIDs []int `json:"product_ids"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	// Update patterns for each product
	for _, productID := range req.ProductIDs {
		if err := h.reorderService.UpdatePurchasePattern(r.Context(), userID, productID); err != nil {
			// Log error but continue
			continue
		}
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"message": "Patterns updated successfully",
	})
}
