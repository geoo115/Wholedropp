package handlers

import (
	"context"
	"database/sql"
	"encoding/csv"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/buyinggroup/platform/internal/api/ws"
	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

type VendorHandler struct {
	db                  *sql.DB
	orderService        *core.OrderService
	productService      *core.ProductService
	notificationService *core.NotificationService
	hub                 *ws.Hub
}

func NewVendorHandler(db *sql.DB, orderService *core.OrderService, productService *core.ProductService, notificationService *core.NotificationService, hub *ws.Hub) *VendorHandler {
	return &VendorHandler{db: db, orderService: orderService, productService: productService, notificationService: notificationService, hub: hub}
}

// Public endpoints

// ListVendors returns active vendors
func (h *VendorHandler) ListVendors(w http.ResponseWriter, r *http.Request) {
	rows, err := h.db.Query(`
SELECT id, name, COALESCE(description, ''), COALESCE(logo_url, ''), commission_rate, min_order_value, 
       allow_pickup, allow_delivery, rating, total_orders, status
FROM vendors WHERE status = 'active'
ORDER BY rating DESC, total_orders DESC
`)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list vendors")
		return
	}
	defer rows.Close()

	vendors := make([]core.Vendor, 0)
	for rows.Next() {
		var v core.Vendor
		err := rows.Scan(&v.ID, &v.Name, &v.Description, &v.LogoURL, &v.CommissionRate,
			&v.MinOrderValue, &v.AllowPickup, &v.AllowDelivery, &v.Rating, &v.TotalOrders, &v.Status)
		if err != nil {
			continue
		}
		vendors = append(vendors, v)
	}
	if err := rows.Err(); err != nil {
		logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to load data")
		return
	}

	respondJSON(w, http.StatusOK, vendors)
}

// GetVendor returns a single vendor by ID
func (h *VendorHandler) GetVendor(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))

	var v core.Vendor
	err := h.db.QueryRow(`
SELECT id, name, COALESCE(description, ''), COALESCE(logo_url, ''), commission_rate, min_order_value, 
       allow_pickup, allow_delivery, rating, total_orders, status
FROM vendors WHERE id = $1 AND status = 'active'
`, id).Scan(&v.ID, &v.Name, &v.Description, &v.LogoURL, &v.CommissionRate,
		&v.MinOrderValue, &v.AllowPickup, &v.AllowDelivery, &v.Rating, &v.TotalOrders, &v.Status)
	if err != nil {
		respondError(w, http.StatusNotFound, "Vendor not found")
		return
	}

	respondJSON(w, http.StatusOK, v)
}

// GetMyVendorProfile returns the authenticated vendor's profile
// GetMyVendorProfile returns the authenticated vendor's profile
func (h *VendorHandler) GetMyVendorProfile(w http.ResponseWriter, r *http.Request) {
	user := GetUserFromContext(r.Context())
	if user == nil {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	vendorID := GetVendorID(r)

	// If no vendor ID in context (e.g. middleware bypassed or not yet set), try to find by user ID
	if vendorID == 0 {
		err := h.db.QueryRow("SELECT id FROM vendors WHERE user_id = $1", user.ID).Scan(&vendorID)
		if err != nil {
			// Lazy creation: If user is a seller/vendor but has no profile, create one now.
			if user.Role == "seller" || user.Role == "vendor" {
				logger.FromContext(r.Context()).Info("creating missing vendor profile", "user_id", user.ID)
				err = h.db.QueryRow(`
					INSERT INTO vendors (user_id, name, contact_name, contact_email, contact_phone, address, status, commission_rate, created_at, updated_at)
					VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, NOW(), NOW())
					RETURNING id
				`, user.ID, user.BusinessName, user.OwnerName, user.Email, user.Phone, user.DeliveryAddress,
					core.NewSettingsService(h.db).DefaultCommissionRate()).Scan(&vendorID)

				if err != nil {
					logger.FromContext(r.Context()).Error("create vendor profile failed", "error", err)
					RespondAppError(w, apperrors.ErrForbidden.WithDetails("No vendor profile found and failed to create one"))
					return
				}

				// Link back to user to prevent future lookups
				h.db.Exec("UPDATE users SET vendor_id = $1 WHERE id = $2", vendorID, user.ID)
			} else {
				RespondAppError(w, apperrors.ErrForbidden.WithDetails("No vendor profile found for this user"))
				return
			}
		}
	}

	var v core.Vendor
	err := h.db.QueryRow(`
SELECT id, name, COALESCE(description, ''), COALESCE(logo_url, ''), commission_rate, min_order_value, 
       allow_pickup, allow_delivery, rating, total_orders, status,
       COALESCE(contact_name, ''), COALESCE(contact_email, ''), COALESCE(contact_phone, ''), COALESCE(address, '')
FROM vendors WHERE id = $1
`, vendorID).Scan(&v.ID, &v.Name, &v.Description, &v.LogoURL, &v.CommissionRate,
		&v.MinOrderValue, &v.AllowPickup, &v.AllowDelivery, &v.Rating, &v.TotalOrders, &v.Status,
		&v.ContactName, &v.ContactEmail, &v.ContactPhone, &v.Address)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch vendor profile")
		return
	}

	respondJSON(w, http.StatusOK, v)
}

