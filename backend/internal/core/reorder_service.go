package core

import (
	"context"
	"database/sql"
	"fmt"
	"time"
)

// ReorderService handles smart reordering suggestions
type ReorderService struct {
	db *sql.DB
}

// NewReorderService creates a new ReorderService
func NewReorderService(db *sql.DB) *ReorderService {
	return &ReorderService{db: db}
}

// PurchasePattern represents buying frequency for a product
type PurchasePattern struct {
	ProductID          int       `json:"product_id"`
	LastOrderDate      time.Time `json:"last_order_date"`
	AverageDaysBetween int       `json:"average_days_between"`
	TotalOrders        int       `json:"total_orders"`
	NextPredictedDate  time.Time `json:"next_predicted_date"`
	DaysUntilDue       int       `json:"days_until_due"`
	DueForReorder      bool      `json:"due_for_reorder"`
}

// ReorderSuggestion combines product info with purchase pattern
type ReorderSuggestion struct {
	Product         *Product  `json:"product"`
	LastOrderDate   time.Time `json:"last_order_date"`
	DaysUntilDue    int       `json:"days_until_due"`
	AverageQuantity float64   `json:"average_quantity"`
	TotalOrders     int       `json:"total_orders"`
	IsOverdue       bool      `json:"is_overdue"`
}

// GetReorderSuggestions returns products due for reorder
func (s *ReorderService) GetReorderSuggestions(ctx context.Context, userID int, daysLookahead int) ([]ReorderSuggestion, error) {
	if daysLookahead <= 0 {
		daysLookahead = 7 // Default to weekly prep list
	}

	// Purchase patterns due within the lookahead (or overdue) for products
	// that can still be bought. The average quantity is this buyer's own.
	rows, err := s.db.QueryContext(ctx, `
		SELECT pp.last_order_date, pp.total_orders, pp.next_predicted_date,
		       p.id, p.name, COALESCE(p.sku, ''), COALESCE(p.description, ''), p.unit_price,
		       COALESCE(p.image_url, ''), COALESCE(p.stock_qty, 0), COALESCE(p.vat_rate, 20),
		       COALESCE((SELECT AVG(oi.quantity) FROM order_items oi JOIN orders o ON o.id = oi.order_id
		                 WHERE o.user_id = pp.user_id AND oi.product_id = pp.product_id), 1)
		FROM purchase_patterns pp
		JOIN products p ON p.id = pp.product_id
		WHERE pp.user_id = $1
		  AND pp.next_predicted_date <= CURRENT_DATE + make_interval(days => $2)
		  AND p.is_active = TRUE AND p.is_available = TRUE
		  AND COALESCE(p.stock_qty, 0) > 0
		ORDER BY pp.next_predicted_date ASC
		LIMIT 20
	`, userID, daysLookahead)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch reorder suggestions: %w", err)
	}
	defer rows.Close()

	suggestions := []ReorderSuggestion{}
	for rows.Next() {
		var s ReorderSuggestion
		var p Product
		var nextPredicted time.Time
		if err := rows.Scan(
			&s.LastOrderDate, &s.TotalOrders, &nextPredicted,
			&p.ID, &p.Name, &p.SKU, &p.Description, &p.UnitPrice, &p.ImageURL, &p.StockQty, &p.VATRate,
			&s.AverageQuantity,
		); err != nil {
			return nil, err
		}
		p.Price = p.UnitPrice
		s.Product = &p
		s.DaysUntilDue = int(time.Until(nextPredicted).Hours() / 24)
		s.IsOverdue = s.DaysUntilDue < 0
		suggestions = append(suggestions, s)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return suggestions, nil
}

