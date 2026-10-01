package core

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"math"
	"time"

	"github.com/buyinggroup/platform/internal/logger"
)

// AvailableJob represents a delivery job available for drivers to accept
type AvailableJob struct {
	OrderID             int       `json:"order_id"`
	OrderNumber         string    `json:"order_number"`
	VendorID            int       `json:"vendor_id"`
	VendorName          string    `json:"vendor_name"`
	VendorAddress       string    `json:"vendor_address"`
	PickupAddress       string    `json:"pickup_address"`
	PickupLat           float64   `json:"pickup_lat"`
	PickupLng           float64   `json:"pickup_lng"`
	DeliveryAddress     string    `json:"delivery_address"`
	DeliveryLat         float64   `json:"delivery_lat"`
	DeliveryLng         float64   `json:"delivery_lng"`
	CustomerName        string    `json:"customer_name"`
	CustomerPhone       string    `json:"customer_phone"`
	TotalAmount         float64   `json:"total_amount"`
	DeliveryFee         float64   `json:"delivery_fee"`
	EstimatedDuration   int       `json:"estimated_duration_minutes"`
	DistanceKm          float64   `json:"distance_km"`
	PickupReadyAt       time.Time `json:"pickup_ready_at"`
	PackageCount        int       `json:"package_count"`
	SpecialInstructions string    `json:"special_instructions,omitempty"`
	CreatedAt           time.Time `json:"created_at"`
}

// GetAvailableJobs returns unassigned delivery jobs near the driver
func (s *DriverService) GetAvailableJobs(driverID int, radiusKm float64, limit int) ([]AvailableJob, error) {
	if radiusKm <= 0 {
		radiusKm = 15.0 // Default 15km radius
	}
	if limit <= 0 || limit > 50 {
		limit = 20 // Default 20 jobs
	}

	// Get driver's last known location or home base
	var driverLat, driverLng float64
	var hasLocation bool
	err := s.db.QueryRow(`
		SELECT latitude, longitude 
		FROM driver_locations 
		WHERE driver_id = $1 
		ORDER BY timestamp DESC 
		LIMIT 1
	`, driverID).Scan(&driverLat, &driverLng)

	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}
	hasLocation = err == nil && driverLat != 0 && driverLng != 0

	// Query for available jobs
	// Jobs are "available" if: status='out_for_delivery', assigned_driver_id IS NULL, created recently
	query := `
		SELECT 
			o.id,
			o.order_number,
			o.vendor_id,
			COALESCE(v.name, 'Unknown Vendor') as vendor_name,
			COALESCE(v.address, '') as vendor_address,
			COALESCE(v.address, o.delivery_address) as pickup_address,
			COALESCE(v.latitude, 0) as pickup_lat,
			COALESCE(v.longitude, 0) as pickup_lng,
			COALESCE(o.delivery_address, '') as delivery_address,
			0 as delivery_lat,
			0 as delivery_lng,
			COALESCE(u.business_name, COALESCE(u.owner_name, 'Customer')) as customer_name,
			COALESCE(u.phone, '') as customer_phone,
			o.total_amount,
			o.delivery_fee,
			30 as estimated_duration, -- Placeholder, could calculate based on distance
			0 as distance_km, -- Will calculate in Go
			COALESCE(o.scheduled_delivery_date, o.created_at + interval '1 hour') as pickup_ready_at,
			1 as package_count, -- Placeholder
			COALESCE(o.delivery_notes, '') as special_instructions,
			o.created_at
		FROM orders o
		JOIN vendors v ON o.vendor_id = v.id
		JOIN users u ON o.user_id = u.id
		WHERE o.status = 'out_for_delivery'
			AND o.assigned_driver_id IS NULL
			AND o.created_at > NOW() - INTERVAL '7 days'
		ORDER BY o.created_at DESC
		LIMIT $1
	`

	rows, err := s.db.Query(query, limit*3) // Get more to filter by distance
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var jobs []AvailableJob
	for rows.Next() {
		var job AvailableJob
		err := rows.Scan(
			&job.OrderID,
			&job.OrderNumber,
			&job.VendorID,
			&job.VendorName,
			&job.VendorAddress,
			&job.PickupAddress,
			&job.PickupLat,
			&job.PickupLng,
			&job.DeliveryAddress,
			&job.DeliveryLat,
			&job.DeliveryLng,
			&job.CustomerName,
			&job.CustomerPhone,
			&job.TotalAmount,
			&job.DeliveryFee,
			&job.EstimatedDuration,
			&job.DistanceKm,
			&job.PickupReadyAt,
			&job.PackageCount,
			&job.SpecialInstructions,
			&job.CreatedAt,
		)
		if err != nil {
			continue
		}

		// Calculate distance from driver to pickup location (only if driver has location)
		if hasLocation && job.PickupLat != 0 && job.PickupLng != 0 {
			job.DistanceKm = haversineDistance(driverLat, driverLng, job.PickupLat, job.PickupLng)

			// Filter by radius
			if job.DistanceKm > radiusKm {
				continue
			}
		}

		jobs = append(jobs, job)
		if len(jobs) >= limit {
			break
		}
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return jobs, nil
}