// UpdateMyVendorProfile updates the authenticated vendor's profile
func (h *VendorHandler) UpdateMyVendorProfile(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)

	var req struct {
		Name          string  `json:"name"`
		Description   string  `json:"description"`
		LogoURL       string  `json:"logo_url"`
		ContactName   string  `json:"contact_name"`
		ContactEmail  string  `json:"contact_email"`
		ContactPhone  string  `json:"contact_phone"`
		Address       string  `json:"address"`
		MinOrderValue float64 `json:"min_order_value"`
		AllowPickup   bool    `json:"allow_pickup"`
		AllowDelivery bool    `json:"allow_delivery"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request")
		return
	}

	_, err := h.db.Exec(`
UPDATE vendors 
SET name = $1, description = $2, logo_url = $3, 
    contact_name = $4, contact_email = $5, contact_phone = $6, address = $7,
    min_order_value = $8, allow_pickup = $9, allow_delivery = $10,
    updated_at = NOW()
WHERE id = $11
`, req.Name, req.Description, req.LogoURL,
		req.ContactName, req.ContactEmail, req.ContactPhone, req.Address,
		req.MinOrderValue, req.AllowPickup, req.AllowDelivery,
		vendorID)

	if err != nil {
		logger.FromContext(r.Context()).Error("update vendor profile failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to update vendor profile")
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Profile updated successfully"})
}

// Vendor (Seller) Portal endpoints

// GetDashboard returns vendor dashboard stats
func (h *VendorHandler) GetDashboard(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)

	var stats struct {
		TotalOrders      int     `json:"total_orders"`
		PendingOrders    int     `json:"pending_orders"`
		TotalRevenue     float64 `json:"total_revenue"`
		AvailableBalance float64 `json:"available_balance"`
		TotalProducts    int     `json:"total_products"`
		ActiveProducts   int     `json:"active_products"`
		SalesHistory     []struct {
			Period string  `json:"period"`
			Amount float64 `json:"amount"`
		} `json:"sales_history"`
		LowStockItems []struct {
			ID       int    `json:"id"`
			Name     string `json:"name"`
			StockQty int    `json:"stock_qty"`
			ImageURL string `json:"image_url"`
		} `json:"low_stock_items"`
	}

	// Initialize slices to ensure non-null JSON
	stats.SalesHistory = make([]struct {
		Period string  `json:"period"`
		Amount float64 `json:"amount"`
	}, 0)
	stats.LowStockItems = make([]struct {
		ID       int    `json:"id"`
		Name     string `json:"name"`
		StockQty int    `json:"stock_qty"`
		ImageURL string `json:"image_url"`
	}, 0)

	// Basic Stats
	// Basic Stats - Optimized to single query
	err := h.db.QueryRow(`
		SELECT 
			v.total_orders, 
			v.balance,
			(SELECT COUNT(*) FROM orders WHERE vendor_id = $1 AND status = 'pending'),
			(SELECT COALESCE(SUM(vendor_payout), 0) FROM orders WHERE vendor_id = $1 AND status = 'delivered'),
			(SELECT COUNT(*) FROM products WHERE vendor_id = $1),
			(SELECT COUNT(*) FROM products WHERE vendor_id = $1 AND is_available = true)
		FROM vendors v 
		WHERE v.id = $1
	`, vendorID).Scan(
		&stats.TotalOrders,
		&stats.AvailableBalance,
		&stats.PendingOrders,
		&stats.TotalRevenue,
		&stats.TotalProducts,
		&stats.ActiveProducts,
	)
	if err != nil {
		logger.FromContext(r.Context()).Error("vendor dashboard stats failed", "error", err)
		// Don't fail the whole request, just log. Zero values will be returned.
	}

	// Sales History (Last 6 Months)
	rows, err := h.db.Query(`
		SELECT TO_CHAR(created_at, 'Mon'), COALESCE(SUM(vendor_payout), 0)
		FROM orders
		WHERE vendor_id = $1 AND status = 'delivered' AND created_at > NOW() - INTERVAL '6 months'
		GROUP BY TO_CHAR(created_at, 'Mon'), DATE_TRUNC('month', created_at)
		ORDER BY DATE_TRUNC('month', created_at)
	`, vendorID)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var period string
			var amount float64
			if err := rows.Scan(&period, &amount); err == nil {
				stats.SalesHistory = append(stats.SalesHistory, struct {
					Period string  `json:"period"`
					Amount float64 `json:"amount"`
				}{period, amount})
			}
		}
		if err := rows.Err(); err != nil {
			logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
			respondError(w, http.StatusInternalServerError, "Failed to load data")
			return
		}
	}

	// Low Stock Items (Stock <= 10)
	lowStockRows, err := h.db.Query(`
		SELECT id, name, stock_qty, COALESCE(image_url, '')
		FROM products 
		WHERE vendor_id = $1 AND stock_qty <= 10
		ORDER BY stock_qty ASC
		LIMIT 5
	`, vendorID)
	if err == nil {
		defer lowStockRows.Close()
		for lowStockRows.Next() {
			var item struct {
				ID       int    `json:"id"`
				Name     string `json:"name"`
				StockQty int    `json:"stock_qty"`
				ImageURL string `json:"image_url"`
			}
			if err := lowStockRows.Scan(&item.ID, &item.Name, &item.StockQty, &item.ImageURL); err == nil {
				stats.LowStockItems = append(stats.LowStockItems, item)
			}
		}
		if err := lowStockRows.Err(); err != nil {
			logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
			respondError(w, http.StatusInternalServerError, "Failed to load data")
			return
		}
	}

	respondJSON(w, http.StatusOK, stats)
}

// ListProducts returns vendor's products
func (h *VendorHandler) ListProducts(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)

	rows, err := h.db.Query(`
SELECT id, vendor_id, name, sku, COALESCE(description, ''), unit_price, unit_type, 
       stock_qty, min_order_qty, COALESCE((SELECT name FROM categories WHERE id = products.category_id), ''), COALESCE(image_url, ''), is_available
FROM products WHERE vendor_id = $1
ORDER BY created_at DESC
`, vendorID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list products")
		return
	}
	defer rows.Close()

	products := make([]core.Product, 0)
	for rows.Next() {
		var p core.Product
		rows.Scan(&p.ID, &p.VendorID, &p.Name, &p.SKU, &p.Description, &p.UnitPrice, &p.UnitType,
			&p.StockQty, &p.MinOrderQty, &p.Category, &p.ImageURL, &p.IsAvailable)
		products = append(products, p)
	}
	if err := rows.Err(); err != nil {
		logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to load data")
		return
	}

	respondJSON(w, http.StatusOK, products)
}

// GetProduct returns a single product belonging to the vendor (or any product if admin)
func (h *VendorHandler) GetProduct(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	productID, _ := strconv.Atoi(chi.URLParam(r, "id"))
	isAdmin := GetIsAdmin(r)

	var p core.Product
	var err error

	query := `
		SELECT id, vendor_id, name, sku, COALESCE(description, ''), unit_price, unit_type,
		       stock_qty, min_order_qty, COALESCE((SELECT name FROM categories WHERE id = products.category_id), ''), COALESCE(image_url, ''), is_available, is_active
		FROM products WHERE id = $1
	`

	if isAdmin {
		err = h.db.QueryRow(query, productID).Scan(
			&p.ID, &p.VendorID, &p.Name, &p.SKU, &p.Description, &p.UnitPrice, &p.UnitType,
			&p.StockQty, &p.MinOrderQty, &p.Category, &p.ImageURL, &p.IsAvailable, &p.IsActive,
		)
	} else {
		err = h.db.QueryRow(query+" AND vendor_id = $2", productID, vendorID).Scan(
			&p.ID, &p.VendorID, &p.Name, &p.SKU, &p.Description, &p.UnitPrice, &p.UnitType,
			&p.StockQty, &p.MinOrderQty, &p.Category, &p.ImageURL, &p.IsAvailable, &p.IsActive,
		)
	}

	if err == sql.ErrNoRows {
		respondError(w, http.StatusNotFound, "Product not found")
		return
	}
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch product")
		return
	}

	respondJSON(w, http.StatusOK, p)
}

// isDuplicate reports whether a write broke a unique constraint.
func isDuplicate(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23505"
}

// productsFromCSV reads the rows below the header:
// Name, SKU, Description, Price, Stock, Category, Barcode, VAT.
// Rows with fewer than six fields are skipped. A price or a stock that is no
// number is an error, or the product would be on sale for nothing.
func productsFromCSV(records [][]string, vendorID int) ([]core.Product, error) {
	var products []core.Product
	for i, record := range records {
		if i == 0 || len(record) < 6 {
			continue
		}
		price, err := strconv.ParseFloat(strings.TrimSpace(record[3]), 64)
		if err != nil || !(price < 1e8) || core.ToMinorUnits(price) <= 0 {
			return nil, fmt.Errorf("row %d: %q is not a valid price", i+1, record[3])
		}
		stock := 0
		if text := strings.TrimSpace(record[4]); text != "" {
			if stock, err = strconv.Atoi(text); err != nil || stock < 0 {
				return nil, fmt.Errorf("row %d: %q is not a valid stock", i+1, record[4])
			}
		}

		var barcode string
		if len(record) > 6 {
			barcode = record[6]
		}
		vat := 20.0
		if len(record) > 7 {
			if text := strings.TrimSpace(strings.TrimSuffix(strings.TrimSpace(record[7]), "%")); text != "" {
				if vat, err = strconv.ParseFloat(text, 64); err != nil || !(vat >= 0 && vat <= 100) {
					return nil, fmt.Errorf("row %d: %q is not a valid VAT rate", i+1, record[7])
				}
			}
		}

		products = append(products, core.Product{
			VendorID:    vendorID,
			Name:        record[0],
			SKU:         record[1],
			Description: record[2],
			UnitPrice:   price,
			UnitType:    "item",
			StockQty:    stock,
			MinOrderQty: 1,
			Category:    record[5],
			IsAvailable: true,
			Barcode:     barcode,
			VATRate:     vat,
		})
	}
	return products, nil
}

// ImportProducts creates products from an uploaded CSV file
func (h *VendorHandler) ImportProducts(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)

	// Parse multipart form (10 MB limit)
	if err := r.ParseMultipartForm(10 << 20); err != nil {
		respondError(w, http.StatusBadRequest, "File too large")
		return
	}

	file, _, err := r.FormFile("file")
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid file")
		return
	}
	defer file.Close()

	reader := csv.NewReader(file)
	records, err := reader.ReadAll()
	if err != nil {
		respondError(w, http.StatusBadRequest, "Failed to parse CSV")
		return
	}

	if len(records) < 2 {
		respondError(w, http.StatusBadRequest, "CSV is empty or missing header")
		return
	}

	products, err := productsFromCSV(records, vendorID)
	if err != nil {
		respondError(w, http.StatusBadRequest, err.Error())
		return
	}

	if len(products) == 0 {
		respondError(w, http.StatusBadRequest, "No valid products found")
		return
	}

	if err := h.productService.CreateProducts(products); err != nil {
		if isDuplicate(err) {
			respondError(w, http.StatusBadRequest, "A SKU in the file already exists; nothing was imported")
			return
		}
		logger.FromContext(r.Context()).Error("product import failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to create products")
		return
	}

	respondJSON(w, http.StatusCreated, map[string]int{"count": len(products)})
}

// CreateProduct creates a new product for the vendor
func (h *VendorHandler) CreateProduct(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)

	var req struct {
		SKU            string  `json:"sku"`
		Name           string  `json:"name"`
		Description    string  `json:"description"`
		Unit           string  `json:"unit"`      // legacy
		UnitType       string  `json:"unit_type"` // preferred
		UnitsPerCase   int     `json:"units_per_case"`
		BenchmarkPrice float64 `json:"benchmark_price"`
		OurPrice       float64 `json:"our_price"`  // legacy
		UnitPrice      float64 `json:"unit_price"` // preferred
		WholesaleCost  float64 `json:"wholesale_cost"`
		MinGroupQty    int     `json:"min_group_qty"`  // legacy
		MinOrderQty    int     `json:"min_order_qty"`  // preferred
		StockQuantity  int     `json:"stock_quantity"` // legacy
		StockQty       int     `json:"stock_qty"`      // preferred
		CategoryName   string  `json:"category_name"`
		ImageURL       string  `json:"image_url"`
		IsAvailable    *bool   `json:"is_available"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request")
		return
	}

	// Normalize legacy fields to current schema names
	unitType := req.UnitType
	if unitType == "" {
		unitType = req.Unit
	}
	unitsPerCase := req.UnitsPerCase
	benchmark := req.BenchmarkPrice
	unitPrice := req.UnitPrice
	if unitPrice == 0 {
		unitPrice = req.OurPrice
	}
	wholesale := req.WholesaleCost
	minOrder := req.MinOrderQty
	if minOrder == 0 {
		minOrder = req.MinGroupQty
	}
	stockQty := req.StockQty
	if stockQty == 0 {
		stockQty = req.StockQuantity
	}
	isAvailable := true
	if req.IsAvailable != nil {
		isAvailable = *req.IsAvailable
	}

	var id int
	err := h.db.QueryRow(`
		INSERT INTO products (
		    vendor_id, sku, name, description, unit_type, units_per_case, benchmark_price,
		    unit_price, wholesale_cost, min_order_qty, stock_qty, category_id, image_url, is_available, is_active, created_at, updated_at
		) VALUES (
		    $1, $2, $3, $4, $5, $6, $7,
		    $8, $9, $10, $11,
		    (SELECT id FROM categories WHERE name = $12 LIMIT 1), $13, $14, true, NOW(), NOW()
		) RETURNING id
	`, vendorID, req.SKU, req.Name, req.Description, unitType, unitsPerCase, benchmark, unitPrice, wholesale, minOrder, stockQty, req.CategoryName, req.ImageURL, isAvailable).Scan(&id)
	if err != nil {
		// Handle unique constraint on SKU gracefully
		if isDuplicate(err) {
			respondError(w, http.StatusBadRequest, "SKU already exists")
			return
		}

		logger.FromContext(r.Context()).Error("create product failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to create product")
		return
	}

	// Return created product (consistent with GetProduct fields)
	var p core.Product
	err = h.db.QueryRow(`
		SELECT id, vendor_id, name, sku, COALESCE(description, ''), unit_price, unit_type,
		       stock_qty, min_order_qty, COALESCE((SELECT name FROM categories WHERE id = products.category_id), ''), COALESCE(image_url, ''), is_available, is_active
		FROM products WHERE id = $1
	`, id).Scan(
		&p.ID, &p.VendorID, &p.Name, &p.SKU, &p.Description, &p.UnitPrice, &p.UnitType,
		&p.StockQty, &p.MinOrderQty, &p.Category, &p.ImageURL, &p.IsAvailable, &p.IsActive,
	)
	if err != nil {
		logger.FromContext(r.Context()).Error("reload created product failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to fetch created product")
		return
	}

	respondJSON(w, http.StatusCreated, p)
}

