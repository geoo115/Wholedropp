package core

import (
	"database/sql"
	"time"
)

// FAQ represents a product FAQ
type FAQ struct {
	ID           int       `json:"id"`
	ProductID    *int      `json:"product_id,omitempty"`
	CategoryID   *int      `json:"category_id,omitempty"`
	Question     string    `json:"question"`
	Answer       string    `json:"answer"`
	HelpfulCount int       `json:"helpful"`
	IsGlobal     bool      `json:"is_global"`
	SortOrder    int       `json:"sort_order"`
	CreatedAt    time.Time `json:"created_at"`
}

// FAQService handles FAQ-related operations
type FAQService struct {
	db *sql.DB
}

// NewFAQService creates a new FAQService instance
func NewFAQService(db *sql.DB) *FAQService {
	return &FAQService{db: db}
}

// GetProductFAQs returns FAQs for a specific product plus global FAQs
func (s *FAQService) GetProductFAQs(productID int) ([]FAQ, error) {
	// Get product's category first
	var categoryID sql.NullInt64
	s.db.QueryRow(`SELECT category_id FROM products WHERE id = $1`, productID).Scan(&categoryID)

	// Query for product-specific, category-specific, and global FAQs
	query := `
		SELECT id, product_id, category_id, question, answer, helpful_count, is_global, sort_order, created_at
		FROM product_faqs
		WHERE (product_id = $1)
		   OR (category_id = $2 AND product_id IS NULL)
		   OR (is_global = true AND product_id IS NULL AND category_id IS NULL)
		ORDER BY 
			CASE WHEN product_id IS NOT NULL THEN 0 ELSE 1 END,
			CASE WHEN category_id IS NOT NULL THEN 0 ELSE 1 END,
			sort_order,
			created_at
	`

	rows, err := s.db.Query(query, productID, categoryID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	faqs := make([]FAQ, 0)
	for rows.Next() {
		var f FAQ
		err := rows.Scan(&f.ID, &f.ProductID, &f.CategoryID, &f.Question, &f.Answer,
			&f.HelpfulCount, &f.IsGlobal, &f.SortOrder, &f.CreatedAt)
		if err != nil {
			continue
		}
		faqs = append(faqs, f)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return faqs, nil
}

// GetGlobalFAQs returns only global FAQs
func (s *FAQService) GetGlobalFAQs() ([]FAQ, error) {
	rows, err := s.db.Query(`
		SELECT id, product_id, category_id, question, answer, helpful_count, is_global, sort_order, created_at
		FROM product_faqs
		WHERE is_global = true
		ORDER BY sort_order, created_at
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	faqs := make([]FAQ, 0)
	for rows.Next() {
		var f FAQ
		rows.Scan(&f.ID, &f.ProductID, &f.CategoryID, &f.Question, &f.Answer,
			&f.HelpfulCount, &f.IsGlobal, &f.SortOrder, &f.CreatedAt)
		faqs = append(faqs, f)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return faqs, nil
}

// VoteFAQHelpful increments the helpful count
func (s *FAQService) VoteFAQHelpful(faqID int) (int, error) {
	var newCount int
	err := s.db.QueryRow(`
		UPDATE product_faqs
		SET helpful_count = helpful_count + 1
		WHERE id = $1
		RETURNING helpful_count
	`, faqID).Scan(&newCount)
	return newCount, err
}
