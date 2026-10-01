package core

import (
	"database/sql"
	"fmt"
	"time"
)

// Message represents a chat message
type Message struct {
	ID         int       `json:"id"`
	SenderID   int       `json:"sender_id"`
	ReceiverID int       `json:"receiver_id"`
	OrderID    *int      `json:"order_id,omitempty"`
	Content    string    `json:"content"`
	IsRead     bool      `json:"is_read"`
	CreatedAt  time.Time `json:"created_at"`
}

type ChatService struct {
	db *sql.DB
}

func NewChatService(db *sql.DB) *ChatService {
	return &ChatService{db: db}
}

// SendMessage sends a new message
func (s *ChatService) SendMessage(senderID, receiverID int, orderID *int, content string) (*Message, error) {
	var msg Message
	err := s.db.QueryRow(`
		INSERT INTO messages (sender_id, receiver_id, order_id, content, created_at)
		VALUES ($1, $2, $3, $4, NOW())
		RETURNING id, sender_id, receiver_id, order_id, content, is_read, created_at
	`, senderID, receiverID, orderID, content).Scan(
		&msg.ID, &msg.SenderID, &msg.ReceiverID, &msg.OrderID, &msg.Content, &msg.IsRead, &msg.CreatedAt,
	)
	return &msg, err
}

// GetMessages returns chat history between two users, optionally filtered by order
func (s *ChatService) GetMessages(userID1, userID2 int, orderID *int, limit int) ([]Message, error) {
	query := `
		SELECT id, sender_id, receiver_id, order_id, content, is_read, created_at
		FROM messages
		WHERE ((sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1))
	`
	args := []interface{}{userID1, userID2}
	argIdx := 3

	if orderID != nil {
		query += fmt.Sprintf(" AND order_id = $%d", argIdx)
		args = append(args, *orderID)
		argIdx++
	}

	query += " ORDER BY created_at ASC"

	if limit > 0 {
		query += fmt.Sprintf(" LIMIT $%d", argIdx)
		args = append(args, limit)
	}

	// Logging handled by middleware/handler

	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var messages []Message
	for rows.Next() {
		var m Message
		// Use NullInt64 for safe scanning of nullable order_id
		var orderID sql.NullInt64
		if err := rows.Scan(&m.ID, &m.SenderID, &m.ReceiverID, &orderID, &m.Content, &m.IsRead, &m.CreatedAt); err != nil {
			return nil, err
		}
		if orderID.Valid {
			id := int(orderID.Int64)
			m.OrderID = &id
		}
		messages = append(messages, m)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return messages, nil
}

// MarkMessagesRead marks messages from a sender as read
func (s *ChatService) MarkMessagesRead(senderID, receiverID int) error {
	_, err := s.db.Exec(`
		UPDATE messages SET is_read = TRUE 
		WHERE sender_id = $1 AND receiver_id = $2 AND is_read = FALSE
	`, senderID, receiverID)
	return err
}

type Conversation struct {
	PartnerID       int       `json:"partner_id"`
	PartnerName     string    `json:"partner_name"`
	LastMessage     string    `json:"last_message"`
	LastMessageTime time.Time `json:"last_message_time"`
	UnreadCount     int       `json:"unread_count"`
}

// GetRecentConversations returns a list of unique partners the user has chatted with
func (s *ChatService) GetRecentConversations(userID int) ([]Conversation, error) {
	// Robust query using CTE to normalize partner_id and avoid alias ambiguity
	query := `
		WITH normalized_messages AS (
			SELECT 
				id,
				CASE WHEN sender_id = $1 THEN receiver_id ELSE sender_id END AS partner_id,
				created_at
			FROM messages
			WHERE sender_id = $1 OR receiver_id = $1
		)
		SELECT
			latest.partner_id,
			COALESCE(p.business_name, p.owner_name, p.email, 'User #' || latest.partner_id::text) AS partner_name,
			m.content AS last_message,
			m.created_at AS last_message_time,
			COUNT(CASE WHEN msg.receiver_id = $1 AND msg.is_read = FALSE THEN 1 END) AS unread_count
		FROM (
			SELECT DISTINCT ON (partner_id)
				partner_id,
				id
			FROM normalized_messages
			ORDER BY partner_id, created_at DESC
		) latest
		JOIN messages m ON m.id = latest.id
		LEFT JOIN users p ON p.id = latest.partner_id
		LEFT JOIN messages msg ON (
			(msg.sender_id = latest.partner_id AND msg.receiver_id = $1)
		)
		GROUP BY latest.partner_id, p.business_name, p.owner_name, p.email, m.id, m.content, m.created_at
		ORDER BY m.created_at DESC;
	`

	rows, err := s.db.Query(query, userID)
	if err != nil {
		return nil, fmt.Errorf("query conversations: %w", err)
	}
	defer rows.Close()

	var conversations []Conversation
	for rows.Next() {
		var c Conversation
		if err := rows.Scan(&c.PartnerID, &c.PartnerName, &c.LastMessage, &c.LastMessageTime, &c.UnreadCount); err != nil {
			return nil, fmt.Errorf("scan conversation: %w", err)
		}
		conversations = append(conversations, c)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return conversations, nil
}