// UpdateProduct updates a product
func (h *VendorHandler) UpdateProduct(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	productID, _ := strconv.Atoi(chi.URLParam(r, "id"))
	isAdmin := GetIsAdmin(r)

	var p core.Product
	if err := json.NewDecoder(r.Body).Decode(&p); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request")
		return
	}

	var result sql.Result
	var err error

	if isAdmin {
		result, err = h.db.Exec(`
UPDATE products SET name = $1, description = $2, unit_price = $3, unit_type = $4, 
       stock_qty = $5, min_order_qty = $6, category_id = (SELECT id FROM categories WHERE name = $7 LIMIT 1), image_url = $8, is_available = $9, updated_at = NOW()
WHERE id = $10
`, p.Name, p.Description, p.UnitPrice, p.UnitType, p.StockQty, p.MinOrderQty, p.CategoryName, p.ImageURL, p.IsAvailable, productID)
	} else {
		result, err = h.db.Exec(`
UPDATE products SET name = $1, description = $2, unit_price = $3, unit_type = $4, 
       stock_qty = $5, min_order_qty = $6, category_id = (SELECT id FROM categories WHERE name = $7 LIMIT 1), image_url = $8, is_available = $9, updated_at = NOW()
WHERE id = $10 AND vendor_id = $11
`, p.Name, p.Description, p.UnitPrice, p.UnitType, p.StockQty, p.MinOrderQty, p.CategoryName, p.ImageURL, p.IsAvailable, productID, vendorID)
	}

	if err != nil {
		logger.FromContext(r.Context()).Error("update product failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to update product")
		return
	}

	rows, _ := result.RowsAffected()
	if rows == 0 {
		respondError(w, http.StatusNotFound, "Product not found")
		return
	}

	p.ID = productID
	respondJSON(w, http.StatusOK, p)
}

