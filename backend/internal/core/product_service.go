package core

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/buyinggroup/platform/internal/cache"
)

// ProductService handles product-related operations including UK features
type ProductService struct {
	db    *sql.DB
	cache *cache.ProductCache
}

// NewProductService creates a new ProductService instance
func NewProductService(db *sql.DB, cache *cache.ProductCache) *ProductService {
	return &ProductService{db: db, cache: cache}
}

// GetProduct retrieves a product by ID with caching
func (s *ProductService) GetProduct(id int) (*Product, error) {
	ctx := context.Background()

	// 1. Try Cache
	var cachedProduct Product
	if s.cache != nil {
		err := s.cache.GetProduct(ctx, id, &cachedProduct)
		if err == nil {
			return &cachedProduct, nil
		}
	}

	// 2. DB Query
	var p Product
	var vendorName string
	// Most product columns are nullable (vendor-created products only set
	// the required ones), so every scanned column is COALESCEd.
	err := s.db.QueryRow(`
		SELECT p.id, p.vendor_id, p.name, p.sku, COALESCE(p.description, ''),
		       p.unit_price, COALESCE(p.benchmark_price, 0), COALESCE(p.unit_type, 'each'), COALESCE(p.units_per_case, 1),
		       COALESCE(p.stock_qty, 0), COALESCE(p.min_order_qty, 1), COALESCE(p.vat_rate, 20), COALESCE(p.barcode, ''),
		       COALESCE(c.name, ''), COALESCE(p.image_url, ''),
		       COALESCE(p.is_available, false), COALESCE(p.is_active, false),
		       v.name as vendor_name, p.category_id, p.updated_at, p.created_at, p.expiry_date,
		       COALESCE(p.is_clearance, false), COALESCE(p.original_price, p.unit_price)
		FROM products p
		JOIN vendors v ON p.vendor_id = v.id
		LEFT JOIN categories c ON p.category_id = c.id
		WHERE p.id = $1
	`, id).Scan(
		&p.ID, &p.VendorID, &p.Name, &p.SKU, &p.Description,
		&p.UnitPrice, &p.BenchmarkPrice, &p.UnitType, &p.UnitsPerCase,
		&p.StockQty, &p.MinOrderQty, &p.VATRate, &p.Barcode,
		&p.CategoryName, &p.ImageURL, &p.IsAvailable, &p.IsActive,
		&vendorName, &p.CategoryID, &p.UpdatedAt, &p.CreatedAt, &p.ExpiryDate, &p.IsClearance, &p.OriginalPrice,
	)
	if err == sql.ErrNoRows {
		return nil, nil // Not found
	} else if err != nil {
		return nil, err
	}

	p.VendorName = vendorName
	p.Category = p.CategoryName
	p.Price = p.UnitPrice
	p.OurPrice = p.UnitPrice

	// Load tiers?
	tiers, _ := s.GetProductTiers(p.ID)
	p.PricingTiers = tiers

	// Load variants?
	variants, _ := s.GetProductVariants(p.ID)
	p.Variants = variants

	// 3. Set Cache
	if s.cache != nil {
		_ = s.cache.SetProduct(ctx, id, p)
	}

	return &p, nil
}