// UpdatePurchasePattern updates or creates a purchase pattern after an order
func (s *ReorderService) UpdatePurchasePattern(ctx context.Context, userID int, productID int) error {
	// Calculate pattern from order history
	pattern, err := s.CalculatePurchaseCadence(ctx, userID, productID)
	if err != nil {
		return err
	}

	if pattern == nil {
		return nil // Not enough data
	}

	// Upsert purchase pattern
	_, err = s.db.ExecContext(ctx, `
		INSERT INTO purchase_patterns (
			user_id, product_id, last_order_date, average_days_between, 
			total_orders, next_predicted_date, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, NOW())
		ON CONFLICT (user_id, product_id) 
		DO UPDATE SET
			last_order_date = EXCLUDED.last_order_date,
			average_days_between = EXCLUDED.average_days_between,
			total_orders = EXCLUDED.total_orders,
			next_predicted_date = EXCLUDED.next_predicted_date,
			updated_at = NOW()
	`, userID, productID, pattern.LastOrderDate, pattern.AverageDaysBetween,
		pattern.TotalOrders, pattern.NextPredictedDate)

	return err
}

// CalculatePurchaseCadence analyzes 90-day history
func (s *ReorderService) CalculatePurchaseCadence(ctx context.Context, userID int, productID int) (*PurchasePattern, error) {
	// Get order dates for this product in last 90 days
	rows, err := s.db.QueryContext(ctx, `
		SELECT DISTINCT DATE(o.created_at) as order_date
		FROM orders o
		JOIN order_items oi ON oi.order_id = o.id
		WHERE o.user_id = $1 
		  AND oi.product_id = $2
		  AND o.status IN ('delivered', 'completed')
		  AND o.created_at >= NOW() - INTERVAL '90 days'
		ORDER BY order_date DESC
	`, userID, productID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orderDates []time.Time
	for rows.Next() {
		var date time.Time
		if err := rows.Scan(&date); err != nil {
			return nil, err
		}
		orderDates = append(orderDates, date)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// Need at least 2 orders to calculate cadence
	if len(orderDates) < 2 {
		return nil, nil
	}

	// Calculate average days between orders
	var totalDays int
	for i := 0; i < len(orderDates)-1; i++ {
		days := int(orderDates[i].Sub(orderDates[i+1]).Hours() / 24)
		totalDays += days
	}
	avgDays := totalDays / (len(orderDates) - 1)

	// Predict next order date
	lastOrder := orderDates[0]
	nextPredicted := lastOrder.AddDate(0, 0, avgDays)

	return &PurchasePattern{
		ProductID:          productID,
		LastOrderDate:      lastOrder,
		AverageDaysBetween: avgDays,
		TotalOrders:        len(orderDates),
		NextPredictedDate:  nextPredicted,
		DaysUntilDue:       int(time.Until(nextPredicted).Hours() / 24),
		DueForReorder:      time.Until(nextPredicted).Hours()/24 <= 3,
	}, nil
}

// TrackInteraction logs user interaction with reorder suggestion
func (s *ReorderService) TrackInteraction(ctx context.Context, userID int, productID int, action string, daysUntilDue int) error {
	_, err := s.db.ExecContext(ctx, `
		INSERT INTO reorder_interactions (user_id, product_id, action, days_until_due)
		VALUES ($1, $2, $3, $4)
	`, userID, productID, action, daysUntilDue)
	return err
}

// CheckDueReordersAndNotify reminds every buyer with items due in the
// next three days. Run daily by the scheduler (once across replicas).
func (s *ReorderService) CheckDueReordersAndNotify(ctx context.Context, notify *NotificationService) error {
	userIDs, err := queryIDs(ctx, s.db, `
		SELECT DISTINCT user_id FROM purchase_patterns
		WHERE next_predicted_date <= CURRENT_DATE + INTERVAL '3 days'
	`)
	if err != nil {
		return fmt.Errorf("failed to fetch users for reorder check: %w", err)
	}

	var failed int
	for _, userID := range userIDs {
		suggestions, err := s.GetReorderSuggestions(ctx, userID, 3)
		if err != nil {
			return err
		}
		if len(suggestions) == 0 {
			continue
		}
		msg := fmt.Sprintf("You have %d items due for reorder soon.", len(suggestions))
		if err := notify.CreateNotification(userID, "reorder_reminder", "Restock Alert", msg, "/app/autopilot"); err != nil {
			failed++
		}
	}
	if failed > 0 {
		return fmt.Errorf("%d of %d reorder reminders failed", failed, len(userIDs))
	}
	return nil
}