// DeleteProduct deletes a product
func (h *VendorHandler) DeleteProduct(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	productID, _ := strconv.Atoi(chi.URLParam(r, "id"))
	isAdmin := GetIsAdmin(r)

	var result sql.Result
	var err error

	if isAdmin {
		result, err = h.db.Exec(`DELETE FROM products WHERE id = $1`, productID)
	} else {
		result, err = h.db.Exec(`DELETE FROM products WHERE id = $1 AND vendor_id = $2`, productID, vendorID)
	}

	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete product")
		return
	}

	rows, _ := result.RowsAffected()
	if rows == 0 {
		respondError(w, http.StatusNotFound, "Product not found")
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Product deleted"})
}

// ListOrders returns vendor's orders
func (h *VendorHandler) ListOrders(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	status := r.URL.Query().Get("status")
	limit, _ := GetPaginationParams(r)

	orders, err := h.orderService.ListVendorOrders(context.Background(), vendorID, status, limit)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list orders")
		return
	}

	respondJSON(w, http.StatusOK, orders)
}

// GetOrder returns a vendor's order
func (h *VendorHandler) GetOrder(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}
	isAdmin := GetIsAdmin(r)

	var order *core.Order
	if isAdmin {
		order, err = h.orderService.GetOrderAdmin(r.Context(), orderID)
	} else {
		order, err = h.orderService.GetVendorOrder(r.Context(), vendorID, orderID)
	}

	if err != nil {
		respondError(w, http.StatusNotFound, "Order not found")
		return
	}

	respondJSON(w, http.StatusOK, order)
}

