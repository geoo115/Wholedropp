package core

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
)

// WishlistService handles wishlist operations
type WishlistService struct {
	db *sql.DB
}

// NewWishlistService creates a new WishlistService
func NewWishlistService(db *sql.DB) *WishlistService {
	return &WishlistService{db: db}
}

// WishlistItem represents an item in the wishlist
type WishlistItem struct {
	ID           int       `json:"id"`
	UserID       int       `json:"user_id"`
	ProductID    int       `json:"product_id"`
	ProductName  string    `json:"product_name"`
	ProductImage string    `json:"product_image"`
	Price        float64   `json:"price"`
	VendorName   string    `json:"vendor_name"`
	InStock      bool      `json:"in_stock"`
	CreatedAt    time.Time `json:"created_at"`
}

// GetWishlist retrieves user's wishlist
func (s *WishlistService) GetWishlist(userID int) ([]WishlistItem, error) {
	rows, err := s.db.Query(`
		SELECT 
			w.id, w.user_id, w.product_id, p.name, p.image_url, p.unit_price,
			v.name, (p.stock_qty > 0) as in_stock, w.created_at
		FROM wishlists w
		JOIN products p ON w.product_id = p.id
		JOIN vendors v ON p.vendor_id = v.id
		WHERE w.user_id = $1
		ORDER BY w.created_at DESC
	`, userID)

	if err != nil {
		return nil, fmt.Errorf("failed to get wishlist: %w", err)
	}
	defer rows.Close()

	var items []WishlistItem
	for rows.Next() {
		var item WishlistItem
		err := rows.Scan(
			&item.ID, &item.UserID, &item.ProductID, &item.ProductName,
			&item.ProductImage, &item.Price, &item.VendorName, &item.InStock, &item.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if items == nil {
		items = []WishlistItem{}
	}

	return items, nil
}

// AddToWishlist adds a product to wishlist
func (s *WishlistService) AddToWishlist(userID, productID int) error {
	// Check if already in wishlist
	var exists bool
	err := s.db.QueryRow(`
		SELECT EXISTS(SELECT 1 FROM wishlists WHERE user_id = $1 AND product_id = $2)
	`, userID, productID).Scan(&exists)

	if err != nil {
		return fmt.Errorf("failed to check wishlist: %w", err)
	}

	if exists {
		return errors.New("product already in wishlist")
	}

	_, err = s.db.Exec(`
		INSERT INTO wishlists (user_id, product_id, created_at)
		VALUES ($1, $2, NOW())
	`, userID, productID)

	if err != nil {
		return fmt.Errorf("failed to add to wishlist: %w", err)
	}

	return nil
}

// RemoveFromWishlist removes a product from wishlist
func (s *WishlistService) RemoveFromWishlist(wishlistID, userID int) error {
	result, err := s.db.Exec(`
		DELETE FROM wishlists WHERE id = $1 AND user_id = $2
	`, wishlistID, userID)

	if err != nil {
		return fmt.Errorf("failed to remove from wishlist: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("wishlist item not found")
	}

	return nil
}

// DeliveryTracking represents delivery tracking information
type DeliveryTracking struct {
	OrderID       int              `json:"order_id"`
	Status        string           `json:"status"`
	DriverName    string           `json:"driver_name"`
	DriverPhone   string           `json:"driver_phone"`
	EstimatedTime string           `json:"estimated_time"`
	Updates       []DeliveryUpdate `json:"updates"`
}

type DeliveryUpdate struct {
	ID        int       `json:"id"`
	Status    string    `json:"status"`
	Message   string    `json:"message"`
	Location  string    `json:"location"`
	Timestamp time.Time `json:"timestamp"`
}

// GetDeliveryTracking returns delivery progress for one of the buyer's own
// orders. Orders belonging to someone else are reported as not found, so
// the endpoint cannot be used to probe which order IDs exist.
func (s *WishlistService) GetDeliveryTracking(ctx context.Context, userID, orderID int) (*DeliveryTracking, error) {
	tracking := DeliveryTracking{OrderID: orderID, Updates: []DeliveryUpdate{}}

	var scheduled sql.NullTime
	err := s.db.QueryRowContext(ctx, `
		SELECT o.status,
		       COALESCE(NULLIF(d.owner_name, ''), d.business_name, ''),
		       COALESCE(d.phone, ''),
		       o.scheduled_delivery_date
		FROM orders o
		LEFT JOIN users d ON d.id = o.assigned_driver_id
		WHERE o.id = $1 AND o.user_id = $2
	`, orderID, userID).Scan(&tracking.Status, &tracking.DriverName, &tracking.DriverPhone, &scheduled)
	if err == sql.ErrNoRows {
		return nil, ErrOrderNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get tracking: %w", err)
	}
	if scheduled.Valid {
		tracking.EstimatedTime = scheduled.Time.Format(time.RFC3339)
	}

	rows, err := s.db.QueryContext(ctx, `
		SELECT id, COALESCE(status, ''), COALESCE(message, ''), COALESCE(location, ''), created_at
		FROM delivery_updates
		WHERE order_id = $1
		ORDER BY created_at ASC
	`, orderID)
	if err != nil {
		return nil, fmt.Errorf("failed to get delivery updates: %w", err)
	}
	defer rows.Close()
	for rows.Next() {
		var update DeliveryUpdate
		if err := rows.Scan(&update.ID, &update.Status, &update.Message, &update.Location, &update.Timestamp); err != nil {
			return nil, err
		}
		tracking.Updates = append(tracking.Updates, update)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return &tracking, nil
}

// InvoiceData represents invoice information
type InvoiceData struct {
	OrderID         int           `json:"order_id"`
	InvoiceNumber   string        `json:"invoice_number"`
	OrderDate       time.Time     `json:"order_date"`
	CustomerName    string        `json:"customer_name"`
	CustomerEmail   string        `json:"customer_email"`
	CustomerAddress string        `json:"customer_address"`
	Items           []InvoiceItem `json:"items"`
	Subtotal        float64       `json:"subtotal"`
	Tax             float64       `json:"tax"`
	DeliveryFee     float64       `json:"delivery_fee"`
	Total           float64       `json:"total"`
}

type InvoiceItem struct {
	ProductName string  `json:"product_name"`
	Quantity    int     `json:"quantity"`
	UnitPrice   float64 `json:"unit_price"`
	Total       float64 `json:"total"`
}

// GetInvoiceData builds the invoice view for one of the buyer's own orders.
// Totals come from the order row (what was actually charged) rather than
// being recomputed here.
func (s *WishlistService) GetInvoiceData(ctx context.Context, userID, orderID int) (*InvoiceData, error) {
	invoice := InvoiceData{OrderID: orderID, InvoiceNumber: fmt.Sprintf("INV-%06d", orderID), Items: []InvoiceItem{}}

	err := s.db.QueryRowContext(ctx, `
		SELECT o.created_at, COALESCE(u.business_name, ''), u.email,
		       COALESCE(NULLIF(o.delivery_address, ''), u.address, ''),
		       COALESCE(o.subtotal, 0), COALESCE(o.vat_amount, 0), COALESCE(o.delivery_fee, 0), COALESCE(o.total_amount, 0)
		FROM orders o
		JOIN users u ON o.user_id = u.id
		WHERE o.id = $1 AND o.user_id = $2
	`, orderID, userID).Scan(
		&invoice.OrderDate, &invoice.CustomerName, &invoice.CustomerEmail, &invoice.CustomerAddress,
		&invoice.Subtotal, &invoice.Tax, &invoice.DeliveryFee, &invoice.Total,
	)
	if err == sql.ErrNoRows {
		return nil, ErrOrderNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get invoice data: %w", err)
	}

	rows, err := s.db.QueryContext(ctx, `
		SELECT p.name, oi.quantity, oi.unit_price, oi.total_price
		FROM order_items oi
		JOIN products p ON oi.product_id = p.id
		WHERE oi.order_id = $1
		ORDER BY oi.id
	`, orderID)
	if err != nil {
		return nil, fmt.Errorf("failed to get order items: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var item InvoiceItem
		if err := rows.Scan(&item.ProductName, &item.Quantity, &item.UnitPrice, &item.Total); err != nil {
			return nil, err
		}
		invoice.Items = append(invoice.Items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return &invoice, nil
}
