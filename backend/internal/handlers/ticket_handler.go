package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
)

type TicketHandler struct {
	ticketService *core.TicketService
}

func NewTicketHandler(ticketService *core.TicketService) *TicketHandler {
	return &TicketHandler{ticketService: ticketService}
}

type CreateTicketRequest struct {
	Subject  string `json:"subject"`
	Message  string `json:"message"`
	Category string `json:"category"`
	Priority string `json:"priority"`
}

func (h *TicketHandler) CreateTicket(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var req CreateTicketRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.BadRequestf("Invalid request payload"))
		return
	}

	if req.Subject == "" || req.Message == "" || req.Category == "" {
		RespondAppError(w, apperrors.BadRequestf("Subject, message, and category are required"))
		return
	}

	// Default priority if not set
	if req.Priority == "" {
		req.Priority = "medium"
	}

	ticket, err := h.ticketService.CreateTicket(&userID, req.Subject, req.Message, req.Category, req.Priority)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to create ticket: %v", err))
		return
	}

	respondJSON(w, http.StatusCreated, ticket)
}

func (h *TicketHandler) GetMyTickets(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	tickets, err := h.ticketService.GetUserTickets(userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to fetch tickets: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"data": tickets,
	})
}

type SuggestRequest struct {
	Query    string `json:"query"`
	Category string `json:"category"`
}

func (h *TicketHandler) SuggestSolutions(w http.ResponseWriter, r *http.Request) {
	var req SuggestRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.BadRequestf("Invalid request payload"))
		return
	}

	if req.Query == "" {
		respondJSON(w, http.StatusOK, map[string]interface{}{"suggestions": []string{}})
		return
	}

	suggestions, err := h.ticketService.GetSuggestions(req.Query, req.Category)
	if err != nil {
		// Log error but return empty suggestions to not break UI
		respondJSON(w, http.StatusOK, map[string]interface{}{"suggestions": []string{}})
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"suggestions": suggestions,
	})
}
