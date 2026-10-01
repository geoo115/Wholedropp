package core

import (
	"database/sql"
	"fmt"
	"time"
)

type ShoppingList struct {
	ID          int                `json:"id"`
	UserID      int                `json:"user_id"`
	Name        string             `json:"name"`
	Description string             `json:"description,omitempty"`
	IsPublic    bool               `json:"is_public"`
	Items       []ShoppingListItem `json:"items,omitempty"`
	CreatedAt   time.Time          `json:"created_at"`
	UpdatedAt   time.Time          `json:"updated_at"`
}

type ShoppingListItem struct {
	ID        int       `json:"id"`
	ListID    int       `json:"list_id"`
	ProductID int       `json:"product_id"`
	Product   *Product  `json:"product,omitempty"`
	Quantity  int       `json:"quantity"`
	AddedAt   time.Time `json:"added_at"`
}

type CreateListRequest struct {
	UserID      int    `json:"user_id"`
	Name        string `json:"name"`
	Description string `json:"description"`
	IsPublic    bool   `json:"is_public"`
}

type ShoppingListService struct {
	db *sql.DB
}

func NewShoppingListService(db *sql.DB) *ShoppingListService {
	return &ShoppingListService{db: db}
}

func (s *ShoppingListService) CreateList(req CreateListRequest) (*ShoppingList, error) {
	var list ShoppingList
	err := s.db.QueryRow(`
		INSERT INTO shopping_lists (user_id, name, description, is_public, created_at, updated_at)
		VALUES ($1, $2, $3, $4, NOW(), NOW())
		RETURNING id, user_id, name, description, is_public, created_at, updated_at
	`, req.UserID, req.Name, req.Description, req.IsPublic).Scan(
		&list.ID, &list.UserID, &list.Name, &list.Description, &list.IsPublic, &list.CreatedAt, &list.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to create list: %w", err)
	}
	return &list, nil
}

func (s *ShoppingListService) GetUserLists(userID int) ([]ShoppingList, error) {
	rows, err := s.db.Query(`
		SELECT id, user_id, name, description, is_public, created_at, updated_at
		FROM shopping_lists
		WHERE user_id = $1
		ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to get lists: %w", err)
	}
	defer rows.Close()

	var lists []ShoppingList
	for rows.Next() {
		var list ShoppingList
		if err := rows.Scan(&list.ID, &list.UserID, &list.Name, &list.Description, &list.IsPublic, &list.CreatedAt, &list.UpdatedAt); err != nil {
			return nil, err
		}

		// Get items count? Or just leave it for detail view
		lists = append(lists, list)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return lists, nil
}

func (s *ShoppingListService) GetListDetail(listID int, userID int) (*ShoppingList, error) {
	var list ShoppingList
	err := s.db.QueryRow(`
		SELECT id, user_id, name, description, is_public, created_at, updated_at
		FROM shopping_lists
		WHERE id = $1 AND (user_id = $2 OR is_public = true)
	`, listID, userID).Scan(
		&list.ID, &list.UserID, &list.Name, &list.Description, &list.IsPublic, &list.CreatedAt, &list.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("list not found or access denied")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get list: %w", err)
	}

	// Get Items
	rows, err := s.db.Query(`
		SELECT sli.id, sli.list_id, sli.product_id, sli.quantity, sli.added_at,
		       p.name, p.unit_price, p.image_url, p.vendor_id
		FROM shopping_list_items sli
		JOIN products p ON sli.product_id = p.id
		WHERE sli.list_id = $1
	`, listID)
	if err != nil {
		return nil, fmt.Errorf("failed to get list items: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var item ShoppingListItem
		var p Product
		// We only scan minimal product info for display
		if err := rows.Scan(
			&item.ID, &item.ListID, &item.ProductID, &item.Quantity, &item.AddedAt,
			&p.Name, &p.UnitPrice, &p.ImageURL, &p.VendorID,
		); err != nil {
			return nil, err
		}
		item.Product = &p
		list.Items = append(list.Items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return &list, nil
}

func (s *ShoppingListService) AddItem(listID int, productID int, quantity int) error {
	_, err := s.db.Exec(`
		INSERT INTO shopping_list_items (list_id, product_id, quantity, added_at)
		VALUES ($1, $2, $3, NOW())
		ON CONFLICT (list_id, product_id)
		DO UPDATE SET quantity = shopping_list_items.quantity + EXCLUDED.quantity
	`, listID, productID, quantity)
	if err != nil {
		return fmt.Errorf("failed to add item: %w", err)
	}
	return nil
}

func (s *ShoppingListService) AddItemForUser(listID int, userID int, productID int, quantity int) error {
	if quantity <= 0 {
		return fmt.Errorf("quantity must be greater than zero")
	}

	var ownerID int
	err := s.db.QueryRow(`SELECT user_id FROM shopping_lists WHERE id = $1`, listID).Scan(&ownerID)
	if err == sql.ErrNoRows {
		return fmt.Errorf("list not found or unauthorized")
	}
	if err != nil {
		return fmt.Errorf("failed to validate list ownership: %w", err)
	}
	if ownerID != userID {
		return fmt.Errorf("list not found or unauthorized")
	}

	return s.AddItem(listID, productID, quantity)
}

func (s *ShoppingListService) RemoveItemForUser(listID int, itemID int, userID int) error {
	result, err := s.db.Exec(`
		DELETE FROM shopping_list_items
		WHERE id = $1
		  AND list_id = $2
		  AND EXISTS (
		      SELECT 1 FROM shopping_lists
		      WHERE shopping_lists.id = shopping_list_items.list_id
		        AND shopping_lists.user_id = $3
		  )
	`, itemID, listID, userID)
	if err != nil {
		return fmt.Errorf("failed to remove item: %w", err)
	}
	rows, _ := result.RowsAffected()
	if rows == 0 {
		return fmt.Errorf("item not found or unauthorized")
	}
	return nil
}

func (s *ShoppingListService) DeleteList(listID int, userID int) error {
	result, err := s.db.Exec(`DELETE FROM shopping_lists WHERE id = $1 AND user_id = $2`, listID, userID)
	if err != nil {
		return err
	}
	rows, _ := result.RowsAffected()
	if rows == 0 {
		return fmt.Errorf("list not found or unauthorized")
	}
	return nil
}