// AcceptJob assigns a job to a driver
func (s *DriverService) AcceptJob(ctx context.Context, driverID int, orderID int) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// Check if order is still available
	var currentStatus string
	var assignedDriverID sql.NullInt64
	err = tx.QueryRowContext(ctx, `
		SELECT status, assigned_driver_id 
		FROM orders 
		WHERE id = $1
		FOR UPDATE
	`, orderID).Scan(&currentStatus, &assignedDriverID)

	if err == sql.ErrNoRows {
		return errors.New("order not found")
	}
	if err != nil {
		return err
	}

	if currentStatus != "out_for_delivery" {
		return fmt.Errorf("order is not available for pickup (status: %s)", currentStatus)
	}

	if assignedDriverID.Valid {
		return errors.New("order already assigned to another driver")
	}

	// Assign order to driver
	_, err = tx.ExecContext(ctx, `
		UPDATE orders 
		SET assigned_driver_id = $1, updated_at = NOW()
		WHERE id = $2
	`, driverID, orderID)
	if err != nil {
		return err
	}

	// Log the acceptance
	startTime := time.Now()
	_, err = tx.ExecContext(ctx, `
		INSERT INTO driver_job_responses (driver_id, order_id, action, response_time_seconds)
		VALUES ($1, $2, 'accept', $3)
	`, driverID, orderID, int(time.Since(startTime).Seconds()))
	if err != nil {
		// Log but don't fail the transaction
		logger.Get().Warn("driver job acceptance not logged", "error", err)
	}

	return tx.Commit()
}

// DeclineJob logs that a driver declined a job
func (s *DriverService) DeclineJob(ctx context.Context, driverID int, orderID int, reason string) error {
	_, err := s.db.ExecContext(ctx, `
		INSERT INTO driver_job_responses (driver_id, order_id, action, reason)
		VALUES ($1, $2, 'decline', $3)
	`, driverID, orderID, reason)

	return err
}

// haversineDistance calculates the distance between two points on Earth in kilometers
func haversineDistance(lat1, lon1, lat2, lon2 float64) float64 {
	const R = 6371.0 // Earth's radius in kilometers

	lat1Rad := lat1 * math.Pi / 180
	lat2Rad := lat2 * math.Pi / 180
	deltaLat := (lat2 - lat1) * math.Pi / 180
	deltaLon := (lon2 - lon1) * math.Pi / 180

	a := math.Sin(deltaLat/2)*math.Sin(deltaLat/2) +
		math.Cos(lat1Rad)*math.Cos(lat2Rad)*
			math.Sin(deltaLon/2)*math.Sin(deltaLon/2)
	c := 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))

	return R * c
}
