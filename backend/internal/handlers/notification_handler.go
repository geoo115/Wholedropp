package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/go-chi/chi/v5"
)

type NotificationHandler struct {
	service *core.NotificationService
}

func NewNotificationHandler(service *core.NotificationService) *NotificationHandler {
	return &NotificationHandler{service: service}
}

func (h *NotificationHandler) ListNotifications(w http.ResponseWriter, r *http.Request) {
	// Use GetUserID helper from common.go
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	limit, _ := GetPaginationParams(r)
	notifications, err := h.service.GetNotifications(userID, limit)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to fetch notifications: %v", err))
		return
	}
	if notifications == nil {
		notifications = []core.Notification{}
	}
	// Use respondJSON from common.go (it is in the same package so we can access unexported)
	respondJSON(w, http.StatusOK, map[string]interface{}{"data": notifications})
}

func (h *NotificationHandler) MarkRead(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid notification ID"))
		return
	}

	if err := h.service.MarkAsRead(id, userID); err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to mark notification as read: %v", err))
		return
	}
	respondJSON(w, http.StatusOK, map[string]string{"status": "success"})
}

func (h *NotificationHandler) MarkAllRead(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	if err := h.service.MarkAllAsRead(userID); err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to mark all notifications as read: %v", err))
		return
	}
	respondJSON(w, http.StatusOK, map[string]string{"status": "success"})
}

func (h *NotificationHandler) GetPreferences(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	prefs, err := h.service.GetPreferences(userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to fetch preferences: %v", err))
		return
	}
	respondJSON(w, http.StatusOK, map[string]interface{}{"data": prefs})
}

func (h *NotificationHandler) UpdatePreferences(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var prefs core.NotificationPreferences
	if err := json.NewDecoder(r.Body).Decode(&prefs); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}
	prefs.UserID = userID

	if err := h.service.UpdatePreferences(&prefs); err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to update preferences: %v", err))
		return
	}
	respondJSON(w, http.StatusOK, map[string]interface{}{"data": prefs})
}

func (h *NotificationHandler) SubscribePush(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var sub core.PushSubscription
	if err := json.NewDecoder(r.Body).Decode(&sub); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	// Ensure user_id matches authenticated user
	sub.UserID = userID
	sub.UserAgent = r.UserAgent()

	if err := h.service.SavePushSubscription(&sub); err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to save subscription: %v", err))
		return
	}
	respondJSON(w, http.StatusOK, map[string]string{"status": "success"})
}

func (h *NotificationHandler) UnsubscribePush(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var req struct {
		Endpoint string `json:"endpoint"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	if err := h.service.RemovePushSubscription(req.Endpoint); err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to remove subscription: %v", err))
		return
	}
	respondJSON(w, http.StatusOK, map[string]string{"status": "success"})
}
