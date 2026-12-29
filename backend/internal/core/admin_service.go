package core

import (
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/buyinggroup/platform/internal/logger"
	"golang.org/x/crypto/bcrypt"
)

// AdminService handles admin-specific operations
type AdminService struct {
	db *sql.DB
	// invalidateSession drops a user's cached session after an admin
	// changes their role or status, so the change applies on the next
	// request instead of after the cache TTL.
	invalidateSession func(userID int)
}

// NewAdminService creates a new AdminService
func NewAdminService(db *sql.DB) *AdminService {
	return &AdminService{db: db, invalidateSession: func(int) {}}
}

// SetSessionInvalidator wires the auth session cache into admin updates.
func (s *AdminService) SetSessionInvalidator(fn func(userID int)) {
	s.invalidateSession = fn
}

// UserDetail represents detailed user information for admin view
type UserDetail struct {
	ID                 int        `json:"id"`
	Email              string     `json:"email"`
	Phone              string     `json:"phone"`
	BusinessName       string     `json:"business_name"`
	OwnerName          string     `json:"owner_name"`
	Role               string     `json:"role"`
	VerificationStatus string     `json:"verification_status"`
	CreditLimit        float64    `json:"credit_limit"`
	CreditUsed         float64    `json:"credit_used"`
	CreditAvailable    float64    `json:"credit_available"`
	IsAdmin            bool       `json:"is_admin"`
	DeliveryAddress    string     `json:"delivery_address"`
	CreatedAt          time.Time  `json:"created_at"`
	UpdatedAt          time.Time  `json:"updated_at"`
	LastLoginAt        *time.Time `json:"last_login_at,omitempty"`

	// Statistics
	TotalOrders       int     `json:"total_orders"`
	TotalSpent        float64 `json:"total_spent"`
	AverageOrderValue float64 `json:"average_order_value"`
}

// UpdateUserRequest represents the request to update user details
type UpdateUserRequest struct {
	BusinessName       *string `json:"business_name,omitempty"`
	OwnerName          *string `json:"owner_name,omitempty"`
	Phone              *string `json:"phone,omitempty"`
	DeliveryAddress    *string `json:"delivery_address,omitempty"`
	VerificationStatus *string `json:"verification_status,omitempty"`
	Role               *string `json:"role,omitempty"`
}

// GetUserDetail retrieves detailed information about a user
func (s *AdminService) GetUserDetail(userID int) (*UserDetail, error) {
	var user UserDetail

	err := s.db.QueryRow(`
		SELECT 
			id, email, COALESCE(phone, ''), COALESCE(business_name, ''), COALESCE(owner_name, ''), role, 
			COALESCE(verification_status, 'pending'), credit_limit, credit_used, 
			(credit_limit - credit_used) as credit_available,
			is_admin, COALESCE(delivery_address, ''), created_at, updated_at, last_login_at
		FROM users
		WHERE id = $1
	`, userID).Scan(
		&user.ID, &user.Email, &user.Phone, &user.BusinessName, &user.OwnerName,
		&user.Role, &user.VerificationStatus, &user.CreditLimit, &user.CreditUsed,
		&user.CreditAvailable, &user.IsAdmin, &user.DeliveryAddress,
		&user.CreatedAt, &user.UpdatedAt, &user.LastLoginAt,
	)

	if err == sql.ErrNoRows {
		return nil, errors.New("user not found")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get user detail: %w", err)
	}

	// Get user statistics
	err = s.db.QueryRow(`
		SELECT 
			COUNT(*) as total_orders,
			COALESCE(SUM(total_amount), 0) as total_spent,
			COALESCE(AVG(total_amount), 0) as average_order_value
		FROM orders
		WHERE user_id = $1
	`, userID).Scan(&user.TotalOrders, &user.TotalSpent, &user.AverageOrderValue)

	if err != nil && err != sql.ErrNoRows {
		// Log error but don't fail the request
		logger.Get().Warn("admin stats: user statistics", "error", err)
	}

	return &user, nil
}

