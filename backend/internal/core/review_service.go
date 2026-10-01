package core

import (
	"database/sql"
	"time"
)

// Review represents a product review
type Review struct {
	ID                 int       `json:"id"`
	ProductID          int       `json:"product_id"`
	UserID             *int      `json:"user_id,omitempty"`
	AuthorName         string    `json:"author"`
	Rating             int       `json:"rating"`
	Title              string    `json:"title"`
	Content            string    `json:"content"`
	IsVerifiedPurchase bool      `json:"verified"`
	HelpfulCount       int       `json:"helpful"`
	Status             string    `json:"status,omitempty"`
	CreatedAt          time.Time `json:"date"`
}

// ReviewStats contains aggregate review statistics
type ReviewStats struct {
	AverageRating   float64     `json:"average_rating"`
	TotalReviews    int         `json:"total_reviews"`
	RatingBreakdown map[int]int `json:"rating_breakdown"`
}

// ReviewService handles review-related operations
type ReviewService struct {
	db *sql.DB
}

// NewReviewService creates a new ReviewService instance
func NewReviewService(db *sql.DB) *ReviewService {
	return &ReviewService{db: db}
}

// GetProductReviews returns reviews for a product with pagination
func (s *ReviewService) GetProductReviews(productID, page, limit int) ([]Review, error) {
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 50 {
		limit = 10
	}
	offset := (page - 1) * limit

	rows, err := s.db.Query(`
		SELECT id, product_id, user_id, author_name, rating, COALESCE(title, ''), 
		       COALESCE(content, ''), is_verified_purchase, helpful_count, created_at
		FROM product_reviews
		WHERE product_id = $1 AND status = 'approved'
		ORDER BY helpful_count DESC, created_at DESC
		LIMIT $2 OFFSET $3
	`, productID, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	reviews := make([]Review, 0)
	for rows.Next() {
		var r Review
		err := rows.Scan(&r.ID, &r.ProductID, &r.UserID, &r.AuthorName, &r.Rating,
			&r.Title, &r.Content, &r.IsVerifiedPurchase, &r.HelpfulCount, &r.CreatedAt)
		if err != nil {
			continue
		}
		reviews = append(reviews, r)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return reviews, nil
}

// GetReviewStats returns aggregate statistics for a product's reviews
func (s *ReviewService) GetReviewStats(productID int) (*ReviewStats, error) {
	var stats ReviewStats
	stats.RatingBreakdown = make(map[int]int)

	// Get average and total
	err := s.db.QueryRow(`
		SELECT COALESCE(AVG(rating), 0), COUNT(*)
		FROM product_reviews
		WHERE product_id = $1 AND status = 'approved'
	`, productID).Scan(&stats.AverageRating, &stats.TotalReviews)
	if err != nil {
		return nil, err
	}

	// Get breakdown
	rows, err := s.db.Query(`
		SELECT rating, COUNT(*)
		FROM product_reviews
		WHERE product_id = $1 AND status = 'approved'
		GROUP BY rating
	`, productID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var rating, count int
		rows.Scan(&rating, &count)
		stats.RatingBreakdown[rating] = count
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// Initialize missing ratings to 0
	for i := 1; i <= 5; i++ {
		if _, exists := stats.RatingBreakdown[i]; !exists {
			stats.RatingBreakdown[i] = 0
		}
	}

	return &stats, nil
}

// CreateReview adds a new review for a product
func (s *ReviewService) CreateReview(review *Review) error {
	// Check if user has purchased this product (for verified badge)
	var hasPurchased bool
	if review.UserID != nil {
		s.db.QueryRow(`
			SELECT EXISTS(
				SELECT 1 FROM orders o
				JOIN order_items oi ON o.id = oi.order_id
				WHERE o.buyer_id = $1 AND oi.product_id = $2 AND o.status = 'delivered'
			)
		`, *review.UserID, review.ProductID).Scan(&hasPurchased)
	}
	review.IsVerifiedPurchase = hasPurchased

	err := s.db.QueryRow(`
		INSERT INTO product_reviews (product_id, user_id, author_name, rating, title, content, is_verified_purchase, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, 'approved')
		RETURNING id, created_at
	`, review.ProductID, review.UserID, review.AuthorName, review.Rating,
		review.Title, review.Content, review.IsVerifiedPurchase).Scan(&review.ID, &review.CreatedAt)

	return err
}

// VoteHelpful increments the helpful count for a review
func (s *ReviewService) VoteHelpful(reviewID, userID int) (int, error) {
	// Try to insert vote (will fail if already voted)
	_, err := s.db.Exec(`
		INSERT INTO review_helpful_votes (review_id, user_id)
		VALUES ($1, $2)
		ON CONFLICT (review_id, user_id) DO NOTHING
	`, reviewID, userID)
	if err != nil {
		return 0, err
	}

	// Update count
	var newCount int
	err = s.db.QueryRow(`
		UPDATE product_reviews
		SET helpful_count = (
			SELECT COUNT(*) FROM review_helpful_votes WHERE review_id = $1
		)
		WHERE id = $1
		RETURNING helpful_count
	`, reviewID).Scan(&newCount)

	return newCount, err
}

// HasUserReviewed checks if a user has already reviewed a product
func (s *ReviewService) HasUserReviewed(userID, productID int) bool {
	var exists bool
	s.db.QueryRow(`
		SELECT EXISTS(
			SELECT 1 FROM product_reviews
			WHERE user_id = $1 AND product_id = $2
		)
	`, userID, productID).Scan(&exists)
	return exists
}
