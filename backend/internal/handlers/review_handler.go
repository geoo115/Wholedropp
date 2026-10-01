package handlers

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/go-chi/chi/v5"
)

// ReviewHandler handles review-related HTTP requests
type ReviewHandler struct {
	service *core.ReviewService
}

// NewReviewHandler creates a new ReviewHandler
func NewReviewHandler(db *sql.DB) *ReviewHandler {
	return &ReviewHandler{
		service: core.NewReviewService(db),
	}
}

// GetReviews returns reviews for a product
// GET /api/products/{id}/reviews?page=1&limit=10
func (h *ReviewHandler) GetReviews(w http.ResponseWriter, r *http.Request) {
	productID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid product ID")
		return
	}

	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 50 {
		limit = 10
	}

	// Get reviews
	reviews, err := h.service.GetProductReviews(productID, page, limit)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch reviews")
		return
	}

	// Get stats
	stats, err := h.service.GetReviewStats(productID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch review stats")
		return
	}

	response := struct {
		Reviews         []core.Review `json:"reviews"`
		AverageRating   float64       `json:"average_rating"`
		TotalReviews    int           `json:"total_reviews"`
		RatingBreakdown map[int]int   `json:"rating_breakdown"`
	}{
		Reviews:         reviews,
		AverageRating:   stats.AverageRating,
		TotalReviews:    stats.TotalReviews,
		RatingBreakdown: stats.RatingBreakdown,
	}

	respondJSON(w, http.StatusOK, response)
}

// CreateReview creates a new review for a product
// POST /api/products/{id}/reviews
func (h *ReviewHandler) CreateReview(w http.ResponseWriter, r *http.Request) {
	productID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid product ID")
		return
	}

	// Get user from context (set by auth middleware)
	user := GetUserFromContext(r.Context())
	userID := 0
	userName := ""
	if user != nil {
		userID = user.ID
		if user.OwnerName != "" {
			userName = user.OwnerName // Prefer OwnerName
		} else if user.BusinessName != "" {
			userName = user.BusinessName
		}
	}

	var input struct {
		Rating  int    `json:"rating"`
		Title   string `json:"title"`
		Content string `json:"content"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if input.Rating < 1 || input.Rating > 5 {
		respondError(w, http.StatusBadRequest, "Rating must be between 1 and 5")
		return
	}

	// Check if user already reviewed
	if userID > 0 && h.service.HasUserReviewed(userID, productID) {
		respondError(w, http.StatusConflict, "You have already reviewed this product")
		return
	}

	review := &core.Review{
		ProductID:  productID,
		UserID:     &userID,
		AuthorName: userName,
		Rating:     input.Rating,
		Title:      input.Title,
		Content:    input.Content,
	}

	if userName == "" {
		review.AuthorName = "Anonymous"
	}

	if err := h.service.CreateReview(review); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to create review")
		return
	}

	respondJSON(w, http.StatusCreated, review)
}

// VoteHelpful increments the helpful count for a review
// POST /api/reviews/{id}/helpful
func (h *ReviewHandler) VoteHelpful(w http.ResponseWriter, r *http.Request) {
	reviewID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid review ID")
		return
	}

	userID := GetUserID(r)
	if userID == 0 {
		respondError(w, http.StatusUnauthorized, "Login required")
		return
	}

	newCount, err := h.service.VoteHelpful(reviewID, userID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to vote")
		return
	}

	respondJSON(w, http.StatusOK, map[string]int{"helpful_count": newCount})
}