// UpdateOrderStatus updates order status
func (h *VendorHandler) UpdateOrderStatus(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}
	isAdmin := GetIsAdmin(r)

	var req struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request")
		return
	}

	if isAdmin {
		err = h.orderService.UpdateOrderStatusAdmin(r.Context(), orderID, req.Status)
	} else {
		err = h.orderService.UpdateOrderStatus(r.Context(), vendorID, orderID, req.Status)
	}
	if err != nil {
		respondStatusUpdateError(w, r, err)
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Order status updated"})
}

// ListPayouts returns vendor's payouts
func (h *VendorHandler) ListPayouts(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)

	rows, err := h.db.Query(`
SELECT id, vendor_id, amount, COALESCE(status, 'pending'), COALESCE(payment_method, ''), COALESCE(payment_reference, ''), created_at, paid_at
FROM vendor_payouts WHERE vendor_id = $1
ORDER BY created_at DESC
`, vendorID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list payouts")
		return
	}
	defer rows.Close()

	var payouts []core.VendorPayout
	for rows.Next() {
		var p core.VendorPayout
		if err := rows.Scan(&p.ID, &p.VendorID, &p.Amount, &p.Status, &p.PaymentMethod, &p.PaymentReference, &p.CreatedAt, &p.PaidAt); err != nil {
			logger.FromContext(r.Context()).Error("reading a payout failed", "error", err)
			respondError(w, http.StatusInternalServerError, "Failed to load data")
			return
		}
		payouts = append(payouts, p)
	}
	if err := rows.Err(); err != nil {
		logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to load data")
		return
	}

	respondJSON(w, http.StatusOK, payouts)
}

// Admin endpoints

// AdminListVendors returns all vendors (admin)
func (h *VendorHandler) AdminListVendors(w http.ResponseWriter, r *http.Request) {
	status := r.URL.Query().Get("status")

	query := `
		SELECT 
			v.id, 
			v.user_id as owner_id, 
			COALESCE(u.business_name, u.owner_name, u.email, 'N/A') as name, 
			v.status, 
			v.balance, 
			v.total_orders, 
			v.rating, 
			v.created_at
		FROM vendors v
		LEFT JOIN users u ON v.user_id = u.id
	`
	var rows *sql.Rows
	var err error
	if status != "" {
		rows, err = h.db.Query(query+" WHERE v.status = $1 ORDER BY v.created_at DESC", status)
	} else {
		rows, err = h.db.Query(query + " ORDER BY v.created_at DESC")
	}
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list vendors")
		return
	}
	defer rows.Close()

	vendors := make([]core.Vendor, 0)
	for rows.Next() {
		var v core.Vendor
		rows.Scan(&v.ID, &v.OwnerID, &v.Name, &v.Status, &v.Balance, &v.TotalOrders, &v.Rating, &v.CreatedAt)
		vendors = append(vendors, v)
	}
	if err := rows.Err(); err != nil {
		logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to load data")
		return
	}

	respondJSON(w, http.StatusOK, vendors)
}

