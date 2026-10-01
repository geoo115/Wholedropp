package handlers

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/go-chi/chi/v5"
)

// ProductHandler handles product-related requests
type ProductHandler struct {
	db      *sql.DB
	service *core.ProductService
}

func NewProductHandler(db *sql.DB, service *core.ProductService) *ProductHandler {
	return &ProductHandler{db: db, service: service}
}

// ListProducts returns all available products
func (h *ProductHandler) ListProducts(w http.ResponseWriter, r *http.Request) {
	category := r.URL.Query().Get("category")
	search := r.URL.Query().Get("search")
	vendorID := r.URL.Query().Get("vendor_id")
	limit, _ := GetPaginationParams(r)

	query := `
	SELECT p.id, p.vendor_id, p.name, p.sku, COALESCE(p.description, ''), p.unit_price, p.unit_type, 
	       p.stock_qty, p.min_order_qty, COALESCE(c.name, ''), COALESCE(p.image_url, ''), p.is_available, p.is_active,
	       v.name as vendor_name
	FROM products p
	JOIN vendors v ON p.vendor_id = v.id
	LEFT JOIN categories c ON p.category_id = c.id
	WHERE p.is_available = true AND v.status = 'active' AND p.is_active = true
	`
	args := []interface{}{}
	argNum := 1

	if category != "" {
		query += " AND c.name = $" + strconv.Itoa(argNum)
		args = append(args, category)
		argNum++
	}

	if vendorID != "" {
		query += " AND p.vendor_id = $" + strconv.Itoa(argNum)
		args = append(args, vendorID)
		argNum++
	}

	if search != "" {
		searchTerm := "%" + search + "%"
		query += " AND (p.name ILIKE $" + strconv.Itoa(argNum) + " OR p.description ILIKE $" + strconv.Itoa(argNum) + ")"
		args = append(args, searchTerm)
		argNum++
	}

	query += " ORDER BY c.name, p.name LIMIT $" + strconv.Itoa(argNum)
	args = append(args, limit)

	rows, err := h.db.Query(query, args...)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list products")
		return
	}
	defer rows.Close()

	type ProductWithVendor struct {
		core.Product
		VendorName string `json:"vendor_name"`
	}

	products := make([]ProductWithVendor, 0)
	for rows.Next() {
		var p ProductWithVendor
		err := rows.Scan(&p.ID, &p.VendorID, &p.Name, &p.SKU, &p.Description, &p.UnitPrice, &p.UnitType,
			&p.StockQty, &p.MinOrderQty, &p.CategoryName, &p.ImageURL, &p.IsAvailable, &p.IsActive, &p.VendorName)
		if err != nil {
			continue
		}
		// Map aliased fields for frontend compatibility
		p.Category = p.CategoryName
		p.Price = p.UnitPrice    // Legacy field
		p.OurPrice = p.UnitPrice // Frontend expects 'our_price'
		products = append(products, p)
	}
	if err := rows.Err(); err != nil {
		logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to load data")
		return
	}

	respondJSON(w, http.StatusOK, products)
}

// GetProduct returns a single product
func (h *ProductHandler) GetProduct(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(chi.URLParam(r, "id"))

	product, err := h.service.GetProduct(id)
	if err != nil {
		logger.FromContext(r.Context()).Error("get product failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to get product")
		return
	}
	if product == nil {
		respondError(w, http.StatusNotFound, "Product not found")
		return
	}

	respondJSON(w, http.StatusOK, product)
}

// ListCategories returns all product categories
func (h *ProductHandler) ListCategories(w http.ResponseWriter, r *http.Request) {
	rows, err := h.db.Query(`
	SELECT id, name FROM categories ORDER BY name
	`)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list categories")
		return
	}
	defer rows.Close()

	type CategoryResponse struct {
		ID   int    `json:"id"`
		Name string `json:"name"`
		Slug string `json:"slug"`
	}

	categories := make([]CategoryResponse, 0)
	for rows.Next() {
		var cat CategoryResponse
		rows.Scan(&cat.ID, &cat.Name)
		cat.Slug = strings.ToLower(strings.ReplaceAll(cat.Name, " ", "-"))
		categories = append(categories, cat)
	}
	if err := rows.Err(); err != nil {
		logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to load data")
		return
	}

	respondJSON(w, http.StatusOK, categories)
}

// ListVendorProducts returns products for a specific vendor
func (h *ProductHandler) ListVendorProducts(w http.ResponseWriter, r *http.Request) {
	vendorID, _ := strconv.Atoi(chi.URLParam(r, "id"))

	rows, err := h.db.Query(`
	SELECT p.id, p.vendor_id, p.name, p.sku, COALESCE(p.description, ''), p.unit_price, p.unit_type, 
	       p.stock_qty, p.min_order_qty, COALESCE(c.name, ''), COALESCE(p.image_url, ''), p.is_available, p.is_active
	FROM products p
	LEFT JOIN categories c ON p.category_id = c.id
	WHERE p.vendor_id = $1 AND p.is_available = true AND p.is_active = true
	ORDER BY c.name, p.name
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
			&p.StockQty, &p.MinOrderQty, &p.CategoryName, &p.ImageURL, &p.IsAvailable, &p.IsActive)

		// Map aliased fields
		p.Category = p.CategoryName
		p.Price = p.UnitPrice // Frontend expects 'price' field

		products = append(products, p)
	}
	if err := rows.Err(); err != nil {
		logger.FromContext(r.Context()).Error("reading rows failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to load data")
		return
	}

	respondJSON(w, http.StatusOK, products)
}