// GetProductByBarcode finds a product by its EAN-13 barcode
// Returns the cheapest option if multiple vendors sell the same product
func (s *ProductService) GetProductByBarcode(barcode string) (*Product, error) {
	if len(barcode) != 13 {
		return nil, fmt.Errorf("invalid EAN-13 barcode: must be 13 digits")
	}

	var product Product
	err := s.db.QueryRow(`
		SELECT p.id, p.vendor_id, p.sku, p.name, COALESCE(p.description, ''), p.category_id,
		       COALESCE(p.unit_type, 'each'), COALESCE(p.units_per_case, 1), COALESCE(p.benchmark_price, 0), p.unit_price, COALESCE(p.wholesale_cost, 0),
		       COALESCE(p.min_order_qty, 1), COALESCE(p.max_order_qty, 0), COALESCE(p.stock_qty, 0), COALESCE(p.low_stock_threshold, 5),
		       COALESCE(p.is_available, false), COALESCE(p.image_url, ''), COALESCE(p.is_active, false), p.created_at, p.updated_at,
		       p.barcode, COALESCE(p.vat_rate, 20), p.expiry_date, COALESCE(p.is_clearance, false), COALESCE(p.original_price, p.unit_price),
		       v.name as vendor_name
		FROM products p
		JOIN vendors v ON p.vendor_id = v.id
		WHERE p.barcode = $1 AND p.is_active = true AND p.is_available = true
		ORDER BY p.unit_price ASC
		LIMIT 1
	`, barcode).Scan(
		&product.ID, &product.VendorID, &product.SKU, &product.Name, &product.Description,
		&product.CategoryID, &product.UnitType, &product.UnitsPerCase, &product.BenchmarkPrice,
		&product.UnitPrice, &product.WholesaleCost, &product.MinOrderQty, &product.MaxOrderQty,
		&product.StockQty, &product.LowStockThreshold, &product.IsAvailable, &product.ImageURL,
		&product.IsActive, &product.CreatedAt, &product.UpdatedAt, &product.Barcode,
		&product.VATRate, &product.ExpiryDate, &product.IsClearance, &product.OriginalPrice,
		&product.VendorName,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	// Copy unit_price to our_price for frontend compatibility
	product.OurPrice = product.UnitPrice
	if err != nil {
		return nil, fmt.Errorf("failed to get product by barcode: %w", err)
	}

	// Load pricing tiers
	product.PricingTiers, _ = s.GetProductTiers(product.ID)

	return &product, nil
}

// GetProductTiers returns volume discount tiers for a product
func (s *ProductService) GetProductTiers(productID int) ([]ProductTier, error) {
	rows, err := s.db.Query(`
		SELECT id, product_id, min_qty, unit_price, created_at
		FROM product_tiers
		WHERE product_id = $1
		ORDER BY min_qty ASC
	`, productID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tiers []ProductTier
	for rows.Next() {
		var tier ProductTier
		err := rows.Scan(&tier.ID, &tier.ProductID, &tier.MinQty, &tier.UnitPrice, &tier.CreatedAt)
		if err != nil {
			return nil, err
		}
		tiers = append(tiers, tier)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return tiers, nil
}

// GetProductVariants returns all variants for a given product
func (s *ProductService) GetProductVariants(productID int) ([]Variant, error) {
	rows, err := s.db.Query(`
        SELECT id, product_id, sku, name, price, stock_qty, attributes, is_active
        FROM product_variants
        WHERE product_id = $1 AND is_active = true
        ORDER BY price ASC
    `, productID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var variants []Variant
	for rows.Next() {
		var v Variant
		// attributes is JSON, scan as string to match struct (or []byte if needed, but struct has string)
		err := rows.Scan(&v.ID, &v.ProductID, &v.SKU, &v.Name, &v.Price, &v.StockQty, &v.Attributes, &v.IsActive)
		if err != nil {
			return nil, err
		}
		variants = append(variants, v)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return variants, nil
}

// GetClearanceProducts returns products that are clearance or near expiry
func (s *ProductService) GetClearanceProducts(limit int) ([]ClearanceProduct, error) {
	rows, err := s.db.Query(`
		SELECT 
			p.id, p.vendor_id, p.sku, p.name, COALESCE(p.description, ''), COALESCE(p.unit_type, 'each'), p.unit_price,
			COALESCE(p.image_url, ''), p.is_clearance, p.original_price, p.expiry_date, p.vat_rate,
			v.name as vendor_name,
			CASE 
				WHEN p.original_price IS NOT NULL AND p.original_price > p.unit_price 
				THEN ROUND(((p.original_price - p.unit_price) / p.original_price) * 100, 0)
				ELSE 0
			END as discount_percent,
			CASE 
				WHEN p.expiry_date IS NOT NULL 
				THEN EXTRACT(DAY FROM (p.expiry_date - CURRENT_DATE))::INT
				ELSE NULL
			END as days_until_expiry
		FROM products p
		JOIN vendors v ON p.vendor_id = v.id
		WHERE p.is_active = true AND p.is_available = true
		  AND (p.is_clearance = true 
		       OR (p.expiry_date IS NOT NULL AND p.expiry_date <= CURRENT_DATE + INTERVAL '60 days'))
		ORDER BY days_until_expiry ASC NULLS LAST, discount_percent DESC
		LIMIT $1
	`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var products []ClearanceProduct
	for rows.Next() {
		var p ClearanceProduct
		var daysUntilExpiry *int
		var originalPrice *float64

		err := rows.Scan(
			&p.ID, &p.VendorID, &p.SKU, &p.Name, &p.Description, &p.UnitType, &p.UnitPrice,
			&p.ImageURL, &p.IsClearance, &originalPrice, &p.ExpiryDate, &p.VATRate,
			&p.CategoryName, &p.DiscountPercentage, &daysUntilExpiry,
		)
		if err != nil {
			return nil, err
		}

		if originalPrice != nil {
			p.OriginalPrice = *originalPrice
		}

		if daysUntilExpiry != nil {
			p.DaysUntilExpiry = *daysUntilExpiry
		}

		// Map alias for frontend compatibility
		p.Price = p.UnitPrice

		products = append(products, p)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return products, nil
}

// GetFrequentItems returns a user's most frequently ordered products
func (s *ProductService) GetFrequentItems(userID int, limit int) ([]FrequentItem, error) {
	rows, err := s.db.Query(`
		SELECT 
			oi.product_id,
			p.name as product_name,
			p.unit_price as current_price,
			p.image_url,
			v.id as vendor_id,
			v.name as vendor_name,
			COUNT(*) as order_count,
			SUM(oi.quantity) as total_quantity,
			ROUND(AVG(oi.quantity)) as avg_quantity,
			MAX(o.created_at) as last_ordered_at
		FROM order_items oi
		JOIN orders o ON oi.order_id = o.id
		JOIN products p ON oi.product_id = p.id
		JOIN vendors v ON p.vendor_id = v.id
		WHERE o.user_id = $1 
		  AND o.status NOT IN ('cancelled', 'refunded')
		  AND p.is_active = true
		GROUP BY oi.product_id, p.name, p.unit_price, p.image_url, v.id, v.name
		ORDER BY order_count DESC, total_quantity DESC
		LIMIT $2
	`, userID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []FrequentItem
	for rows.Next() {
		var item FrequentItem
		err := rows.Scan(
			&item.ProductID, &item.ProductName, &item.CurrentPrice, &item.ImageURL,
			&item.VendorID, &item.VendorName, &item.OrderCount, &item.TotalQuantity,
			&item.AvgQuantity, &item.LastOrderedAt,
		)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}

// CreateProducts creates multiple products in a single transaction
func (s *ProductService) CreateProducts(products []Product) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	stmt, err := tx.Prepare(`
		INSERT INTO products (vendor_id, name, sku, description, unit_price, unit_type, 
			stock_qty, min_order_qty, category_id, image_url, is_available, barcode, 
			vat_rate, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8,
			(SELECT id FROM categories WHERE name = $9 LIMIT 1), $10, $11, $12, $13, NOW(), NOW())
	`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	for _, p := range products {
		_, err := stmt.Exec(
			p.VendorID, p.Name, p.SKU, p.Description, p.UnitPrice, p.UnitType,
			p.StockQty, p.MinOrderQty, p.Category, p.ImageURL, p.IsAvailable,
			p.Barcode, p.VATRate,
		)
		if err != nil {
			return err
		}
	}

	return tx.Commit()
}

// CreateVariant creates a new product variant
func (s *ProductService) CreateVariant(variant Variant) (*Variant, error) {
	err := s.db.QueryRow(`
		INSERT INTO product_variants (product_id, sku, name, price, stock_qty, attributes, is_active, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
		RETURNING id
	`, variant.ProductID, variant.SKU, variant.Name, variant.Price, variant.StockQty, variant.Attributes, variant.IsActive).Scan(&variant.ID)

	if err != nil {
		return nil, fmt.Errorf("failed to create variant: %w", err)
	}

	// Invalidate cache
	if s.cache != nil {
		_ = s.cache.InvalidateProduct(context.Background(), variant.ProductID)
	}

	return &variant, nil
}

// UpdateVariant updates an existing variant
func (s *ProductService) UpdateVariant(variant Variant) (*Variant, error) {
	_, err := s.db.Exec(`
		UPDATE product_variants 
		SET sku = $1, name = $2, price = $3, stock_qty = $4, attributes = $5, is_active = $6, updated_at = NOW()
		WHERE id = $7
	`, variant.SKU, variant.Name, variant.Price, variant.StockQty, variant.Attributes, variant.IsActive, variant.ID)

	if err != nil {
		return nil, fmt.Errorf("failed to update variant: %w", err)
	}

	// Invalidate cache
	if s.cache != nil {
		_ = s.cache.InvalidateProduct(context.Background(), variant.ProductID)
	}

	return &variant, nil
}

// DeleteVariant deletes a variant
func (s *ProductService) DeleteVariant(id int) error {
	var productID int
	err := s.db.QueryRow("DELETE FROM product_variants WHERE id = $1 RETURNING product_id", id).Scan(&productID)
	if err != nil {
		return err
	}

	// Invalidate cache
	if s.cache != nil {
		_ = s.cache.InvalidateProduct(context.Background(), productID)
	}

	return nil
}