// ApproveVendor approves a vendor (admin)
func (h *VendorHandler) ApproveVendor(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	_, err := h.db.Exec(`UPDATE vendors SET status = 'active', updated_at = NOW() WHERE id = $1`, id)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to approve vendor")
		return
	}

	// Broadcast
	if h.hub != nil {
		h.hub.BroadcastToAdmins(map[string]interface{}{
			"type":  "admin_event",
			"event": "vendor_approved",
			"data": map[string]interface{}{
				"vendor_id": id,
				"timestamp": time.Now(),
			},
		})
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Vendor approved"})
}

// SuspendVendor suspends a vendor (admin)
func (h *VendorHandler) SuspendVendor(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))
	_, err := h.db.Exec(`UPDATE vendors SET status = 'suspended', updated_at = NOW() WHERE id = $1`, id)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to suspend vendor")
		return
	}
	respondJSON(w, http.StatusOK, map[string]string{"message": "Vendor suspended"})
}

// AdminGetStats returns platform stats (admin)
func (h *VendorHandler) AdminGetStats(w http.ResponseWriter, r *http.Request) {
	var stats core.DashboardStats
	h.db.QueryRow(`SELECT COUNT(*) FROM vendors WHERE status = 'active'`).Scan(&stats.TotalVendors)
	h.db.QueryRow(`SELECT COUNT(*) FROM users`).Scan(&stats.TotalUsers)
	h.db.QueryRow(`SELECT COUNT(*) FROM users WHERE verification_status = 'pending'`).Scan(&stats.PendingUsers)
	h.db.QueryRow(`SELECT COUNT(*) FROM products WHERE is_available = true`).Scan(&stats.TotalProducts)
	h.db.QueryRow(`SELECT COUNT(*) FROM orders WHERE created_at > NOW() - INTERVAL '30 days'`).Scan(&stats.OrdersThisMonth)
	h.db.QueryRow(`SELECT COALESCE(SUM(platform_fee), 0) FROM orders WHERE status = 'delivered' AND created_at > NOW() - INTERVAL '30 days'`).Scan(&stats.RevenueThisMonth)
	h.db.QueryRow(`SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status = 'delivered'`).Scan(&stats.TotalRevenue)

	h.db.QueryRow(`SELECT COUNT(*) FROM orders`).Scan(&stats.TotalOrders)
	h.db.QueryRow(`SELECT COUNT(*) FROM orders WHERE status = 'pending'`).Scan(&stats.PendingOrders)
	h.db.QueryRow(`SELECT COUNT(*) FROM vendor_payouts WHERE status = 'pending'`).Scan(&stats.PendingPayout)

	// Average Service Rating (across all vendors)
	h.db.QueryRow(`SELECT COALESCE(AVG(rating), 5.0) FROM vendors WHERE status = 'active'`).Scan(&stats.ServiceRating)

	// Sales History (Last 12 Months)
	stats.SalesHistory = make([]core.SalesStat, 0)
	rows, err := h.db.Query(`
		SELECT TO_CHAR(created_at, 'Mon'), COALESCE(SUM(total_amount), 0)
		FROM orders
		WHERE status = 'delivered' AND created_at > NOW() - INTERVAL '12 months'
		GROUP BY TO_CHAR(created_at, 'Mon'), DATE_TRUNC('month', created_at)
		ORDER BY DATE_TRUNC('month', created_at)
	`)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var s core.SalesStat
			if err := rows.Scan(&s.Date, &s.Amount); err == nil {
				stats.SalesHistory = append(stats.SalesHistory, s)
			}
		}
		if err := rows.Err(); err != nil {
			logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
			respondError(w, http.StatusInternalServerError, "Failed to load data")
			return
		}
	}

	// Top Products (by Revenue)
	stats.TopProducts = make([]core.TopProductStats, 0)
	topRows, err := h.db.Query(`
		SELECT p.id, p.name, v.name, COALESCE(SUM(oi.quantity), 0), COALESCE(SUM(oi.total_price), 0)
		FROM order_items oi
		JOIN products p ON oi.product_id = p.id
		JOIN vendors v ON p.vendor_id = v.id
		JOIN orders so ON oi.order_id = so.id
		WHERE so.status IN ('delivered', 'shipped', 'processing')
		GROUP BY p.id, p.name, v.name
		ORDER BY SUM(oi.total_price) DESC
		LIMIT 5
	`)
	if err == nil {
		defer topRows.Close()
		for topRows.Next() {
			var tp core.TopProductStats
			if err := topRows.Scan(&tp.ID, &tp.Name, &tp.VendorName, &tp.TotalSold, &tp.Revenue); err == nil {
				stats.TopProducts = append(stats.TopProducts, tp)
			}
		}
		if err := topRows.Err(); err != nil {
			logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
			respondError(w, http.StatusInternalServerError, "Failed to load data")
			return
		}
	}

	respondJSON(w, http.StatusOK, stats)
}

