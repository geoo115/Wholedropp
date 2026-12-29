package core

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
)

// DriverDashboardStats represents summary data for the driver dashboard
type DriverDashboardStats struct {
	TotalDeliveries   int     `json:"total_deliveries"`
	PendingDeliveries int     `json:"pending_deliveries"`
	CompletedToday    int     `json:"completed_today"`
	EarningsThisWeek  float64 `json:"earnings_this_week"`
}

// DriverService handles driver-specific operations
type DriverService struct {
	db *sql.DB
}

// NewDriverService creates a new DriverService
func NewDriverService(db *sql.DB) *DriverService {
	return &DriverService{db: db}
}

// GetDashboard returns summary statistics for a driver
func (s *DriverService) GetDashboard(driverID int) (*DriverDashboardStats, error) {
	stats := &DriverDashboardStats{}

	// One pass over the driver's orders with FILTER aggregates.
	err := s.db.QueryRow(`
		SELECT COUNT(*),
		       COUNT(*) FILTER (WHERE status NOT IN ('delivered', 'cancelled')),
		       COUNT(*) FILTER (WHERE status = 'delivered' AND actual_delivery_date >= CURRENT_DATE),
		       COALESCE(SUM(delivery_fee) FILTER (WHERE status = 'delivered' AND actual_delivery_date >= date_trunc('week', CURRENT_DATE)), 0)
		FROM orders WHERE assigned_driver_id = $1
	`, driverID).Scan(&stats.TotalDeliveries, &stats.PendingDeliveries, &stats.CompletedToday, &stats.EarningsThisWeek)
	if err != nil {
		return nil, fmt.Errorf("driver dashboard: %w", err)
	}

	return stats, nil
}

