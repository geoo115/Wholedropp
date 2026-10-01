package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/go-chi/chi/v5"
)

type UserHandler struct {
	addressService *core.AddressService
}

func NewUserHandler(addressService *core.AddressService) *UserHandler {
	return &UserHandler{addressService: addressService}
}

// GetAddresses returns all addresses for the authenticated user
func (h *UserHandler) GetAddresses(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	addresses, err := h.addressService.GetUserAddresses(r.Context(), userID)
	if err != nil {
		RespondAppError(w, apperrors.ErrInternal.WithDetails(err.Error()))
		return
	}

	// Ensure we return empty array instead of null
	if addresses == nil {
		addresses = []core.UserAddress{}
	}

	respondJSON(w, http.StatusOK, addresses)
}

// AddAddress adds a new address for the authenticated user
func (h *UserHandler) AddAddress(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var req core.UserAddress
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}
	req.UserID = userID

	// Basic validation
	if req.Line1 == "" || req.City == "" || req.Postcode == "" {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Missing required fields"))
		return
	}

	address, err := h.addressService.AddAddress(r.Context(), &req)
	if err != nil {
		RespondAppError(w, apperrors.ErrInternal.WithDetails(err.Error()))
		return
	}

	respondJSON(w, http.StatusOK, address)
}

// DeleteAddress deletes an address
func (h *UserHandler) DeleteAddress(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	addressIDStr := chi.URLParam(r, "id")
	addressID, err := strconv.Atoi(addressIDStr)
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid address ID"))
		return
	}

	err = h.addressService.DeleteAddress(r.Context(), userID, addressID)
	if err != nil {
		RespondAppError(w, apperrors.ErrInternal.WithDetails(err.Error()))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Address deleted"})
}

// SetDefaultAddress sets an address as default
func (h *UserHandler) SetDefaultAddress(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	addressIDStr := chi.URLParam(r, "id")
	addressID, err := strconv.Atoi(addressIDStr)
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid address ID"))
		return
	}

	err = h.addressService.SetDefaultAddress(r.Context(), userID, addressID)
	if err != nil {
		RespondAppError(w, apperrors.ErrInternal.WithDetails(err.Error()))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Default address updated"})
}
