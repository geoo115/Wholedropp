package core

import (
	"database/sql"
	"strings"
	"time"
)

type Ticket struct {
	ID        int       `json:"id"`
	UserID    *int      `json:"user_id"`
	Subject   string    `json:"subject"`
	Message   string    `json:"message"`
	Category  string    `json:"category"`
	Status    string    `json:"status"`
	Priority  string    `json:"priority"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type TicketService struct {
	db *sql.DB
}

func NewTicketService(db *sql.DB) *TicketService {
	return &TicketService{db: db}
}

func (s *TicketService) CreateTicket(userID *int, subject, message, category, priority string) (*Ticket, error) {
	query := `
		INSERT INTO tickets (user_id, subject, message, category, priority, status)
		VALUES ($1, $2, $3, $4, $5, 'open')
		RETURNING id, created_at, updated_at
	`

	ticket := &Ticket{
		UserID:   userID,
		Subject:  subject,
		Message:  message,
		Category: category,
		Priority: priority,
		Status:   "open",
	}

	err := s.db.QueryRow(query, userID, subject, message, category, priority).Scan(
		&ticket.ID, &ticket.CreatedAt, &ticket.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	// e.g., emailService.SendTicketConfirmation(email, ticket.ID)

	return ticket, nil
}

func (s *TicketService) GetUserTickets(userID int) ([]Ticket, error) {
	query := `
		SELECT id, user_id, subject, message, category, status, priority, created_at, updated_at
		FROM tickets
		WHERE user_id = $1
		ORDER BY created_at DESC
	`

	rows, err := s.db.Query(query, userID)
	if err != nil {
		// Return empty array instead of error for better UX
		return []Ticket{}, nil
	}
	defer rows.Close()

	var tickets []Ticket
	for rows.Next() {
		var t Ticket
		err := rows.Scan(
			&t.ID, &t.UserID, &t.Subject, &t.Message, &t.Category,
			&t.Status, &t.Priority, &t.CreatedAt, &t.UpdatedAt,
		)
		if err != nil {
			// Skip invalid rows instead of failing
			continue
		}
		tickets = append(tickets, t)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// Return empty array if no tickets found
	if tickets == nil {
		tickets = []Ticket{}
	}

	return tickets, nil
}

// FAQ data structure for keyword matching
type FAQItem struct {
	Category string
	Question string
	Answer   string
	Keywords []string
}

// Hardcoded FAQs matching frontend/src/app/help/page.tsx
var cannedFAQs = []FAQItem{
	{
		Category: "orders",
		Question: "Where is my order?",
		Answer:   "You can track your order status in real-time from your Dashboard > Orders. Once shipped, you'll see a tracking number and courier details.",
		Keywords: []string{"shipping", "delivery", "track", "courier", "where", "status"},
	},
	{
		Category: "orders",
		Question: "Can I modify my order after placing it?",
		Answer:   "Orders can be modified within 1 hour of placement if the status is still 'Pending'. After that, please contact support immediately.",
		Keywords: []string{"change", "cancel", "edit", "update", "modify"},
	},
	{
		Category: "payments",
		Question: "When will I be charged?",
		Answer:   "For credit card payments, a hold is placed securely upon checkout. The final charge is processed when the vendor confirms the order.",
		Keywords: []string{"billing", "invoice", "credit", "card", "bank", "charge", "payment"},
	},
	{
		Category: "returns",
		Question: "What is the return and refund policy?",
		Answer:   "You have 14 days to request a return for damaged or incorrect items. Refunds are processed to your original payment method within 5-7 business days after approval.",
		Keywords: []string{"refund", "money", "back", "damaged", "broken", "return"},
	},
	{
		Category: "account",
		Question: "How do I become a seller?",
		Answer:   "Click 'Become a Seller' in the footer to start your application. Verification typically takes 24-48 hours.",
		Keywords: []string{"vendor", "supplier", "sell", "account"},
	},
}

func (s *TicketService) GetSuggestions(query, category string) ([]FAQItem, error) {
	var suggestions []FAQItem
	queryTerms := splitTerms(query)

	for _, faq := range cannedFAQs {
		// Filter by category if provided and not "other"
		if category != "" && category != "other" && faq.Category != category {
			continue
		}

		score := 0
		// Check keywords
		for _, term := range queryTerms {
			for _, kw := range faq.Keywords {
				if contains(term, kw) {
					score += 2
				}
			}
			// Check question text
			if contains(faq.Question, term) {
				score += 1
			}
		}

		if score > 0 {
			suggestions = append(suggestions, faq)
		}
	}

	return suggestions, nil
}

func splitTerms(s string) []string {
	// Simple split by space, could be more robust
	return strings.Fields(strings.ToLower(s))
}

func contains(container, substr string) bool {
	return strings.Contains(strings.ToLower(container), strings.ToLower(substr))
}
