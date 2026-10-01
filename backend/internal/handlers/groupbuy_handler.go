package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
)

// GroupBuyHandler handles group buy HTTP requests
type GroupBuyHandler struct {
	groupBuyService *core.GroupBuyService
}

// NewGroupBuyHandler creates a new group buy handler
func NewGroupBuyHandler(gbs *core.GroupBuyService) *GroupBuyHandler {
	return &GroupBuyHandler{groupBuyService: gbs}
}

// ListGroupBuys returns all active group buys (public)
func (h *GroupBuyHandler) ListGroupBuys(w http.ResponseWriter, r *http.Request) {
	limit := 20
	offset := 0

	if l := r.URL.Query().Get("limit"); l != "" {
		if parsed, err := strconv.Atoi(l); err == nil && parsed > 0 && parsed <= 100 {
			limit = parsed
		}
	}
	if o := r.URL.Query().Get("offset"); o != "" {
		if parsed, err := strconv.Atoi(o); err == nil && parsed >= 0 {
			offset = parsed
		}
	}

	groupBuys, err := h.groupBuyService.GetActiveGroupBuys(limit, offset)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    groupBuys,
	})
}

// GetGroupBuy returns a single group buy with details (public)
func (h *GroupBuyHandler) GetGroupBuy(w http.ResponseWriter, r *http.Request) {
	idStr := r.PathValue("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid group buy ID", http.StatusBadRequest)
		return
	}

	groupBuy, err := h.groupBuyService.GetGroupBuyByID(id)
	if err != nil {
		http.Error(w, err.Error(), http.StatusNotFound)
		return
	}

	// Get participants
	participants, _ := h.groupBuyService.GetGroupBuyParticipants(id)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data": map[string]interface{}{
			"group_buy":    groupBuy,
			"participants": participants,
		},
	})
}

// JoinGroupBuy adds the user to a group buy (authenticated)
func (h *GroupBuyHandler) JoinGroupBuy(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "User ID not found", http.StatusUnauthorized)
		return
	}

	idStr := r.PathValue("id")
	groupBuyID, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid group buy ID", http.StatusBadRequest)
		return
	}

	var req struct {
		Quantity int `json:"quantity"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		req.Quantity = 1 // default
	}
	if req.Quantity < 1 {
		req.Quantity = 1
	}

	participant, err := h.groupBuyService.JoinGroupBuy(r.Context(), userID, groupBuyID, req.Quantity)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    participant,
		"message": "Successfully joined group buy!",
	})
}

// LeaveGroupBuy removes the user from a group buy (authenticated)
func (h *GroupBuyHandler) LeaveGroupBuy(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "User ID not found", http.StatusUnauthorized)
		return
	}

	idStr := r.PathValue("id")
	groupBuyID, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid group buy ID", http.StatusBadRequest)
		return
	}

	if err := h.groupBuyService.LeaveGroupBuy(userID, groupBuyID); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"message": "Left group buy",
	})
}

// GetMyGroupBuys returns group buys the user has joined (authenticated)
func (h *GroupBuyHandler) GetMyGroupBuys(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "User ID not found", http.StatusUnauthorized)
		return
	}

	groupBuys, err := h.groupBuyService.GetUserGroupBuys(userID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    groupBuys,
	})
}

// CheckParticipation checks if user is in a group buy (authenticated)
func (h *GroupBuyHandler) CheckParticipation(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "User ID not found", http.StatusUnauthorized)
		return
	}

	idStr := r.PathValue("id")
	groupBuyID, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid group buy ID", http.StatusBadRequest)
		return
	}

	participant, err := h.groupBuyService.CheckUserParticipation(userID, groupBuyID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success":       true,
		"participating": participant != nil,
		"data":          participant,
	})
}

// --- Vendor/Seller Endpoints ---

// CreateGroupBuy creates a new group buy (vendor only)
func (h *GroupBuyHandler) CreateGroupBuy(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		http.Error(w, "Vendor ID not found", http.StatusUnauthorized)
		return
	}

	var req core.CreateGroupBuyRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	groupBuy, err := h.groupBuyService.CreateGroupBuy(vendorID, req)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    groupBuy,
		"message": "Group buy created successfully!",
	})
}

// GetVendorGroupBuys returns all group buys for the vendor (vendor only)
func (h *GroupBuyHandler) GetVendorGroupBuys(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		http.Error(w, "Vendor ID not found", http.StatusUnauthorized)
		return
	}

	groupBuys, err := h.groupBuyService.GetVendorGroupBuys(vendorID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    groupBuys,
	})
}

// CancelGroupBuy cancels a group buy (vendor only)
func (h *GroupBuyHandler) CancelGroupBuy(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		http.Error(w, "Vendor ID not found", http.StatusUnauthorized)
		return
	}

	idStr := r.PathValue("id")
	groupBuyID, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid group buy ID", http.StatusBadRequest)
		return
	}

	if err := h.groupBuyService.CancelGroupBuy(vendorID, groupBuyID); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"message": "Group buy cancelled",
	})
}
