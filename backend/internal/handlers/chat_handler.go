package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/api/ws"
	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/logger"
)

type ChatHandler struct {
	chatService *core.ChatService
	hub         *ws.Hub
}

func NewChatHandler(chatService *core.ChatService, hub *ws.Hub) *ChatHandler {
	return &ChatHandler{chatService: chatService, hub: hub}
}

// SendMessage handles sending a message
func (h *ChatHandler) SendMessage(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var req struct {
		ReceiverID int    `json:"receiver_id"`
		OrderID    *int   `json:"order_id"`
		Content    string `json:"content"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	if req.Content == "" {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Message content required"))
		return
	}

	msg, err := h.chatService.SendMessage(userID, req.ReceiverID, req.OrderID, req.Content)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to send message: %v", err))
		return
	}

	// Broadcast to receiver via WebSocket
	h.hub.SendToUser(req.ReceiverID, msg)
	// Also send back to sender (in case they have multiple tabs open)
	h.hub.SendToUser(userID, msg)

	respondJSON(w, http.StatusCreated, msg)
}

// GetMessages handles fetching chat history
func (h *ChatHandler) GetMessages(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	partnerID, _ := strconv.Atoi(r.URL.Query().Get("partner_id"))
	if partnerID == 0 {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("partner_id is required"))
		return
	}

	var orderID *int
	if oidStr := r.URL.Query().Get("order_id"); oidStr != "" {
		if id, err := strconv.Atoi(oidStr); err == nil {
			orderID = &id
		}
	}

	msgs, err := h.chatService.GetMessages(userID, partnerID, orderID, 100)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to fetch messages: %v", err))
		return
	}

	// Fetching a conversation marks it read (synchronously, so the unread
	// count the client fetches next is already correct).
	if err := h.chatService.MarkMessagesRead(partnerID, userID); err != nil {
		logger.FromContext(r.Context()).Warn("mark messages read failed", "error", err)
	}

	if msgs == nil {
		msgs = []core.Message{}
	}
	respondJSON(w, http.StatusOK, map[string]interface{}{"data": msgs})
}

// GetConversations returns list of recent chat partners
func (h *ChatHandler) GetConversations(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	conversations, err := h.chatService.GetRecentConversations(userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to fetch conversations: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{"data": conversations})
}
