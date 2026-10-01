package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/go-chi/chi/v5"
)

type ShoppingListHandler struct {
	listService *core.ShoppingListService
}

func NewShoppingListHandler(listService *core.ShoppingListService) *ShoppingListHandler {
	return &ShoppingListHandler{listService: listService}
}

func (h *ShoppingListHandler) CreateList(w http.ResponseWriter, r *http.Request) {
	var req core.CreateListRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}
	req.UserID = userID

	list, err := h.listService.CreateList(req)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to create list: %v", err))
		return
	}

	respondJSON(w, http.StatusCreated, list)
}

func (h *ShoppingListHandler) GetUserLists(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	lists, err := h.listService.GetUserLists(userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get lists: %v", err))
		return
	}

	if lists == nil {
		lists = []core.ShoppingList{}
	}

	respondJSON(w, http.StatusOK, lists)
}

func (h *ShoppingListHandler) GetListDetail(w http.ResponseWriter, r *http.Request) {
	listID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid list ID"))
		return
	}

	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	list, err := h.listService.GetListDetail(listID, userID)
	if err != nil {
		RespondAppError(w, apperrors.ErrNotFound.WithDetails(err.Error()))
		return
	}

	respondJSON(w, http.StatusOK, list)
}

func (h *ShoppingListHandler) AddItem(w http.ResponseWriter, r *http.Request) {
	listID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid list ID"))
		return
	}

	var req struct {
		ProductID int `json:"product_id"`
		Quantity  int `json:"quantity"`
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

	err = h.listService.AddItemForUser(listID, userID, req.ProductID, req.Quantity)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to add item: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Item added"})
}

func (h *ShoppingListHandler) RemoveItem(w http.ResponseWriter, r *http.Request) {
	itemID, err := strconv.Atoi(chi.URLParam(r, "itemId"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid item ID"))
		return
	}

	listID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid list ID"))
		return
	}

	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	err = h.listService.RemoveItemForUser(listID, itemID, userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to remove item: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Item removed"})
}

func (h *ShoppingListHandler) DeleteList(w http.ResponseWriter, r *http.Request) {
	listID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid list ID"))
		return
	}

	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	err = h.listService.DeleteList(listID, userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to delete list: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "List deleted"})
}