// UpdateUser updates user details
func (s *AdminService) UpdateUser(userID int, req UpdateUserRequest) error {
	query := "UPDATE users SET updated_at = NOW()"
	args := []interface{}{}
	argCount := 1

	if req.BusinessName != nil {
		argCount++
		query += fmt.Sprintf(", business_name = $%d", argCount)
		args = append(args, *req.BusinessName)
	}

	if req.OwnerName != nil {
		argCount++
		query += fmt.Sprintf(", owner_name = $%d", argCount)
		args = append(args, *req.OwnerName)
	}

	if req.Phone != nil {
		argCount++
		query += fmt.Sprintf(", phone = $%d", argCount)
		args = append(args, *req.Phone)
	}

	if req.DeliveryAddress != nil {
		argCount++
		query += fmt.Sprintf(", delivery_address = $%d", argCount)
		args = append(args, *req.DeliveryAddress)
	}

	if req.VerificationStatus != nil {
		argCount++
		query += fmt.Sprintf(", verification_status = $%d", argCount)
		args = append(args, *req.VerificationStatus)
	}

	if req.Role != nil {
		argCount++
		query += fmt.Sprintf(", role = $%d", argCount)
		args = append(args, *req.Role)
	}

	query += " WHERE id = $1"
	args = append([]interface{}{userID}, args...)

	result, err := s.db.Exec(query, args...)
	if err != nil {
		return fmt.Errorf("failed to update user: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("user not found")
	}

	s.invalidateSession(userID)
	return nil
}

// UpdateUserStatus updates a user's verification status
func (s *AdminService) UpdateUserStatus(userID int, status string) error {
	validStatuses := map[string]bool{
		"pending":   true,
		"verified":  true,
		"rejected":  true,
		"suspended": true,
	}

	if !validStatuses[status] {
		return fmt.Errorf("invalid status: %s", status)
	}

	result, err := s.db.Exec(`
		UPDATE users 
		SET verification_status = $1, updated_at = NOW()
		WHERE id = $2
	`, status, userID)

	if err != nil {
		return fmt.Errorf("failed to update user status: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("user not found")
	}

	s.invalidateSession(userID)
	return nil
}

// ListUsers retrieves all users with optional filtering
func (s *AdminService) ListUsers(role string, limit, offset int) ([]UserDetail, error) {
	if limit <= 0 {
		limit = 50
	}
	if offset < 0 {
		offset = 0
	}

	query := `
		SELECT 
			id, email, COALESCE(phone, ''), COALESCE(business_name, ''), COALESCE(owner_name, ''), role, 
			COALESCE(verification_status, 'pending'), credit_limit, credit_used, 
			(credit_limit - credit_used) as credit_available,
			is_admin, COALESCE(delivery_address, ''), created_at, updated_at
		FROM users
	`
	args := []interface{}{}
	argCount := 0

	if role != "" {
		argCount++
		query += fmt.Sprintf(" WHERE role = $%d", argCount)
		args = append(args, role)
	}

	query += fmt.Sprintf(" ORDER BY created_at DESC LIMIT $%d OFFSET $%d", argCount+1, argCount+2)
	args = append(args, limit, offset)

	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, fmt.Errorf("failed to list users: %w", err)
	}
	defer rows.Close()

	var users []UserDetail
	for rows.Next() {
		var user UserDetail
		var lastLoginAt sql.NullTime

		err := rows.Scan(
			&user.ID, &user.Email, &user.Phone, &user.BusinessName, &user.OwnerName,
			&user.Role, &user.VerificationStatus, &user.CreditLimit, &user.CreditUsed,
			&user.CreditAvailable, &user.IsAdmin, &user.DeliveryAddress,
			&user.CreatedAt, &user.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		if lastLoginAt.Valid {
			t := lastLoginAt.Time
			user.LastLoginAt = &t
		}
		users = append(users, user)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return users, nil
}

// CreateUserRequest represents validation for creating a user
type CreateUserRequest struct {
	Email        string `json:"email"`
	Password     string `json:"password"`
	Role         string `json:"role"`
	BusinessName string `json:"business_name"`
	OwnerName    string `json:"owner_name"`
	Phone        string `json:"phone"`
}

// CreateUser creates a new user (admin function)
func (s *AdminService) CreateUser(req CreateUserRequest) error {
	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return fmt.Errorf("failed to hash password: %w", err)
	}

	// Insert user
	_, err = s.db.Exec(`
		INSERT INTO users (
			email, password_hash, role, business_name, owner_name, phone, 
			verification_status, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, 'verified', NOW(), NOW())
	`, strings.ToLower(strings.TrimSpace(req.Email)), string(hashedPassword), req.Role, req.BusinessName, req.OwnerName, normalizePhone(req.Phone))

	if err != nil {
		return fmt.Errorf("failed to create user: %w", err)
	}

	return nil
}

// GetUserOrders retrieves orders for a specific user
func (s *AdminService) GetUserOrders(userID int, limit int) ([]Order, error) {
	if limit <= 0 {
		limit = 20
	}

	rows, err := s.db.Query(`
		SELECT 
			o.id, o.order_number, o.user_id, o.vendor_id, v.name as vendor_name,
			o.status, COALESCE(o.payment_status, 'pending'), COALESCE(o.subtotal, 0), COALESCE(o.delivery_fee, 0), COALESCE(o.total_amount, 0),
			COALESCE(o.delivery_address, ''), o.created_at, o.updated_at
		FROM orders o
		LEFT JOIN vendors v ON o.vendor_id = v.id
		WHERE o.user_id = $1
		ORDER BY o.created_at DESC
		LIMIT $2
	`, userID, limit)

	if err != nil {
		return nil, fmt.Errorf("failed to get user orders: %w", err)
	}
	defer rows.Close()

	var orders []Order
	for rows.Next() {
		var o Order
		var vendorName sql.NullString

		err := rows.Scan(
			&o.ID, &o.OrderNumber, &o.UserID, &o.VendorID, &vendorName,
			&o.Status, &o.PaymentStatus, &o.Subtotal, &o.DeliveryFee, &o.TotalAmount,
			&o.DeliveryAddress, &o.CreatedAt, &o.UpdatedAt,
		)

		if err != nil {
			return nil, err
		}

		if vendorName.Valid {
			o.VendorName = vendorName.String
		}

		orders = append(orders, o)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return orders, nil
}

// CreateVendorRequest represents validation for creating a vendor
type CreateVendorRequest struct {
	Name           string  `json:"name"`
	ContactName    string  `json:"contact_name"`
	ContactEmail   string  `json:"contact_email"`
	CommissionRate float64 `json:"commission_rate"`
	Password       string  `json:"password"`
}

// CreateVendor creates a new vendor (admin function)
// It also creates a linked user account for the vendor.
func (s *AdminService) CreateVendor(req CreateVendorRequest) (int, error) {
	tx, err := s.db.Begin()
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()

	// 1. Create User
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return 0, fmt.Errorf("failed to hash password: %w", err)
	}

	var userID int
	err = tx.QueryRow(`
		INSERT INTO users (
			email, password_hash, role, business_name, owner_name, 
			verification_status, created_at, updated_at
		) VALUES ($1, $2, 'seller', $3, $4, 'verified', NOW(), NOW())
		RETURNING id
	`, strings.ToLower(strings.TrimSpace(req.ContactEmail)), string(hashedPassword), req.Name, req.ContactName).Scan(&userID)
	if err != nil {
		return 0, fmt.Errorf("failed to create vendor user: %w", err)
	}

	// 2. Create Vendor
	var vendorID int
	err = tx.QueryRow(`
		INSERT INTO vendors (
			user_id, name, contact_name, contact_email, commission_rate, 
			status, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, 'active', NOW(), NOW())
		RETURNING id
	`, userID, req.Name, req.ContactName, req.ContactEmail, req.CommissionRate).Scan(&vendorID)
	if err != nil {
		return 0, fmt.Errorf("failed to create vendor profile: %w", err)
	}

	// 3. Link the user to the vendor (VendorMiddleware reads users.vendor_id).
	if _, err = tx.Exec("UPDATE users SET vendor_id = $1 WHERE id = $2", vendorID, userID); err != nil {
		return 0, fmt.Errorf("failed to link vendor to user: %w", err)
	}

	if err = tx.Commit(); err != nil {
		return 0, err
	}

	return vendorID, nil
}

// VendorDetail represents detailed vendor information for admin view
type VendorDetail struct {
	ID             int       `json:"id"`
	Name           string    `json:"name"`
	ContactName    string    `json:"contact_name"`
	ContactEmail   string    `json:"contact_email"`
	ContactPhone   string    `json:"contact_phone"`
	Address        string    `json:"address"`
	CommissionRate float64   `json:"commission_rate"`
	MinOrderValue  float64   `json:"min_order_value"`
	DeliveryFee    float64   `json:"delivery_fee"`
	Status         string    `json:"status"`
	Rating         float64   `json:"rating"`
	IsActive       bool      `json:"is_active"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`

	// Statistics
	TotalOrders       int     `json:"total_orders"`
	TotalRevenue      float64 `json:"total_revenue"`
	TotalCommission   float64 `json:"total_commission"`
	TotalProducts     int     `json:"total_products"`
	ActiveProducts    int     `json:"active_products"`
	AverageOrderValue float64 `json:"average_order_value"`
}

// UpdateVendorRequest represents the request to update vendor details
type UpdateVendorRequest struct {
	Name          *string  `json:"name,omitempty"`
	ContactName   *string  `json:"contact_name,omitempty"`
	ContactEmail  *string  `json:"contact_email,omitempty"`
	ContactPhone  *string  `json:"contact_phone,omitempty"`
	Address       *string  `json:"address,omitempty"`
	MinOrderValue *float64 `json:"min_order_value,omitempty"`
	DeliveryFee   *float64 `json:"delivery_fee,omitempty"`
	Status        *string  `json:"status,omitempty"`
}

// GetVendorDetail retrieves detailed information about a vendor
func (s *AdminService) GetVendorDetail(vendorID int) (*VendorDetail, error) {
	var vendor VendorDetail

	err := s.db.QueryRow(`
		SELECT 
			id, name, COALESCE(contact_name, ''), COALESCE(contact_email, ''), COALESCE(contact_phone, ''), COALESCE(address, ''),
			commission_rate, min_order_value, delivery_fee, status, rating,
			is_active, created_at, updated_at
		FROM vendors
		WHERE id = $1
	`, vendorID).Scan(
		&vendor.ID, &vendor.Name, &vendor.ContactName, &vendor.ContactEmail,
		&vendor.ContactPhone, &vendor.Address, &vendor.CommissionRate,
		&vendor.MinOrderValue, &vendor.DeliveryFee, &vendor.Status,
		&vendor.Rating, &vendor.IsActive, &vendor.CreatedAt, &vendor.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		return nil, errors.New("vendor not found")
	}
	if err != nil {
		return nil, fmt.Errorf("failed to get vendor detail: %w", err)
	}

	// Get vendor statistics
	err = s.db.QueryRow(`
		SELECT 
			COUNT(*) as total_orders,
			COALESCE(SUM(total_amount), 0) as total_revenue,
			COALESCE(SUM(platform_fee), 0) as total_commission,
			COALESCE(AVG(total_amount), 0) as average_order_value
		FROM orders
		WHERE vendor_id = $1
	`, vendorID).Scan(&vendor.TotalOrders, &vendor.TotalRevenue, &vendor.TotalCommission, &vendor.AverageOrderValue)

	if err != nil && err != sql.ErrNoRows {
		logger.Get().Warn("admin stats: vendor statistics", "error", err)
	}

	// Get product counts
	err = s.db.QueryRow(`
		SELECT 
			COUNT(*) as total_products,
			COUNT(CASE WHEN is_active = true THEN 1 END) as active_products
		FROM products
		WHERE vendor_id = $1
	`, vendorID).Scan(&vendor.TotalProducts, &vendor.ActiveProducts)

	if err != nil && err != sql.ErrNoRows {
		logger.Get().Warn("admin stats: product counts", "error", err)
	}

	return &vendor, nil
}

// UpdateVendor updates vendor details
func (s *AdminService) UpdateVendor(vendorID int, req UpdateVendorRequest) error {
	query := "UPDATE vendors SET updated_at = NOW()"
	args := []interface{}{}
	argCount := 1

	if req.Name != nil {
		argCount++
		query += fmt.Sprintf(", name = $%d", argCount)
		args = append(args, *req.Name)
	}

	if req.ContactName != nil {
		argCount++
		query += fmt.Sprintf(", contact_name = $%d", argCount)
		args = append(args, *req.ContactName)
	}

	if req.ContactEmail != nil {
		argCount++
		query += fmt.Sprintf(", contact_email = $%d", argCount)
		args = append(args, *req.ContactEmail)
	}

	if req.ContactPhone != nil {
		argCount++
		query += fmt.Sprintf(", contact_phone = $%d", argCount)
		args = append(args, *req.ContactPhone)
	}

	if req.Address != nil {
		argCount++
		query += fmt.Sprintf(", address = $%d", argCount)
		args = append(args, *req.Address)
	}

	if req.MinOrderValue != nil {
		argCount++
		query += fmt.Sprintf(", min_order_value = $%d", argCount)
		args = append(args, *req.MinOrderValue)
	}

	if req.DeliveryFee != nil {
		argCount++
		query += fmt.Sprintf(", delivery_fee = $%d", argCount)
		args = append(args, *req.DeliveryFee)
	}

	if req.Status != nil {
		argCount++
		query += fmt.Sprintf(", status = $%d", argCount)
		args = append(args, *req.Status)
	}

	query += " WHERE id = $1"
	args = append([]interface{}{vendorID}, args...)

	result, err := s.db.Exec(query, args...)
	if err != nil {
		return fmt.Errorf("failed to update vendor: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("vendor not found")
	}

	return nil
}

// UpdateVendorCommission updates a vendor's commission rate
func (s *AdminService) UpdateVendorCommission(vendorID int, newRate float64) error {
	if newRate < 0 || newRate > 100 {
		return errors.New("commission rate must be between 0 and 100")
	}

	result, err := s.db.Exec(`
		UPDATE vendors 
		SET commission_rate = $1, updated_at = NOW()
		WHERE id = $2
	`, newRate, vendorID)

	if err != nil {
		return fmt.Errorf("failed to update commission rate: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("vendor not found")
	}

	return nil
}

// GetVendorPayouts retrieves payout history for a vendor
func (s *AdminService) GetVendorPayouts(vendorID int, limit int) ([]VendorPayout, error) {
	if limit <= 0 {
		limit = 20
	}

	rows, err := s.db.Query(`
		SELECT 
			id, vendor_id, amount, status, stripe_transfer_id,
			period_start, period_end, orders_count, gross_amount,
			commission_amount, net_amount, payment_method, payment_reference,
			created_at, processed_at, paid_at
		FROM vendor_payouts
		WHERE vendor_id = $1
		ORDER BY created_at DESC
		LIMIT $2
	`, vendorID, limit)

	if err != nil {
		return nil, fmt.Errorf("failed to get vendor payouts: %w", err)
	}
	defer rows.Close()

	var payouts []VendorPayout
	for rows.Next() {
		var p VendorPayout

		err := rows.Scan(
			&p.ID, &p.VendorID, &p.Amount, &p.Status, &p.StripeTransferID,
			&p.PeriodStart, &p.PeriodEnd, &p.OrdersCount, &p.GrossAmount,
			&p.CommissionAmount, &p.NetAmount, &p.PaymentMethod, &p.PaymentReference,
			&p.CreatedAt, &p.ProcessedAt, &p.PaidAt,
		)

		if err != nil {
			return nil, err
		}

		payouts = append(payouts, p)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return payouts, nil
}

// AnalyticsSummary represents comprehensive platform analytics
type AnalyticsSummary struct {
	// Overview metrics
	TotalRevenue float64 `json:"total_revenue"`
	TotalOrders  int     `json:"total_orders"`
	TotalUsers   int     `json:"total_users"`
	TotalVendors int     `json:"total_vendors"`

	// Period comparisons (last 30 days vs previous 30 days)
	RevenueGrowth float64 `json:"revenue_growth"`
	OrdersGrowth  float64 `json:"orders_growth"`
	UsersGrowth   float64 `json:"users_growth"`
	VendorsGrowth float64 `json:"vendors_growth"`

	// Current period stats
	RevenueThisMonth  float64 `json:"revenue_this_month"`
	OrdersThisMonth   int     `json:"orders_this_month"`
	NewUsersThisMonth int     `json:"new_users_this_month"`

	// Top performers
	TopVendors  []TopVendor  `json:"top_vendors"`
	TopProducts []TopProduct `json:"top_products"`
	TopBuyers   []TopBuyer   `json:"top_buyers"`

	// Trends (last 12 months)
	RevenueTrend []TrendPoint `json:"revenue_trend"`
	OrdersTrend  []TrendPoint `json:"orders_trend"`
}

type TopVendor struct {
	ID          int     `json:"id"`
	Name        string  `json:"name"`
	TotalOrders int     `json:"total_orders"`
	Revenue     float64 `json:"revenue"`
}

type TopProduct struct {
	ID         int     `json:"id"`
	Name       string  `json:"name"`
	VendorName string  `json:"vendor_name"`
	UnitsSold  int     `json:"units_sold"`
	Revenue    float64 `json:"revenue"`
}

type TopBuyer struct {
	ID           int     `json:"id"`
	BusinessName string  `json:"business_name"`
	TotalOrders  int     `json:"total_orders"`
	TotalSpent   float64 `json:"total_spent"`
}

type TrendPoint struct {
	Period string  `json:"period"` // e.g., "2024-01" or "Jan 2024"
	Value  float64 `json:"value"`
}

// CategoryWithStats represents a category with product count
type CategoryWithStats struct {
	ID           int    `json:"id"`
	Name         string `json:"name"`
	Slug         string `json:"slug"`
	Description  string `json:"description"`
	ParentID     *int   `json:"parent_id,omitempty"`
	ParentName   string `json:"parent_name,omitempty"`
	ImageURL     string `json:"image_url,omitempty"`
	SortOrder    int    `json:"sort_order"`
	ProductCount int    `json:"product_count"`
}

// CreateCategoryRequest represents the request to create a category
type CreateCategoryRequest struct {
	Name        string `json:"name"`
	Slug        string `json:"slug"`
	Description string `json:"description"`
	ParentID    *int   `json:"parent_id,omitempty"`
	ImageURL    string `json:"image_url,omitempty"`
	SortOrder   int    `json:"sort_order"`
}

// UpdateCategoryRequest represents the request to update a category
type UpdateCategoryRequest struct {
	Name        *string `json:"name,omitempty"`
	Slug        *string `json:"slug,omitempty"`
	Description *string `json:"description,omitempty"`
	ParentID    *int    `json:"parent_id,omitempty"`
	ImageURL    *string `json:"image_url,omitempty"`
	SortOrder   *int    `json:"sort_order,omitempty"`
}

// GetCategories retrieves all categories with product counts
func (s *AdminService) GetCategories() ([]CategoryWithStats, error) {
	rows, err := s.db.Query(`
		SELECT
			c.id, c.name, COALESCE(c.slug, ''), COALESCE(c.description, ''),
			c.parent_id, COALESCE(c.image_url, ''), COALESCE(c.sort_order, 0),
			COALESCE(p_parent.name, '') as parent_name,
			COUNT(DISTINCT prod.id) as product_count
		FROM categories c
		LEFT JOIN categories p_parent ON c.parent_id = p_parent.id
		LEFT JOIN products prod ON c.id = prod.category_id
		GROUP BY c.id, c.name, c.slug, c.description, c.parent_id, c.image_url, c.sort_order, p_parent.name
		ORDER BY COALESCE(c.sort_order, 0) ASC, c.name ASC
	`)

	if err != nil {
		return nil, fmt.Errorf("failed to get categories: %w", err)
	}
	defer rows.Close()

	var categories []CategoryWithStats
	for rows.Next() {
		var cat CategoryWithStats
		var parentName sql.NullString

		err := rows.Scan(
			&cat.ID, &cat.Name, &cat.Slug, &cat.Description, &cat.ParentID,
			&cat.ImageURL, &cat.SortOrder, &parentName, &cat.ProductCount,
		)

		if err != nil {
			return nil, err
		}

		if parentName.Valid {
			cat.ParentName = parentName.String
		}

		categories = append(categories, cat)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if categories == nil {
		categories = []CategoryWithStats{}
	}

	return categories, nil
}

// CreateCategory creates a new category
func (s *AdminService) CreateCategory(req CreateCategoryRequest) (int, error) {
	var categoryID int

	err := s.db.QueryRow(`
		INSERT INTO categories (name, slug, description, parent_id, image_url, sort_order)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id
	`, req.Name, req.Slug, req.Description, req.ParentID, req.ImageURL, req.SortOrder).Scan(&categoryID)

	if err != nil {
		return 0, fmt.Errorf("failed to create category: %w", err)
	}

	return categoryID, nil
}

// UpdateCategory updates a category
func (s *AdminService) UpdateCategory(categoryID int, req UpdateCategoryRequest) error {
	query := "UPDATE categories SET id = id"
	args := []interface{}{categoryID}
	argCount := 1

	if req.Name != nil {
		argCount++
		query += fmt.Sprintf(", name = $%d", argCount)
		args = append(args, *req.Name)
	}

	if req.Slug != nil {
		argCount++
		query += fmt.Sprintf(", slug = $%d", argCount)
		args = append(args, *req.Slug)
	}

	if req.Description != nil {
		argCount++
		query += fmt.Sprintf(", description = $%d", argCount)
		args = append(args, *req.Description)
	}

	if req.ParentID != nil {
		argCount++
		query += fmt.Sprintf(", parent_id = $%d", argCount)
		args = append(args, *req.ParentID)
	}

	if req.ImageURL != nil {
		argCount++
		query += fmt.Sprintf(", image_url = $%d", argCount)
		args = append(args, *req.ImageURL)
	}

	if req.SortOrder != nil {
		argCount++
		query += fmt.Sprintf(", sort_order = $%d", argCount)
		args = append(args, *req.SortOrder)
	}

	query += " WHERE id = $1"

	result, err := s.db.Exec(query, args...)
	if err != nil {
		return fmt.Errorf("failed to update category: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("category not found")
	}

	return nil
}

// DeleteCategory deletes a category
func (s *AdminService) DeleteCategory(categoryID int) error {
	// Check if category has products
	var productCount int
	err := s.db.QueryRow(`
		SELECT COUNT(*) FROM products WHERE category_id = $1
	`, categoryID).Scan(&productCount)

	if err != nil {
		return fmt.Errorf("failed to check products: %w", err)
	}

	if productCount > 0 {
		return fmt.Errorf("cannot delete category with %d products", productCount)
	}

	// Check if category has subcategories
	var subcategoryCount int
	err = s.db.QueryRow(`
		SELECT COUNT(*) FROM categories WHERE parent_id = $1
	`, categoryID).Scan(&subcategoryCount)

	if err != nil {
		return fmt.Errorf("failed to check subcategories: %w", err)
	}

	if subcategoryCount > 0 {
		return fmt.Errorf("cannot delete category with %d subcategories", subcategoryCount)
	}

	result, err := s.db.Exec(`DELETE FROM categories WHERE id = $1`, categoryID)
	if err != nil {
		return fmt.Errorf("failed to delete category: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("category not found")
	}

	return nil
}

// TicketDetail represents detailed support ticket information
type TicketDetail struct {
	ID          int             `json:"id"`
	UserID      int             `json:"user_id"`
	UserName    string          `json:"user_name"`
	Subject     string          `json:"subject"`
	Description string          `json:"description"`
	Status      string          `json:"status"`
	Priority    string          `json:"priority"`
	Category    string          `json:"category"`
	CreatedAt   time.Time       `json:"created_at"`
	UpdatedAt   time.Time       `json:"updated_at"`
	Messages    []TicketMessage `json:"messages"`
}

type TicketMessage struct {
	ID        int       `json:"id"`
	TicketID  int       `json:"ticket_id"`
	UserID    int       `json:"user_id"`
	UserName  string    `json:"user_name"`
	Message   string    `json:"message"`
	IsAdmin   bool      `json:"is_admin"`
	CreatedAt time.Time `json:"created_at"`
}

// AuditLog represents an audit log entry
type AuditLog struct {
	ID         int       `json:"id"`
	UserID     int       `json:"user_id"`
	UserName   string    `json:"user_name"`
	Action     string    `json:"action"`
	Resource   string    `json:"resource"`
	ResourceID int       `json:"resource_id"`
	Details    string    `json:"details"`
	IPAddress  string    `json:"ip_address"`
	CreatedAt  time.Time `json:"created_at"`
}

// Note: The database uses audit_log table with columns: actor_id, entity_type, entity_id, changes
// We map these to the API response structure for consistency

// GetAuditLogs retrieves audit logs with optional filtering
func (s *AdminService) GetAuditLogs(limit int, action, resource string) ([]AuditLog, error) {
	if limit <= 0 {
		limit = 50
	}

	// Map from database columns to API response:
	// actor_id -> user_id, entity_type -> resource, entity_id -> resource_id, changes -> details
	query := `
		SELECT
			a.id, COALESCE(a.actor_id, 0) as user_id, COALESCE(u.business_name, 'System') as user_name,
			a.action, a.entity_type as resource, a.entity_id as resource_id,
			COALESCE(a.changes::text, '{}') as details, COALESCE(a.ip_address::text, '') as ip_address, a.created_at
		FROM audit_log a
		LEFT JOIN users u ON a.actor_id = u.id
		WHERE 1=1
	`

	args := []interface{}{}
	argCount := 0

	if action != "" {
		argCount++
		query += fmt.Sprintf(" AND a.action = $%d", argCount)
		args = append(args, action)
	}

	if resource != "" {
		argCount++
		query += fmt.Sprintf(" AND a.entity_type = $%d", argCount)
		args = append(args, resource)
	}

	argCount++
	query += fmt.Sprintf(" ORDER BY a.created_at DESC LIMIT $%d", argCount)
	args = append(args, limit)

	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, fmt.Errorf("failed to get audit logs: %w", err)
	}
	defer rows.Close()

	var logs []AuditLog
	for rows.Next() {
		var log AuditLog
		err := rows.Scan(
			&log.ID, &log.UserID, &log.UserName,
			&log.Action, &log.Resource, &log.ResourceID, &log.Details, &log.IPAddress, &log.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		logs = append(logs, log)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if logs == nil {
		logs = []AuditLog{}
	}

	return logs, nil
}

// LogAuditAction logs an admin action
func (s *AdminService) LogAuditAction(userID int, action, resource string, resourceID int, details, ipAddress string) error {
	// Use correct column names: actor_id, entity_type, entity_id, changes
	_, err := s.db.Exec(`
		INSERT INTO audit_log (actor_id, action, entity_type, entity_id, changes, ip_address, created_at)
		VALUES ($1, $2, $3, $4, $5::jsonb, $6::inet, NOW())
	`, userID, action, resource, resourceID, details, ipAddress)

	if err != nil {
		return fmt.Errorf("failed to log audit action: %w", err)
	}

	return nil
}
