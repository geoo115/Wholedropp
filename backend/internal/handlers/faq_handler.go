package handlers

import (
	"database/sql"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/go-chi/chi/v5"
)

// FAQHandler handles FAQ-related HTTP requests
type FAQHandler struct {
	service *core.FAQService
}

// NewFAQHandler creates a new FAQHandler
func NewFAQHandler(db *sql.DB) *FAQHandler {
	return &FAQHandler{
		service: core.NewFAQService(db),
	}
}

// GetFAQs returns FAQs for a product (includes global FAQs)
// GET /api/products/{id}/faqs
func (h *FAQHandler) GetFAQs(w http.ResponseWriter, r *http.Request) {
	productID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid product ID")
		return
	}

	faqs, err := h.service.GetProductFAQs(productID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch FAQs")
		return
	}

	respondJSON(w, http.StatusOK, faqs)
}

// GetGlobalFAQs returns only global FAQs
// GET /api/faqs
func (h *FAQHandler) GetGlobalFAQs(w http.ResponseWriter, r *http.Request) {
	faqs, err := h.service.GetGlobalFAQs()
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch FAQs")
		return
	}

	respondJSON(w, http.StatusOK, faqs)
}

// VoteHelpful increments helpful count for an FAQ
// POST /api/faqs/{id}/helpful
func (h *FAQHandler) VoteHelpful(w http.ResponseWriter, r *http.Request) {
	faqID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid FAQ ID")
		return
	}

	newCount, err := h.service.VoteFAQHelpful(faqID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to vote")
		return
	}

	respondJSON(w, http.StatusOK, map[string]int{"helpful_count": newCount})
}
