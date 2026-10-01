package core

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
)

// GroupBuyService handles group buy operations
type GroupBuyService struct {
	db *sql.DB
}

// NewGroupBuyService creates a new group buy service
func NewGroupBuyService(db *sql.DB) *GroupBuyService {
	return &GroupBuyService{db: db}
}

// GroupBuy represents a group buying campaign
type GroupBuy struct {
	ID              int        `json:"id"`
	ProductID       int        `json:"product_id"`
	VendorID        int        `json:"vendor_id"`
	Name            string     `json:"name"`
	Description     string     `json:"description"`
	OriginalPrice   float64    `json:"original_price"`
	GroupPrice      float64    `json:"group_price"`
	DiscountPercent float64    `json:"discount_percent"`
	MinQuantity     int        `json:"min_quantity"`
	MaxQuantity     *int       `json:"max_quantity,omitempty"`
	CurrentQuantity int        `json:"current_quantity"`
	Status          string     `json:"status"`
	StartsAt        time.Time  `json:"starts_at"`
	EndsAt          time.Time  `json:"ends_at"`
	FulfilledAt     *time.Time `json:"fulfilled_at,omitempty"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`
	// Joined fields
	ProductName      string `json:"product_name,omitempty"`
	ProductImage     string `json:"product_image,omitempty"`
	VendorName       string `json:"vendor_name,omitempty"`
	ParticipantCount int    `json:"participant_count,omitempty"`
}

// GroupBuyParticipant represents a user who joined a group buy
type GroupBuyParticipant struct {
	ID          int        `json:"id"`
	GroupBuyID  int        `json:"group_buy_id"`
	UserID      int        `json:"user_id"`
	Quantity    int        `json:"quantity"`
	Status      string     `json:"status"`
	OrderID     *int       `json:"order_id,omitempty"`
	JoinedAt    time.Time  `json:"joined_at"`
	ConfirmedAt *time.Time `json:"confirmed_at,omitempty"`
	// Joined fields
	UserName     string `json:"user_name,omitempty"`
	BusinessName string `json:"business_name,omitempty"`
}

// CreateGroupBuyRequest is the input for creating a group buy
type CreateGroupBuyRequest struct {
	ProductID     int       `json:"product_id"`
	Name          string    `json:"name"`
	Description   string    `json:"description"`
	OriginalPrice float64   `json:"original_price"`
	GroupPrice    float64   `json:"group_price"`
	MinQuantity   int       `json:"min_quantity"`
	MaxQuantity   *int      `json:"max_quantity,omitempty"`
	EndsAt        time.Time `json:"ends_at"`
}