// AdminUpdateVendor updates any vendor (admin)
func (h *VendorHandler) AdminUpdateVendor(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))

	var req struct {
		Name           string  `json:"name"`
		ContactName    string  `json:"contact_name"`
		ContactEmail   string  `json:"contact_email"`
		Description    string  `json:"description"`
		CommissionRate float64 `json:"commission_rate"`
		Status         string  `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request")
		return
	}

	_, err := h.db.Exec(`
		UPDATE vendors 
		SET name = $1, contact_name = $2, contact_email = $3, description = $4, 
		    commission_rate = $5, status = $6, updated_at = NOW()
		WHERE id = $7
	`, req.Name, req.ContactName, req.ContactEmail, req.Description, req.CommissionRate, req.Status, id)

	if err != nil {
		logger.FromContext(r.Context()).Error("admin update vendor failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to update vendor")
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Vendor updated successfully"})
}

// AdminGetVendorPerformance returns vendor performance metrics (admin)
func (h *VendorHandler) AdminGetVendorPerformance(w http.ResponseWriter, r *http.Request) {
	type VendorPerf struct {
		ID               int     `json:"id"`
		Name             string  `json:"name"`
		TotalSales       float64 `json:"total_sales"`
		TotalOrders      int     `json:"total_orders"`
		Rating           float64 `json:"rating"`
		HealthStatus     string  `json:"health_status"` // excellent, needs_improvement, at_risk
		AvgDeliveryHours float64 `json:"avg_delivery_hours"`
	}

	rows, err := h.db.Query(`
		SELECT v.id, v.name, v.rating, v.total_orders,
		       COALESCE(SUM(o.total_amount), 0) as total_sales,
		       COALESCE(AVG(EXTRACT(EPOCH FROM (o.actual_delivery_date - o.created_at))/3600), 0) as avg_delivery_hours
		FROM vendors v
		LEFT JOIN orders o ON v.id = o.vendor_id AND o.status = 'delivered'
		WHERE v.status = 'active'
		GROUP BY v.id, v.name, v.rating, v.total_orders
		ORDER BY total_sales DESC
	`)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get vendor performance")
		return
	}
	defer rows.Close()

	var performance []VendorPerf
	for rows.Next() {
		var p VendorPerf
		if err := rows.Scan(&p.ID, &p.Name, &p.Rating, &p.TotalOrders, &p.TotalSales, &p.AvgDeliveryHours); err != nil {
			continue
		}

		// Determine Health Status
		if p.Rating >= 4.5 && p.AvgDeliveryHours < 48 {
			p.HealthStatus = "excellent"
		} else if p.Rating < 4.0 || p.AvgDeliveryHours > 72 {
			p.HealthStatus = "at_risk"
		} else {
			p.HealthStatus = "needs_improvement"
		}

		performance = append(performance, p)
	}
	if err := rows.Err(); err != nil {
		logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to load data")
		return
	}

	if performance == nil {
		performance = []VendorPerf{}
	}

	respondJSON(w, http.StatusOK, performance)
}

// AdminCreateProduct creates a product on behalf of a vendor
func (h *VendorHandler) AdminCreateProduct(w http.ResponseWriter, r *http.Request) {
	var req struct {
		VendorID       int     `json:"vendor_id"`
		SKU            string  `json:"sku"`
		Name           string  `json:"name"`
		Description    string  `json:"description"`
		Unit           string  `json:"unit"`
		UnitType       string  `json:"unit_type"`
		UnitsPerCase   int     `json:"units_per_case"`
		BenchmarkPrice float64 `json:"benchmark_price"`
		OurPrice       float64 `json:"our_price"`
		UnitPrice      float64 `json:"unit_price"`
		WholesaleCost  float64 `json:"wholesale_cost"`
		MinGroupQty    int     `json:"min_group_qty"`
		MinOrderQty    int     `json:"min_order_qty"`
		StockQuantity  int     `json:"stock_quantity"`
		StockQty       int     `json:"stock_qty"`
		CategoryName   string  `json:"category_name"`
		ImageURL       string  `json:"image_url"`
		IsAvailable    *bool   `json:"is_available"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request")
		return
	}

	if req.VendorID == 0 {
		respondError(w, http.StatusBadRequest, "vendor_id is required")
		return
	}

	// Logic duplication from CreateProduct - refactor ideally, but keeping inline for now
	unitType := req.UnitType
	if unitType == "" {
		unitType = req.Unit
	}
	unitsPerCase := req.UnitsPerCase
	benchmark := req.BenchmarkPrice
	unitPrice := req.UnitPrice
	if unitPrice == 0 {
		unitPrice = req.OurPrice
	}
	wholesale := req.WholesaleCost
	minOrder := req.MinOrderQty
	if minOrder == 0 {
		minOrder = req.MinGroupQty
	}
	stockQty := req.StockQty
	if stockQty == 0 {
		stockQty = req.StockQuantity
	}
	isAvailable := true
	if req.IsAvailable != nil {
		isAvailable = *req.IsAvailable
	}

	var id int
	err := h.db.QueryRow(`
		INSERT INTO products (
		    vendor_id, sku, name, description, unit_type, units_per_case, benchmark_price,
		    unit_price, wholesale_cost, min_order_qty, stock_qty, category_id, image_url, is_available, is_active, created_at, updated_at
		) VALUES (
		    $1, $2, $3, $4, $5, $6, $7,
		    $8, $9, $10, $11,
		    (SELECT id FROM categories WHERE name = $12 LIMIT 1), $13, $14, true, NOW(), NOW()
		) RETURNING id
	`, req.VendorID, req.SKU, req.Name, req.Description, unitType, unitsPerCase, benchmark, unitPrice, wholesale, minOrder, stockQty, req.CategoryName, req.ImageURL, isAvailable).Scan(&id)

	if err != nil {
		if isDuplicate(err) {
			respondError(w, http.StatusBadRequest, "SKU already exists")
			return
		}
		logger.FromContext(r.Context()).Error("admin create product failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to create product")
		return
	}

	// Fetch created product
	var p core.Product
	err = h.db.QueryRow(`
		SELECT id, vendor_id, name, sku, COALESCE(description, ''), unit_price, unit_type,
		       stock_qty, min_order_qty, COALESCE((SELECT name FROM categories WHERE id = products.category_id), ''), COALESCE(image_url, ''), is_available, is_active
		FROM products WHERE id = $1
	`, id).Scan(
		&p.ID, &p.VendorID, &p.Name, &p.SKU, &p.Description, &p.UnitPrice, &p.UnitType,
		&p.StockQty, &p.MinOrderQty, &p.Category, &p.ImageURL, &p.IsAvailable, &p.IsActive,
	)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch created product")
		return
	}

	respondJSON(w, http.StatusCreated, p)
}