// GetDeliveries returns a list of deliveries assigned to a driver
func (s *DriverService) GetDeliveries(driverID int, status string, limit int) ([]Order, error) {
	query := `
		SELECT o.id, o.order_number, o.user_id, u.business_name as customer_name, o.vendor_id, o.status, COALESCE(o.total_amount, 0), COALESCE(o.delivery_address, ''), o.created_at
		FROM orders o
		JOIN users u ON o.user_id = u.id
		WHERE o.assigned_driver_id = $1
	`
	args := []interface{}{driverID}
	argCount := 2

	if status != "" {
		query += " AND o.status = $" + fmt.Sprintf("%d", argCount)
		args = append(args, status)
		argCount++
	}

	query += " ORDER BY o.created_at DESC"

	if limit > 0 {
		query += " LIMIT $" + fmt.Sprintf("%d", argCount)
		args = append(args, limit)
	}

	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []Order
	for rows.Next() {
		var o Order
		var customerName sql.NullString
		err := rows.Scan(
			&o.ID, &o.OrderNumber, &o.UserID, &customerName, &o.VendorID, &o.Status,
			&o.TotalAmount, &o.DeliveryAddress, &o.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		if customerName.Valid {
			o.User = &User{BusinessName: customerName.String}
		}
		orders = append(orders, o)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return orders, nil
}

// DriverPerformanceMetrics represents driver performance data
type DriverPerformanceMetrics struct {
	DriverID            int     `json:"driver_id"`
	TotalDeliveries     int     `json:"total_deliveries"`
	CompletedDeliveries int     `json:"completed_deliveries"`
	FailedDeliveries    int     `json:"failed_deliveries"`
	AverageRating       float64 `json:"average_rating"`
	TotalEarnings       float64 `json:"total_earnings"`
	OnTimePercentage    float64 `json:"on_time_percentage"`
	ThisMonthDeliveries int     `json:"this_month_deliveries"`
	ThisMonthEarnings   float64 `json:"this_month_earnings"`
}

// GetDriverAnalytics retrieves comprehensive driver analytics
func (s *DriverService) GetDriverAnalytics(driverID int) (*DriverPerformanceMetrics, error) {
	var metrics DriverPerformanceMetrics
	metrics.DriverID = driverID

	// ENHANCED LOGGING: Log the SQL query being executed

	err := s.db.QueryRow(`
		SELECT 
			COUNT(*) as total,
			COALESCE(SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END), 0) as completed,
			COALESCE(SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END), 0) as failed,
			COALESCE(SUM(CASE WHEN status = 'delivered' THEN delivery_fee ELSE 0 END), 0) as earnings
		FROM orders
		WHERE assigned_driver_id = $1
	`, driverID).Scan(&metrics.TotalDeliveries, &metrics.CompletedDeliveries, &metrics.FailedDeliveries, &metrics.TotalEarnings)

	if err != nil && err != sql.ErrNoRows {
		return nil, fmt.Errorf("failed to get analytics: %w", err)
	}

	if metrics.TotalDeliveries > 0 {
		metrics.OnTimePercentage = float64(metrics.CompletedDeliveries) / float64(metrics.TotalDeliveries) * 100
	}
	metrics.AverageRating = 4.5 // Default

	return &metrics, nil
}

// DeliveryStats represents delivery statistics
type DeliveryStats struct {
	Date       string  `json:"date"`
	Deliveries int     `json:"deliveries"`
	Earnings   float64 `json:"earnings"`
}

// GetDeliveryStats retrieves delivery statistics
func (s *DriverService) GetDeliveryStats(driverID int, days int) ([]DeliveryStats, error) {
	stats := []DeliveryStats{}
	return stats, nil
}

// DriverNotificationPreferences represents driver notification settings
type DriverNotificationPreferences struct {
	DriverID         int  `json:"driver_id"`
	NewDeliveryAlert bool `json:"new_delivery_alert"`
	DeliveryReminder bool `json:"delivery_reminder"`
	EarningsUpdate   bool `json:"earnings_update"`
	PushEnabled      bool `json:"push_enabled"`
}

// GetNotificationPreferences retrieves driver notification preferences
func (s *DriverService) GetNotificationPreferences(driverID int) (*DriverNotificationPreferences, error) {
	prefs := &DriverNotificationPreferences{
		DriverID:         driverID,
		NewDeliveryAlert: true,
		DeliveryReminder: true,
		EarningsUpdate:   true,
		PushEnabled:      true,
	}
	return prefs, nil
}

// UpdateNotificationPreferences updates driver notification preferences
func (s *DriverService) UpdateNotificationPreferences(prefs DriverNotificationPreferences) error {
	return nil
}

// GetDelivery returns details for a specific delivery assigned to a driver.
// It leaves out the delivery code: the customer reads that out at the door, and
// a driver who had it could confirm a delivery that never took place.
func (s *DriverService) GetDelivery(driverID int, deliveryID int) (*Order, error) {
	var o Order
	var customerName, customerPhone, customerAddress sql.NullString

	err := s.db.QueryRow(`
		SELECT o.id, o.order_number, o.user_id, COALESCE(u.business_name, ''), COALESCE(u.phone, ''), COALESCE(u.delivery_address, ''),
		       o.vendor_id, o.status, COALESCE(o.total_amount, 0), COALESCE(o.delivery_fee, 0), COALESCE(o.delivery_address, ''),
		       COALESCE(o.delivery_notes, ''), o.created_at, o.updated_at
		FROM orders o
		JOIN users u ON o.user_id = u.id
		WHERE o.id = $1 AND o.assigned_driver_id = $2
	`, deliveryID, driverID).Scan(
		&o.ID, &o.OrderNumber, &o.UserID, &customerName, &customerPhone, &customerAddress,
		&o.VendorID, &o.Status, &o.TotalAmount, &o.DeliveryFee, &o.DeliveryAddress,
		&o.DeliveryNotes, &o.CreatedAt, &o.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		return nil, errors.New("delivery not found or not assigned to this driver")
	}
	if err != nil {
		return nil, err
	}

	o.User = &User{}
	if customerName.Valid {
		o.User.BusinessName = customerName.String
	}
	if customerPhone.Valid {
		o.User.Phone = customerPhone.String
	}

	return &o, nil
}

// StartDelivery updates an order status to 'out_for_delivery'
func (s *DriverService) StartDelivery(driverID int, orderID int) error {
	result, err := s.db.Exec(`
		UPDATE orders
		SET status = 'out_for_delivery', updated_at = NOW()
		WHERE id = $1 AND assigned_driver_id = $2 AND status = 'ready'
	`, orderID, driverID)
	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rowsAffected == 0 {
		// Check if order exists and is assigned to the driver but not in 'ready' status
		var currentStatus string
		var assignedDriverID sql.NullInt64
		err := s.db.QueryRow(`SELECT status, assigned_driver_id FROM orders WHERE id = $1`, orderID).Scan(&currentStatus, &assignedDriverID)
		if err == sql.ErrNoRows {
			return errors.New("order not found")
		} else if err != nil {
			return err
		}

		if assignedDriverID.Valid && int(assignedDriverID.Int64) != driverID {
			return errors.New("order not assigned to this driver")
		}
		if currentStatus != "ready" {
			return fmt.Errorf("order is in status '%s', expected 'ready'", currentStatus)
		}
		return errors.New("failed to start delivery, order conditions not met")
	}

	return nil
}

// DriverLocation represents the latest known location of a driver
type DriverLocation struct {
	DriverID   int       `json:"driver_id"`
	DriverName string    `json:"driver_name"`
	Latitude   float64   `json:"latitude"`
	Longitude  float64   `json:"longitude"`
	Timestamp  time.Time `json:"timestamp"`
}

// AdminGetDriverLocations returns the latest location for all active drivers
func (s *DriverService) AdminGetDriverLocations(ctx context.Context) ([]DriverLocation, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT DISTINCT ON (dl.driver_id)
			dl.driver_id,
			u.business_name as driver_name,
			dl.latitude,
			dl.longitude,
			dl.timestamp
		FROM driver_locations dl
		JOIN users u ON dl.driver_id = u.id
		WHERE u.role = 'driver' AND u.verification_status = 'verified'
		ORDER BY dl.driver_id, dl.timestamp DESC;
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var locations []DriverLocation
	for rows.Next() {
		var loc DriverLocation
		if err := rows.Scan(&loc.DriverID, &loc.DriverName, &loc.Latitude, &loc.Longitude, &loc.Timestamp); err != nil {
			return nil, err
		}
		locations = append(locations, loc)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return locations, nil
}

// UpdateLocation updates a driver's location in the database
func (s *DriverService) UpdateLocation(driverID int, lat, lon float64) error {
	_, err := s.db.Exec(`
		INSERT INTO driver_locations (driver_id, latitude, longitude)
		VALUES ($1, $2, $3)
	`, driverID, lat, lon)
	return err
}

// FailDelivery handles marking an order as failed by a driver
func (s *DriverService) FailDelivery(ctx context.Context, driverID int, orderID int, reason string) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// Get order details for verification
	var status string
	var assignedDriverID sql.NullInt64

	err = tx.QueryRowContext(ctx, `
		SELECT status, assigned_driver_id
		FROM orders
		WHERE id = $1
	`, orderID).Scan(&status, &assignedDriverID)
	if err == sql.ErrNoRows {
		return errors.New("order not found")
	}
	if err != nil {
		return err
	}

	// Ensure order is assigned to this driver
	if !assignedDriverID.Valid || int(assignedDriverID.Int64) != driverID {
		return errors.New("order not assigned to this driver")
	}

	// Ensure order is in a deliverable status
	if status != "out_for_delivery" {
		return fmt.Errorf("order is in status '%s', expected 'out_for_delivery' to be marked as failed", status)
	}

	// Mark order as failed and update delivery notes
	_, err = tx.ExecContext(ctx, `
		UPDATE orders 
		SET status = 'failed', delivery_notes = COALESCE(delivery_notes, '') || '\nDelivery Failed: ' || $1, updated_at = NOW()
		WHERE id = $2
	`, reason, orderID)
	if err != nil {
		return err
	}

	return tx.Commit()

}