// GetActiveGroupBuys returns all active group buys
func (s *GroupBuyService) GetActiveGroupBuys(limit, offset int) ([]GroupBuy, error) {
	query := `
		SELECT 
			gb.id, gb.product_id, gb.vendor_id, gb.name, gb.description,
			gb.original_price, gb.group_price, gb.discount_percent,
			gb.min_quantity, gb.max_quantity, gb.current_quantity,
			gb.status, gb.starts_at, gb.ends_at, gb.created_at,
			p.name as product_name, p.image_url as product_image,
			v.name as vendor_name,
			(SELECT COUNT(*) FROM group_buy_participants WHERE group_buy_id = gb.id AND status != 'cancelled') as participant_count
		FROM group_buys gb
		JOIN products p ON p.id = gb.product_id
		JOIN vendors v ON v.id = gb.vendor_id
		WHERE gb.status IN ('active', 'reached')
		AND gb.ends_at > NOW()
		ORDER BY gb.ends_at ASC
		LIMIT $1 OFFSET $2
	`

	rows, err := s.db.Query(query, limit, offset)
	if err != nil {
		return nil, fmt.Errorf("failed to query group buys: %w", err)
	}
	defer rows.Close()

	var groupBuys []GroupBuy
	for rows.Next() {
		var gb GroupBuy
		err := rows.Scan(
			&gb.ID, &gb.ProductID, &gb.VendorID, &gb.Name, &gb.Description,
			&gb.OriginalPrice, &gb.GroupPrice, &gb.DiscountPercent,
			&gb.MinQuantity, &gb.MaxQuantity, &gb.CurrentQuantity,
			&gb.Status, &gb.StartsAt, &gb.EndsAt, &gb.CreatedAt,
			&gb.ProductName, &gb.ProductImage, &gb.VendorName, &gb.ParticipantCount,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan group buy: %w", err)
		}
		groupBuys = append(groupBuys, gb)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return groupBuys, nil
}

// GetGroupBuyByID returns a single group buy with details
func (s *GroupBuyService) GetGroupBuyByID(id int) (*GroupBuy, error) {
	query := `
		SELECT 
			gb.id, gb.product_id, gb.vendor_id, gb.name, gb.description,
			gb.original_price, gb.group_price, gb.discount_percent,
			gb.min_quantity, gb.max_quantity, gb.current_quantity,
			gb.status, gb.starts_at, gb.ends_at, gb.fulfilled_at, gb.created_at, gb.updated_at,
			p.name as product_name, p.image_url as product_image,
			v.name as vendor_name,
			(SELECT COUNT(*) FROM group_buy_participants WHERE group_buy_id = gb.id AND status != 'cancelled') as participant_count
		FROM group_buys gb
		JOIN products p ON p.id = gb.product_id
		JOIN vendors v ON v.id = gb.vendor_id
		WHERE gb.id = $1
	`

	var gb GroupBuy
	err := s.db.QueryRow(query, id).Scan(
		&gb.ID, &gb.ProductID, &gb.VendorID, &gb.Name, &gb.Description,
		&gb.OriginalPrice, &gb.GroupPrice, &gb.DiscountPercent,
		&gb.MinQuantity, &gb.MaxQuantity, &gb.CurrentQuantity,
		&gb.Status, &gb.StartsAt, &gb.EndsAt, &gb.FulfilledAt, &gb.CreatedAt, &gb.UpdatedAt,
		&gb.ProductName, &gb.ProductImage, &gb.VendorName, &gb.ParticipantCount,
	)
	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("group buy not found")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get group buy: %w", err)
	}

	return &gb, nil
}