// AdminImportProducts imports products from CSV for a specific vendor
func (h *VendorHandler) AdminImportProducts(w http.ResponseWriter, r *http.Request) {
	// Parse multipart form (10 MB limit)
	if err := r.ParseMultipartForm(10 << 20); err != nil {
		respondError(w, http.StatusBadRequest, "File too large")
		return
	}

	vendorIDStr := r.FormValue("vendor_id")
	vendorID, err := strconv.Atoi(vendorIDStr)
	if err != nil || vendorID == 0 {
		respondError(w, http.StatusBadRequest, "Valid vendor_id is required")
		return
	}

	file, _, err := r.FormFile("file")
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid file")
		return
	}
	defer file.Close()

	reader := csv.NewReader(file)
	records, err := reader.ReadAll()
	if err != nil {
		respondError(w, http.StatusBadRequest, "Failed to parse CSV")
		return
	}

	if len(records) < 2 {
		respondError(w, http.StatusBadRequest, "CSV is empty or missing header")
		return
	}

	products, err := productsFromCSV(records, vendorID)
	if err != nil {
		respondError(w, http.StatusBadRequest, err.Error())
		return
	}

	if len(products) == 0 {
		respondError(w, http.StatusBadRequest, "No valid products found")
		return
	}

	if err := h.productService.CreateProducts(products); err != nil {
		if isDuplicate(err) {
			respondError(w, http.StatusBadRequest, "A SKU in the file already exists; nothing was imported")
			return
		}
		logger.FromContext(r.Context()).Error("product import failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to create products")
		return
	}

	respondJSON(w, http.StatusCreated, map[string]int{"count": len(products)})
}

// CreateVariant creates a new variant for a product
func (h *VendorHandler) CreateVariant(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	productID, _ := strconv.Atoi(chi.URLParam(r, "id"))

	// Verify product belongs to vendor
	var count int
	err := h.db.QueryRow("SELECT COUNT(*) FROM products WHERE id = $1 AND vendor_id = $2", productID, vendorID).Scan(&count)
	if err != nil || count == 0 {
		respondError(w, http.StatusNotFound, "Product not found or access denied")
		return
	}

	var req core.Variant
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request")
		return
	}

	req.ProductID = productID
	req.IsActive = true // Default to active

	variant, err := h.productService.CreateVariant(req)
	if err != nil {
		// Handle unique constraint on SKU
		if isDuplicate(err) {
			respondError(w, http.StatusBadRequest, "Variant SKU already exists")
			return
		}
		respondError(w, http.StatusInternalServerError, "Failed to create variant")
		return
	}

	respondJSON(w, http.StatusCreated, variant)
}

// UpdateVariant updates a variant
func (h *VendorHandler) UpdateVariant(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	variantID, _ := strconv.Atoi(chi.URLParam(r, "id"))

	// Verify variant belongs to vendor's product
	var productID int
	err := h.db.QueryRow(`
		SELECT p.id 
		FROM product_variants v
		JOIN products p ON v.product_id = p.id
		WHERE v.id = $1 AND p.vendor_id = $2
	`, variantID, vendorID).Scan(&productID)

	if err != nil {
		respondError(w, http.StatusNotFound, "Variant not found or access denied")
		return
	}

	var req core.Variant
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request")
		return
	}

	req.ID = variantID
	req.ProductID = productID // Ensure ID is correct for cache invalidation

	variant, err := h.productService.UpdateVariant(req)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update variant")
		return
	}

	respondJSON(w, http.StatusOK, variant)
}

// DeleteVariant deletes a variant
func (h *VendorHandler) DeleteVariant(w http.ResponseWriter, r *http.Request) {
	vendorID := GetVendorID(r)
	variantID, _ := strconv.Atoi(chi.URLParam(r, "id"))

	// Verify ownership
	var count int
	err := h.db.QueryRow(`
		SELECT COUNT(*) 
		FROM product_variants v
		JOIN products p ON v.product_id = p.id
		WHERE v.id = $1 AND p.vendor_id = $2
	`, variantID, vendorID).Scan(&count)

	if err != nil || count == 0 {
		respondError(w, http.StatusNotFound, "Variant not found or access denied")
		return
	}

	if err := h.productService.DeleteVariant(variantID); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete variant")
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Variant deleted"})
}
