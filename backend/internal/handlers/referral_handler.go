package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
)

type ReferralHandler struct {
	service *core.ReferralService
}

func NewReferralHandler(service *core.ReferralService) *ReferralHandler {
	return &ReferralHandler{service: service}
}

func (h *ReferralHandler) CreateReferral(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var req struct {
		Email string `json:"email"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	if req.Email == "" {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Email is required"))
		return
	}

	referral, err := h.service.CreateReferral(userID, req.Email)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to create referral: %v", err))
		return
	}

	respondJSON(w, http.StatusCreated, map[string]interface{}{"data": referral})
}

func (h *ReferralHandler) ListReferrals(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	referrals, err := h.service.GetReferrals(userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to fetch referrals: %v", err))
		return
	}
	if referrals == nil {
		referrals = []core.Referral{}
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{"data": referrals})
}

func (h *ReferralHandler) GetStats(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	stats, err := h.service.GetStats(userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to fetch referral stats: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{"data": stats})
}