// GetGroupBuyParticipants returns participants for a group buy
func (s *GroupBuyService) GetGroupBuyParticipants(groupBuyID int) ([]GroupBuyParticipant, error) {
	query := `
		SELECT 
			gbp.id, gbp.group_buy_id, gbp.user_id, gbp.quantity, gbp.status,
			gbp.order_id, gbp.joined_at, gbp.confirmed_at,
			u.name as user_name, COALESCE(u.business_name, '') as business_name
		FROM group_buy_participants gbp
		JOIN users u ON u.id = gbp.user_id
		WHERE gbp.group_buy_id = $1
		AND gbp.status != 'cancelled'
		ORDER BY gbp.joined_at ASC
	`

	rows, err := s.db.Query(query, groupBuyID)
	if err != nil {
		return nil, fmt.Errorf("failed to query participants: %w", err)
	}
	defer rows.Close()

	var participants []GroupBuyParticipant
	for rows.Next() {
		var p GroupBuyParticipant
		err := rows.Scan(
			&p.ID, &p.GroupBuyID, &p.UserID, &p.Quantity, &p.Status,
			&p.OrderID, &p.JoinedAt, &p.ConfirmedAt,
			&p.UserName, &p.BusinessName,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan participant: %w", err)
		}
		participants = append(participants, p)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return participants, nil
}

// ErrGroupBuyFull: joining would exceed the group buy's max quantity.
var ErrGroupBuyFull = errors.New("maximum quantity would be exceeded")

// JoinGroupBuy adds quantity to the buyer's participation. The group buy
// row is locked (FOR UPDATE) while capacity is checked and the
// participant row written, so concurrent joins are serialised and cannot
// overshoot max_quantity. current_quantity is maintained by a trigger on
// group_buy_participants, inside the same transaction.
func (s *GroupBuyService) JoinGroupBuy(ctx context.Context, userID, groupBuyID, quantity int) (*GroupBuyParticipant, error) {
	if quantity <= 0 {
		return nil, ErrInvalidQuantity
	}
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	var status string
	var maxQty *int
	var currentQty int
	err = tx.QueryRowContext(ctx, `
		SELECT status, max_quantity, current_quantity
		FROM group_buys
		WHERE id = $1 AND ends_at > NOW()
		FOR UPDATE
	`, groupBuyID).Scan(&status, &maxQty, &currentQty)
	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("group buy not found or has ended")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to check group buy: %w", err)
	}
	if status != "active" && status != "reached" {
		return nil, fmt.Errorf("group buy is not accepting participants")
	}
	if maxQty != nil && currentQty+quantity > *maxQty {
		return nil, ErrGroupBuyFull
	}

	// Re-joining after leaving starts from the new quantity; it does not
	// add back what was cancelled.
	var participant GroupBuyParticipant
	err = tx.QueryRowContext(ctx, `
		INSERT INTO group_buy_participants (group_buy_id, user_id, quantity)
		VALUES ($1, $2, $3)
		ON CONFLICT (group_buy_id, user_id)
		DO UPDATE SET quantity = CASE WHEN group_buy_participants.status = 'cancelled' THEN EXCLUDED.quantity
		                              ELSE group_buy_participants.quantity + EXCLUDED.quantity END,
		              status = 'joined'
		RETURNING id, group_buy_id, user_id, quantity, status, joined_at
	`, groupBuyID, userID, quantity).Scan(
		&participant.ID, &participant.GroupBuyID, &participant.UserID,
		&participant.Quantity, &participant.Status, &participant.JoinedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to join group buy: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return &participant, nil
}

// LeaveGroupBuy removes a user from a group buy
func (s *GroupBuyService) LeaveGroupBuy(userID, groupBuyID int) error {
	result, err := s.db.Exec(`
		UPDATE group_buy_participants
		SET status = 'cancelled'
		WHERE group_buy_id = $1 AND user_id = $2 AND status = 'joined'
	`, groupBuyID, userID)
	if err != nil {
		return fmt.Errorf("failed to leave group buy: %w", err)
	}

	rows, _ := result.RowsAffected()
	if rows == 0 {
		return fmt.Errorf("you are not part of this group buy or already confirmed")
	}

	return nil
}

// GetUserGroupBuys returns group buys a user has joined
func (s *GroupBuyService) GetUserGroupBuys(userID int) ([]GroupBuy, error) {
	query := `
		SELECT 
			gb.id, gb.product_id, gb.vendor_id, gb.name, gb.description,
			gb.original_price, gb.group_price, gb.discount_percent,
			gb.min_quantity, gb.max_quantity, gb.current_quantity,
			gb.status, gb.starts_at, gb.ends_at, gb.created_at,
			p.name as product_name, p.image_url as product_image,
			v.name as vendor_name,
			gbp.quantity as participant_count
		FROM group_buys gb
		JOIN products p ON p.id = gb.product_id
		JOIN vendors v ON v.id = gb.vendor_id
		JOIN group_buy_participants gbp ON gbp.group_buy_id = gb.id AND gbp.user_id = $1
		WHERE gbp.status != 'cancelled'
		ORDER BY gb.ends_at ASC
	`

	rows, err := s.db.Query(query, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to query user group buys: %w", err)
	}
	defer rows.Close()

	var groupBuys []GroupBuy
	for rows.Next() {
		var gb GroupBuy
		err := rows.Scan(
			&gb.ID, &gb.ProductID, &gb.VendorID, &gb.Name, &gb.Description,
			&gb.OriginalPrice, &gb.GroupPrice, &gb.DiscountPercent,
			&gb.MinQuantity, &gb.MaxQuantity, &gb.CurrentQuantity,
			&gb.Status, &gb.StartsAt, &gb.EndsAt, &gb.CreatedAt,
			&gb.ProductName, &gb.ProductImage, &gb.VendorName, &gb.ParticipantCount,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan group buy: %w", err)
		}
		groupBuys = append(groupBuys, gb)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return groupBuys, nil
}

// CheckUserParticipation checks if user is in a group buy
func (s *GroupBuyService) CheckUserParticipation(userID, groupBuyID int) (*GroupBuyParticipant, error) {
	var participant GroupBuyParticipant
	err := s.db.QueryRow(`
		SELECT id, group_buy_id, user_id, quantity, status, joined_at
		FROM group_buy_participants
		WHERE group_buy_id = $1 AND user_id = $2 AND status != 'cancelled'
	`, groupBuyID, userID).Scan(
		&participant.ID, &participant.GroupBuyID, &participant.UserID,
		&participant.Quantity, &participant.Status, &participant.JoinedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil // Not participating
	}
	if err != nil {
		return nil, err
	}
	return &participant, nil
}

// CreateGroupBuy creates a new group buy campaign (vendor only)
func (s *GroupBuyService) CreateGroupBuy(vendorID int, req CreateGroupBuyRequest) (*GroupBuy, error) {
	// Verify product belongs to vendor
	var productVendorID int
	err := s.db.QueryRow(`SELECT vendor_id FROM products WHERE id = $1`, req.ProductID).Scan(&productVendorID)
	if err != nil {
		return nil, fmt.Errorf("product not found")
	}
	if productVendorID != vendorID {
		return nil, fmt.Errorf("product does not belong to your store")
	}

	// Validate prices
	if req.GroupPrice >= req.OriginalPrice {
		return nil, fmt.Errorf("group price must be lower than original price")
	}

	var gb GroupBuy
	err = s.db.QueryRow(`
		INSERT INTO group_buys (product_id, vendor_id, name, description, original_price, group_price, min_quantity, max_quantity, ends_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id, product_id, vendor_id, name, description, original_price, group_price, discount_percent,
		          min_quantity, max_quantity, current_quantity, status, starts_at, ends_at, created_at
	`, req.ProductID, vendorID, req.Name, req.Description, req.OriginalPrice, req.GroupPrice,
		req.MinQuantity, req.MaxQuantity, req.EndsAt).Scan(
		&gb.ID, &gb.ProductID, &gb.VendorID, &gb.Name, &gb.Description,
		&gb.OriginalPrice, &gb.GroupPrice, &gb.DiscountPercent,
		&gb.MinQuantity, &gb.MaxQuantity, &gb.CurrentQuantity,
		&gb.Status, &gb.StartsAt, &gb.EndsAt, &gb.CreatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to create group buy: %w", err)
	}

	return &gb, nil
}

// GetVendorGroupBuys returns all group buys for a vendor
func (s *GroupBuyService) GetVendorGroupBuys(vendorID int) ([]GroupBuy, error) {
	query := `
		SELECT 
			gb.id, gb.product_id, gb.vendor_id, gb.name, gb.description,
			gb.original_price, gb.group_price, gb.discount_percent,
			gb.min_quantity, gb.max_quantity, gb.current_quantity,
			gb.status, gb.starts_at, gb.ends_at, gb.created_at,
			p.name as product_name, p.image_url as product_image,
			'' as vendor_name,
			(SELECT COUNT(*) FROM group_buy_participants WHERE group_buy_id = gb.id AND status != 'cancelled') as participant_count
		FROM group_buys gb
		JOIN products p ON p.id = gb.product_id
		WHERE gb.vendor_id = $1
		ORDER BY gb.created_at DESC
	`

	rows, err := s.db.Query(query, vendorID)
	if err != nil {
		return nil, fmt.Errorf("failed to query vendor group buys: %w", err)
	}
	defer rows.Close()

	var groupBuys []GroupBuy
	for rows.Next() {
		var gb GroupBuy
		err := rows.Scan(
			&gb.ID, &gb.ProductID, &gb.VendorID, &gb.Name, &gb.Description,
			&gb.OriginalPrice, &gb.GroupPrice, &gb.DiscountPercent,
			&gb.MinQuantity, &gb.MaxQuantity, &gb.CurrentQuantity,
			&gb.Status, &gb.StartsAt, &gb.EndsAt, &gb.CreatedAt,
			&gb.ProductName, &gb.ProductImage, &gb.VendorName, &gb.ParticipantCount,
		)
		if err != nil {
			return nil, fmt.Errorf("failed to scan group buy: %w", err)
		}
		groupBuys = append(groupBuys, gb)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return groupBuys, nil
}

// CancelGroupBuy cancels a group buy (vendor only)
func (s *GroupBuyService) CancelGroupBuy(vendorID, groupBuyID int) error {
	result, err := s.db.Exec(`
		UPDATE group_buys
		SET status = 'cancelled', updated_at = NOW()
		WHERE id = $1 AND vendor_id = $2 AND status IN ('active', 'reached')
	`, groupBuyID, vendorID)
	if err != nil {
		return fmt.Errorf("failed to cancel group buy: %w", err)
	}

	rows, _ := result.RowsAffected()
	if rows == 0 {
		return fmt.Errorf("group buy not found or cannot be cancelled")
	}

	return nil
}
