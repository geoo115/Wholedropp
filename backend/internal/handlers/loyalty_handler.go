package handlers

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
)

type LoyaltyHandler struct {
	service *core.LoyaltyService
}

func NewLoyaltyHandler(db *sql.DB) *LoyaltyHandler {
	return &LoyaltyHandler{
		service: core.NewLoyaltyService(db),
	}
}

// GetBalance returns the current point balance for a user
func (h *LoyaltyHandler) GetBalance(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	balance, err := h.service.GetBalance(userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get balance: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, balance)
}

// GetHistory returns point transaction history
func (h *LoyaltyHandler) GetHistory(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	history, err := h.service.GetHistory(userID, limit)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get history: %v", err))
		return
	}

	if history == nil {
		history = []core.LoyaltyTransaction{}
	}

	respondJSON(w, http.StatusOK, history)
}

// GetRewards returns available rewards
func (h *LoyaltyHandler) GetRewards(w http.ResponseWriter, r *http.Request) {
	rewards, err := h.service.GetRewards()
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get rewards: %v", err))
		return
	}

	if rewards == nil {
		rewards = []core.LoyaltyReward{}
	}

	respondJSON(w, http.StatusOK, rewards)
}

// RedeemReward processes a reward redemption
func (h *LoyaltyHandler) RedeemReward(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var req struct {
		RewardID int `json:"reward_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	err := h.service.RedeemReward(r.Context(), userID, req.RewardID)
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails(err.Error()))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Reward redeemed successfully"})
}
