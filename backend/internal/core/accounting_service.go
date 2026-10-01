package core

import (
	"database/sql"
	"fmt"
	"time"
)

// Expense represents a business expense
type Expense struct {
	ID                int       `json:"id"`
	UserID            int       `json:"user_id"`
	VendorID          *int      `json:"vendor_id,omitempty"`
	Category          string    `json:"category"`
	Amount            float64   `json:"amount"`
	Description       string    `json:"description"`
	Date              time.Time `json:"date"`
	ReceiptURL        string    `json:"receipt_url"`
	IsRecurring       bool      `json:"is_recurring"`
	RecurringInterval string    `json:"recurring_interval"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}

// AccountingService handles accounting operations
type AccountingService struct {
	db *sql.DB
}

// NewAccountingService creates a new accounting service
func NewAccountingService(db *sql.DB) *AccountingService {
	return &AccountingService{db: db}
}

// DashboardData represents the accounting dashboard summary
type DashboardData struct {
	Revenue  RevenueData `json:"revenue"`
	Expenses ExpenseData `json:"expenses"`
	Profit   ProfitData  `json:"profit"`
	Orders   OrderData   `json:"orders"`
}

type RevenueData struct {
	Total   float64          `json:"total"`
	Trend   float64          `json:"trend"`
	ByMonth []MonthlyRevenue `json:"by_month"`
}

type MonthlyRevenue struct {
	Month  string  `json:"month"`
	Amount float64 `json:"amount"`
}

type ExpenseData struct {
	Total      float64           `json:"total"`
	Trend      float64           `json:"trend"`
	ByCategory []CategoryExpense `json:"by_category"`
}

type CategoryExpense struct {
	Category string  `json:"category"`
	Amount   float64 `json:"amount"`
}

type ProfitData struct {
	Net    float64 `json:"net"`
	Margin float64 `json:"margin"`
	Trend  float64 `json:"trend"`
}

type OrderData struct {
	Count        int     `json:"count"`
	AverageValue float64 `json:"average_value"`
}

// GetDashboard returns accounting dashboard summary
func (s *AccountingService) GetDashboard(userID int, period string) (*DashboardData, error) {
	// Initialize dashboard data
	dashboard := &DashboardData{
		Orders: OrderData{},
		Revenue: RevenueData{
			ByMonth: []MonthlyRevenue{},
		},
		Expenses: ExpenseData{
			ByCategory: []CategoryExpense{},
		},
		Profit: ProfitData{},
	}

	// Calculate Revenue (Total order total from paid orders)
	var revenue RevenueData
	err := s.db.QueryRow(`
		SELECT COALESCE(SUM(total_amount), 0)
		FROM orders 
		WHERE user_id = $1 AND status != 'cancelled'
	`, userID).Scan(&revenue.Total)
	if err != nil {
		return nil, err
	}

	// Calculate Order Count and Average Value
	err = s.db.QueryRow(`
		SELECT COUNT(*), COALESCE(AVG(total_amount), 0)
		FROM orders 
		WHERE user_id = $1 AND status != 'cancelled'
	`, userID).Scan(&dashboard.Orders.Count, &dashboard.Orders.AverageValue)
	if err != nil {
		return nil, err
	}

	// Calculate Expenses (Total from expenses table)
	// Handle case where expenses table may not exist
	err = s.db.QueryRow(`
		SELECT COALESCE(SUM(amount), 0)
		FROM expenses 
		WHERE user_id = $1
	`, userID).Scan(&dashboard.Expenses.Total)
	if err != nil {
		// If table doesn't exist or any error, default to 0
		dashboard.Expenses.Total = 0
	}

	// Calculate Profit (Revenue - Expenses) - Simplified for now
	dashboard.Profit.Net = revenue.Total - dashboard.Expenses.Total
	if revenue.Total > 0 {
		dashboard.Profit.Margin = (dashboard.Profit.Net / revenue.Total) * 100
	}

	// Populate Monthly Revenue (Graph Data) - last 6 months
	rows, err := s.db.Query(`
		SELECT TO_CHAR(created_at, 'Mon') as month, SUM(total_amount) as amount
		FROM orders
		WHERE user_id = $1 AND status != 'cancelled' AND created_at > NOW() - INTERVAL '6 months'
		GROUP BY TO_CHAR(created_at, 'Mon'), DATE_TRUNC('month', created_at)
		ORDER BY DATE_TRUNC('month', created_at)
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("monthly revenue: %w", err)
	}
	defer rows.Close()
	for rows.Next() {
		var mr MonthlyRevenue
		if err := rows.Scan(&mr.Month, &mr.Amount); err != nil {
			return nil, err
		}
		revenue.ByMonth = append(revenue.ByMonth, mr)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// Default empty slice if no data
	if revenue.ByMonth == nil {
		revenue.ByMonth = []MonthlyRevenue{}
	}

	// Populate Expenses by Category
	rows, err = s.db.Query(`
		SELECT category, SUM(amount) as amount
		FROM expenses
		WHERE user_id = $1
		GROUP BY category
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("expenses by category: %w", err)
	}
	defer rows.Close()
	for rows.Next() {
		var ce CategoryExpense
		if err := rows.Scan(&ce.Category, &ce.Amount); err != nil {
			return nil, err
		}
		dashboard.Expenses.ByCategory = append(dashboard.Expenses.ByCategory, ce)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// Default empty slice if no data
	if dashboard.Expenses.ByCategory == nil {
		dashboard.Expenses.ByCategory = []CategoryExpense{}
	}

	dashboard.Revenue = revenue
	return dashboard, nil
}

// CreateExpense creates a new expense
func (s *AccountingService) CreateExpense(expense *Expense) error {
	query := `
		INSERT INTO expenses (user_id, vendor_id, category, amount, description, date, receipt_url, is_recurring, recurring_interval, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
		RETURNING id
	`
	return s.db.QueryRow(query, expense.UserID, expense.VendorID, expense.Category, expense.Amount, expense.Description, expense.Date, expense.ReceiptURL, expense.IsRecurring, expense.RecurringInterval).Scan(&expense.ID)
}

// GetExpenses returns expenses for a user with optional filters
func (s *AccountingService) GetExpenses(userID int, category string, startDate, endDate *time.Time, limit int) ([]Expense, error) {
	query := `
		SELECT id, user_id, vendor_id, category, amount, description, date, receipt_url, is_recurring, recurring_interval, created_at, updated_at
		FROM expenses
		WHERE user_id = $1
	`
	args := []interface{}{userID}
	argIdx := 2

	if category != "" {
		query += fmt.Sprintf(" AND category = $%d", argIdx)
		args = append(args, category)
		argIdx++
	}

	if startDate != nil {
		query += fmt.Sprintf(" AND date >= $%d", argIdx)
		args = append(args, *startDate)
		argIdx++
	}

	if endDate != nil {
		query += fmt.Sprintf(" AND date <= $%d", argIdx)
		args = append(args, *endDate)
		argIdx++
	}

	query += " ORDER BY date DESC"

	if limit > 0 {
		query += fmt.Sprintf(" LIMIT $%d", argIdx)
		args = append(args, limit)
	}

	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var expenses []Expense
	for rows.Next() {
		var e Expense
		var receiptURL sql.NullString
		var vendorID sql.NullInt64

		err := rows.Scan(
			&e.ID, &e.UserID, &vendorID, &e.Category, &e.Amount, &e.Description, &e.Date,
			&receiptURL, &e.IsRecurring, &e.RecurringInterval, &e.CreatedAt, &e.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		if receiptURL.Valid {
			e.ReceiptURL = receiptURL.String
		}
		if vendorID.Valid {
			id := int(vendorID.Int64)
			e.VendorID = &id
		}
		expenses = append(expenses, e)
	}
	return expenses, rows.Err()
}

// GetExpense returns a single expense by ID
func (s *AccountingService) GetExpense(expenseID, userID int) (*Expense, error) {
	var expense Expense
	query := `SELECT id, user_id, category, amount, description, date, receipt_url, is_recurring, recurring_interval, created_at, updated_at 
			  FROM expenses WHERE id = $1 AND user_id = $2`

	err := s.db.QueryRow(query, expenseID, userID).Scan(
		&expense.ID, &expense.UserID, &expense.Category, &expense.Amount, &expense.Description,
		&expense.Date, &expense.ReceiptURL, &expense.IsRecurring, &expense.RecurringInterval,
		&expense.CreatedAt, &expense.UpdatedAt,
	)
	return &expense, err
}

// UpdateExpense updates an expense
func (s *AccountingService) UpdateExpense(expense *Expense) error {
	query := `
		UPDATE expenses 
		SET category = $1, amount = $2, description = $3, date = $4, receipt_url = $5, 
		    is_recurring = $6, recurring_interval = $7, updated_at = NOW()
		WHERE id = $8 AND user_id = $9
	`
	_, err := s.db.Exec(query, expense.Category, expense.Amount, expense.Description, expense.Date,
		expense.ReceiptURL, expense.IsRecurring, expense.RecurringInterval, expense.ID, expense.UserID)
	return err
}

// DeleteExpense deletes an expense
func (s *AccountingService) DeleteExpense(expenseID, userID int) error {
	_, err := s.db.Exec("DELETE FROM expenses WHERE id = $1 AND user_id = $2", expenseID, userID)
	return err
}

// GetProfitLoss generates a profit & loss statement
func (s *AccountingService) GetProfitLoss(userID int, startDate, endDate time.Time) (map[string]interface{}, error) {
	// 1. Calculate Total Revenue (Sales)
	var totalRevenue float64
	err := s.db.QueryRow(`
		SELECT COALESCE(SUM(total_amount), 0)
		FROM orders
		WHERE user_id = $1 AND status != 'cancelled' AND created_at BETWEEN $2 AND $3
	`, userID, startDate, endDate).Scan(&totalRevenue)
	if err != nil {
		return nil, err
	}

	// 2. Calculate Total Expenses
	var totalExpenses float64
	err = s.db.QueryRow(`
		SELECT COALESCE(SUM(amount), 0)
		FROM expenses
		WHERE user_id = $1 AND date BETWEEN $2 AND $3
	`, userID, startDate, endDate).Scan(&totalExpenses)
	if err != nil {
		// Log error but continue (table might not exist)
		totalExpenses = 0
	}

	// 3. Get Expense Breakdown by Category
	var categoryExpenses []CategoryExpense
	rows, err := s.db.Query(`
		SELECT category, SUM(amount)
		FROM expenses
		WHERE user_id = $1 AND date BETWEEN $2 AND $3
		GROUP BY category
	`, userID, startDate, endDate)

	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var ce CategoryExpense
			if err := rows.Scan(&ce.Category, &ce.Amount); err == nil {
				categoryExpenses = append(categoryExpenses, ce)
			}
		}
		if err := rows.Err(); err != nil {
			return nil, err
		}
	} else {
		categoryExpenses = []CategoryExpense{}
	}

	// 4. Calculate Profit
	grossProfit := totalRevenue
	netProfit := grossProfit - totalExpenses
	margin := 0.0
	if totalRevenue > 0 {
		margin = (netProfit / totalRevenue) * 100
	}

	return map[string]interface{}{
		"period": map[string]interface{}{
			"start": startDate,
			"end":   endDate,
		},
		"revenue": map[string]interface{}{
			"total": totalRevenue,
		},
		"expenses": map[string]interface{}{
			"total":       totalExpenses,
			"by_category": categoryExpenses,
		},
		"profit": map[string]interface{}{
			"gross":  grossProfit, // For this simple model, assume COGS is part of expense or revenue is gross
			"net":    netProfit,
			"margin": margin,
		},
	}, nil
}

// PlatformRevenueStats represents admin revenue dashboard data
type PlatformRevenueStats struct {
	GMV                float64            `json:"gmv"`
	CommissionEarned   float64            `json:"commission_earned"`
	PendingPayouts     float64            `json:"pending_payouts"`
	CommissionByVendor []VendorCommission `json:"commission_by_vendor"`
}

type VendorCommission struct {
	VendorID   int     `json:"vendor_id"`
	VendorName string  `json:"vendor_name"`
	Commission float64 `json:"commission"`
}

// GetPlatformRevenueStats returns revenue stats for admin
func (s *AccountingService) GetPlatformRevenueStats() (*PlatformRevenueStats, error) {
	stats := &PlatformRevenueStats{
		CommissionByVendor: []VendorCommission{},
	}

	// 1. GMV and Commission Earned (All time from delivered orders)
	err := s.db.QueryRow(`
		SELECT COALESCE(SUM(total_amount), 0), COALESCE(SUM(platform_fee), 0)
		FROM orders
		WHERE status = 'delivered'
	`).Scan(&stats.GMV, &stats.CommissionEarned)
	if err != nil {
		return nil, err
	}

	// 2. Pending Payouts (Vendor Balance + Pending Payout Requests)
	// Owed to vendors = balances not yet requested + requested but unpaid.
	var vendorBalances float64
	s.db.QueryRow(`SELECT COALESCE(SUM(balance), 0) FROM vendors`).Scan(&vendorBalances)

	var pendingRequests float64
	s.db.QueryRow(`SELECT COALESCE(SUM(amount), 0) FROM vendor_payouts WHERE status = 'pending'`).Scan(&pendingRequests)

	stats.PendingPayouts = vendorBalances + pendingRequests

	// 3. Commission by Vendor (Top 10)
	rows, err := s.db.Query(`
		SELECT v.id, v.name, COALESCE(SUM(o.platform_fee), 0) as commission
		FROM vendors v
		JOIN orders o ON v.id = o.vendor_id
		WHERE o.status = 'delivered'
		GROUP BY v.id, v.name
		ORDER BY commission DESC
		LIMIT 10
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var vc VendorCommission
		if err := rows.Scan(&vc.VendorID, &vc.VendorName, &vc.Commission); err == nil {
			stats.CommissionByVendor = append(stats.CommissionByVendor, vc)
		}
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return stats, nil
}
