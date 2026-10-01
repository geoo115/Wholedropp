package core

import (
	"context"
	"database/sql"
	"time"
)

// EarningsReport represents a summary of driver earnings
type EarningsReport struct {
	ThisWeek        float64        `json:"this_week"`
	LastWeek        float64        `json:"last_week"`
	ThisMonth       float64        `json:"this_month"`
	LastMonth       float64        `json:"last_month"`
	AllTime         float64        `json:"all_time"`
	WeeklyBreakdown []DailyEarning `json:"weekly_breakdown"`
}

// DailyEarning represents earnings for a single day
type DailyEarning struct {
	Date          string  `json:"date"`
	Amount        float64 `json:"amount"`
	DeliveryCount int     `json:"delivery_count"`
}

// PerformanceStats represents driver performance metrics
type PerformanceStats struct {
	AverageRating       float64 `json:"average_rating"`
	TotalRatings        int     `json:"total_ratings"`
	TotalDeliveries     int     `json:"total_deliveries"`
	OnTimeRate          float64 `json:"on_time_rate"`
	CompletionRate      float64 `json:"completion_rate"`
	AverageDeliveryTime int     `json:"average_delivery_time_minutes"`
	ThisMonthDeliveries int     `json:"this_month_deliveries"`
	Ranking             string  `json:"ranking"` // e.g. "Top 15%"
}

// GetEarnings returns earning summary for a driver
func (s *DriverService) GetEarnings(driverID int, period string) (*EarningsReport, error) {
	report := &EarningsReport{}

	// Current week earnings
	err := s.db.QueryRow(`
		SELECT COALESCE(SUM(amount), 0)
		FROM driver_earnings
		WHERE driver_id = $1
			AND created_at >= date_trunc('week', CURRENT_DATE)
	`, driverID).Scan(&report.ThisWeek)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}

	// Last week earnings
	err = s.db.QueryRow(`
		SELECT COALESCE(SUM(amount), 0)
		FROM driver_earnings
		WHERE driver_id = $1
			AND created_at >= date_trunc('week', CURRENT_DATE - INTERVAL '1 week')
			AND created_at < date_trunc('week', CURRENT_DATE)
	`, driverID).Scan(&report.LastWeek)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}

	// This month earnings
	err = s.db.QueryRow(`
		SELECT COALESCE(SUM(amount), 0)
		FROM driver_earnings
		WHERE driver_id = $1
			AND created_at >= date_trunc('month', CURRENT_DATE)
	`, driverID).Scan(&report.ThisMonth)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}

	// Last month earnings
	err = s.db.QueryRow(`
		SELECT COALESCE(SUM(amount), 0)
		FROM driver_earnings
		WHERE driver_id = $1
			AND created_at >= date_trunc('month', CURRENT_DATE - INTERVAL '1 month')
			AND created_at < date_trunc('month', CURRENT_DATE)
	`, driverID).Scan(&report.LastMonth)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}

	// All time earnings
	err = s.db.QueryRow(`
		SELECT COALESCE(SUM(amount), 0)
		FROM driver_earnings
		WHERE driver_id = $1
	`, driverID).Scan(&report.AllTime)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}

	// Weekly breakdown (last 7 days)
	rows, err := s.db.Query(`
		SELECT 
			DATE(created_at) as date,
			COALESCE(SUM(amount), 0) as amount,
			COUNT(DISTINCT order_id) as delivery_count
		FROM driver_earnings
		WHERE driver_id = $1
			AND created_at >= CURRENT_DATE - INTERVAL '7 days'
		GROUP BY DATE(created_at)
		ORDER BY date DESC
	`, driverID)
	if err != nil {
		return report, nil // Return what we have so far
	}
	defer rows.Close()

	for rows.Next() {
		var earning DailyEarning
		var date time.Time
		err := rows.Scan(&date, &earning.Amount, &earning.DeliveryCount)
		if err != nil {
			continue
		}
		earning.Date = date.Format("2006-01-02")
		report.WeeklyBreakdown = append(report.WeeklyBreakdown, earning)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return report, nil
}

// GetPerformanceStats returns performance metrics for a driver
func (s *DriverService) GetPerformanceStats(ctx context.Context, driverID int) (*PerformanceStats, error) {
	stats := &PerformanceStats{}

	// Average rating
	err := s.db.QueryRowContext(ctx, `
		SELECT 
			COALESCE(AVG(rating), 0.0),
			COUNT(*)
		FROM driver_ratings
		WHERE driver_id = $1
	`, driverID).Scan(&stats.AverageRating, &stats.TotalRatings)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}

	// Total deliveries
	err = s.db.QueryRowContext(ctx, `
		SELECT COUNT(*)
		FROM orders
		WHERE assigned_driver_id = $1 AND status = 'delivered'
	`, driverID).Scan(&stats.TotalDeliveries)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}

	// On-time delivery rate
	var onTime, total int
	err = s.db.QueryRowContext(ctx, `
		SELECT 
			COUNT(CASE WHEN actual_delivery_date <= expected_delivery_date THEN 1 END) as on_time,
			COUNT(*) as total
		FROM orders
		WHERE assigned_driver_id = $1 
			AND status = 'delivered'
			AND actual_delivery_date IS NOT NULL
			AND expected_delivery_date IS NOT NULL
	`, driverID).Scan(&onTime, &total)
	if err == nil && total > 0 {
		stats.OnTimeRate = float64(onTime) / float64(total) * 100
	}

	// Completion rate (completed vs assigned)
	var completed, assigned int
	err = s.db.QueryRowContext(ctx, `
		SELECT 
			COUNT(CASE WHEN status = 'delivered' THEN 1 END) as completed,
			COUNT(*) as assigned
		FROM orders
		WHERE assigned_driver_id = $1
	`, driverID).Scan(&completed, &assigned)
	if err == nil && assigned > 0 {
		stats.CompletionRate = float64(completed) / float64(assigned) * 100
	}

	// Deliveries this month
	err = s.db.QueryRowContext(ctx, `
		SELECT COUNT(*)
		FROM orders
		WHERE assigned_driver_id = $1 
			AND status = 'delivered'
			AND actual_delivery_date >= date_trunc('month', CURRENT_DATE)
	`, driverID).Scan(&stats.ThisMonthDeliveries)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}

	// Calculate ranking (simplified - top X%)
	if stats.AverageRating >= 4.8 {
		stats.Ranking = "Top 5%"
	} else if stats.AverageRating >= 4.5 {
		stats.Ranking = "Top 15%"
	} else if stats.AverageRating >= 4.0 {
		stats.Ranking = "Top 30%"
	} else {
		stats.Ranking = "Average"
	}

	return stats, nil
}
