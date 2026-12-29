package core

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/buyinggroup/platform/internal/cache"
)

// CartService handles shopping cart operations with split-cart logic
type CartService struct {
	db    *sql.DB
	cache *cache.ProductCache
}

// NewCartService creates a new CartService instance
func NewCartService(db *sql.DB, cache *cache.ProductCache) *CartService {
	return &CartService{db: db, cache: cache}
}

// GetOrCreateCart gets or creates a cart for a user
func (s *CartService) GetOrCreateCart(ctx context.Context, userID int) (*Cart, error) {
	var cart Cart

	err := s.db.QueryRowContext(ctx, `
		SELECT id, user_id, created_at, updated_at
		FROM carts
		WHERE user_id = $1
	`, userID).Scan(&cart.ID, &cart.UserID, &cart.CreatedAt, &cart.UpdatedAt)

	if err == sql.ErrNoRows {
		// Create new cart
		err = s.db.QueryRowContext(ctx, `
			INSERT INTO carts (user_id, created_at, updated_at)
			VALUES ($1, NOW(), NOW())
			RETURNING id, user_id, created_at, updated_at
		`, userID).Scan(&cart.ID, &cart.UserID, &cart.CreatedAt, &cart.UpdatedAt)

		if err != nil {
			return nil, fmt.Errorf("failed to create cart: %w", err)
		}
	} else if err != nil {
		return nil, fmt.Errorf("failed to get cart: %w", err)
	}

	// Load cart items
	items, err := s.getCartItems(ctx, cart.ID)
	if err != nil {
		return nil, err
	}
	cart.Items = items

	// Build vendor sub-carts
	cart.VendorCarts = s.buildVendorSubCarts(items)
	cart.TotalItems = len(items)
	cart.TotalAmount = s.calculateTotal(items)
	cart.Subtotal = cart.TotalAmount // Frontend compatibility

	return &cart, nil
}

// AddItem adds a product (and optional variant) to the cart
func (s *CartService) AddItem(ctx context.Context, userID int, productID int, variantID *int, quantity int) (*Cart, error) {

	// Get or create cart
	cart, err := s.GetOrCreateCart(ctx, userID)
	if err != nil {
		return nil, err
	}

	// 1. Get Product Details (Simpler Query)
	var product Product
	var vendorID int
	var variant Variant

	// Fetch Product
	err = s.db.QueryRowContext(ctx, `
		SELECT id, vendor_id, unit_price, COALESCE(min_order_qty, 1), COALESCE(max_order_qty, 0), COALESCE(stock_qty, 0), is_available, name
		FROM products 
		WHERE id = $1 AND is_active = true AND is_available = true
	`, productID).Scan(
		&product.ID, &vendorID, &product.UnitPrice, &product.MinOrderQty, &product.MaxOrderQty, &product.StockQty, &product.IsAvailable, &product.Name,
	)

	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("%w or unavailable", ErrProductNotFound)
	} else if err != nil {
		return nil, err
	}

	// Fetch Variant if specified
	finalPrice := product.UnitPrice
	finalStock := product.StockQty

	if variantID != nil && *variantID > 0 {
		err = s.db.QueryRowContext(ctx, `
			SELECT id, price, stock_qty, name
			FROM product_variants
			WHERE id = $1 AND product_id = $2 AND is_active = true
		`, *variantID, productID).Scan(&variant.ID, &variant.Price, &variant.StockQty, &variant.Name)

		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("%w: variant not found or unavailable", ErrProductNotFound)
		} else if err != nil {
			return nil, err
		}

		finalPrice = variant.Price
		finalStock = variant.StockQty
		// Override product name for error messages logic if needed, but keeping separate logic is cleaner
	}

	// Validate quantity
	if quantity < product.MinOrderQty {
		return nil, fmt.Errorf("%w: minimum order quantity for %s is %d", ErrInvalidQuantity, product.Name, product.MinOrderQty)
	}
	if product.MaxOrderQty > 0 && quantity > product.MaxOrderQty { // 0 = no limit
		return nil, fmt.Errorf("%w: maximum order quantity for %s is %d", ErrInvalidQuantity, product.Name, product.MaxOrderQty)
	}
	if quantity > finalStock {
		return nil, fmt.Errorf("%w: only %d units available", ErrInsufficientStock, finalStock)
	}

	// Volume tiers apply to base products only; a variant uses its own price.

	if variantID == nil {
		tiers, _ := s.getTiers(ctx, productID)
		for _, t := range tiers {
			if quantity >= t.MinQty {
				finalPrice = t.Price
				break
			}
		}
	}

	// Upsert cart item with calculated price
	// Upsert cart item with calculated price
	// NOTE: We rely on partial unique index:
	// (cart_id, product_id) WHERE variant_id IS NULL
	// (cart_id, product_id, variant_id) WHERE variant_id IS NOT NULL

	// Upsert cart item with calculated price
	if variantID != nil {
		// Variant Case
		_, err = s.db.ExecContext(ctx, `
			INSERT INTO cart_items (cart_id, product_id, variant_id, vendor_id, quantity, unit_price, created_at, updated_at)
			VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
			ON CONFLICT (cart_id, product_id, variant_id) WHERE variant_id IS NOT NULL
			DO UPDATE SET quantity = $5, unit_price = $6, updated_at = NOW()
		`, cart.ID, productID, variantID, vendorID, quantity, finalPrice)
	} else {
		// Standard Product Case
		_, err = s.db.ExecContext(ctx, `
			INSERT INTO cart_items (cart_id, product_id, vendor_id, quantity, unit_price, created_at, updated_at)
			VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
			ON CONFLICT (cart_id, product_id) WHERE variant_id IS NULL
			DO UPDATE SET quantity = $4, unit_price = $5, updated_at = NOW()
		`, cart.ID, productID, vendorID, quantity, finalPrice)
	}

	if err != nil {
		return nil, fmt.Errorf("failed to add item to cart: %w", err)
	}

	// Return updated cart
	return s.GetOrCreateCart(ctx, userID)
}

// UpdateItemQuantity updates the quantity of an item in the cart
func (s *CartService) UpdateItemQuantity(ctx context.Context, userID int, productID int, variantID *int, quantity int) (*Cart, error) {
	if quantity <= 0 {
		return s.RemoveItem(ctx, userID, productID, variantID)
	}
	return s.AddItem(ctx, userID, productID, variantID, quantity)
}

// RemoveItem removes an item from the cart
func (s *CartService) RemoveItem(ctx context.Context, userID int, productID int, variantID *int) (*Cart, error) {
	cart, err := s.GetOrCreateCart(ctx, userID)
	if err != nil {
		return nil, err
	}

	if variantID != nil {
		_, err = s.db.ExecContext(ctx, `
			DELETE FROM cart_items
			WHERE cart_id = $1 AND product_id = $2 AND variant_id = $3
		`, cart.ID, productID, *variantID)
	} else {
		_, err = s.db.ExecContext(ctx, `
			DELETE FROM cart_items
			WHERE cart_id = $1 AND product_id = $2 AND variant_id IS NULL
		`, cart.ID, productID)
	}

	if err != nil {
		return nil, fmt.Errorf("failed to remove item: %w", err)
	}

	return s.GetOrCreateCart(ctx, userID)
}

// ClearCart removes all items from the cart
func (s *CartService) ClearCart(ctx context.Context, userID int) error {
	cart, err := s.GetOrCreateCart(ctx, userID)
	if err != nil {
		return err
	}

	_, err = s.db.ExecContext(ctx, `DELETE FROM cart_items WHERE cart_id = $1`, cart.ID)
	return err
}

// ClearVendorItems removes all items from a specific vendor in the cart
func (s *CartService) ClearVendorItems(ctx context.Context, userID int, vendorID int) error {
	cart, err := s.GetOrCreateCart(ctx, userID)
	if err != nil {
		return err
	}

	_, err = s.db.ExecContext(ctx, `
		DELETE FROM cart_items 
		WHERE cart_id = $1 AND vendor_id = $2
	`, cart.ID, vendorID)
	return err
}

// vendorItems returns what the buyer has in the cart from one vendor.
func (s *CartService) vendorItems(ctx context.Context, userID, vendorID int) ([]CartItem, error) {
	cart, err := s.GetOrCreateCart(ctx, userID)
	if err != nil {
		return nil, err
	}
	for _, vc := range cart.VendorCarts {
		if vc.VendorID == vendorID {
			return vc.Items, nil
		}
	}
	return nil, nil
}

// restoreVendorItems makes items all that the cart holds from one vendor.
func (s *CartService) restoreVendorItems(ctx context.Context, userID, vendorID int, items []CartItem) error {
	cart, err := s.GetOrCreateCart(ctx, userID)
	if err != nil {
		return err
	}
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.ExecContext(ctx, `DELETE FROM cart_items WHERE cart_id = $1 AND vendor_id = $2`, cart.ID, vendorID); err != nil {
		return err
	}
	for _, it := range items {
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO cart_items (cart_id, product_id, variant_id, vendor_id, quantity, unit_price, created_at, updated_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
		`, cart.ID, it.ProductID, it.VariantID, vendorID, it.Quantity, it.UnitPrice, it.CreatedAt); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// ValidateCheckout validates that a vendor sub-cart meets requirements
func (s *CartService) ValidateCheckout(ctx context.Context, userID int, vendorID int) (*VendorSubCart, error) {
	cart, err := s.GetOrCreateCart(ctx, userID)
	if err != nil {
		return nil, err
	}

	// Find the vendor sub-cart
	for _, vc := range cart.VendorCarts {
		if vc.VendorID == vendorID {
			if !vc.MeetsMinimum {
				return &vc, fmt.Errorf("%w: £%.2f for %s. Add £%.2f more", ErrMinimumNotMet, vc.MinOrderValue, vc.VendorName, vc.AmountNeeded)
			}
			return &vc, nil
		}
	}

	return nil, ErrEmptyVendorCart
}

// GetCheckoutableVendors returns vendor sub-carts that meet minimum order requirements
func (s *CartService) GetCheckoutableVendors(ctx context.Context, userID int) ([]VendorSubCart, error) {
	cart, err := s.GetOrCreateCart(ctx, userID)
	if err != nil {
		return nil, err
	}

	var checkoutable []VendorSubCart
	for _, vc := range cart.VendorCarts {
		if vc.MeetsMinimum {
			checkoutable = append(checkoutable, vc)
		}
	}

	return checkoutable, nil
}

// Helper: Get cart items with product and vendor details
func (s *CartService) getCartItems(ctx context.Context, cartID int) ([]CartItem, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT 
			ci.id, ci.cart_id, ci.product_id, ci.vendor_id, ci.quantity, ci.unit_price, ci.created_at, ci.updated_at,
			p.name, COALESCE(p.sku, ''), COALESCE(p.image_url, ''), COALESCE(p.unit_type, 'unit'),
			v.name as vendor_name, COALESCE(v.min_order_value, 0),
			ci.variant_id, pv.name as variant_name
		FROM cart_items ci
		JOIN products p ON ci.product_id = p.id
		JOIN vendors v ON ci.vendor_id = v.id
		LEFT JOIN product_variants pv ON ci.variant_id = pv.id
		WHERE ci.cart_id = $1
		ORDER BY v.name, p.name
	`, cartID)

	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []CartItem
	for rows.Next() {
		var item CartItem
		var productName, productSKU, productImageURL, productUnit, vendorName string
		var vendorMinOrder float64
		var variantID *int
		var variantName sql.NullString // Variant name might be null

		err := rows.Scan(
			&item.ID, &item.CartID, &item.ProductID, &item.VendorID, &item.Quantity, &item.UnitPrice, &item.CreatedAt, &item.UpdatedAt,
			&productName, &productSKU, &productImageURL, &productUnit,
			&vendorName, &vendorMinOrder,
			&variantID, &variantName,
		)
		if err != nil {
			return nil, err
		}

		item.VendorName = vendorName
		item.Product = &Product{
			ID:         item.ProductID,
			Name:       productName,
			SKU:        productSKU,
			ImageURL:   productImageURL,
			UnitType:   productUnit,
			UnitPrice:  item.UnitPrice,
			OurPrice:   item.UnitPrice, // Frontend compatibility
			VendorName: vendorName,     // Frontend compatibility
		}

		item.VariantID = variantID
		if variantID != nil && variantName.Valid {
			// Populate variant info
			item.Variant = &Variant{
				ID:   *variantID,
				Name: variantName.String,
				// other fields maybe not needed for list view, or add to query if needed
			}
			// Should we append variant name to product name for display?
			// Frontend can handle it.
		}

		item.Vendor = &Vendor{
			ID:            item.VendorID,
			Name:          vendorName,
			MinOrderValue: vendorMinOrder,
		}

		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return items, nil
}

// Helper: Build vendor sub-carts from cart items
func (s *CartService) buildVendorSubCarts(items []CartItem) []VendorSubCart {
	vendorMap := make(map[int]*VendorSubCart)

	for _, item := range items {
		vc, exists := vendorMap[item.VendorID]
		if !exists {
			vc = &VendorSubCart{
				VendorID:      item.VendorID,
				VendorName:    item.Vendor.Name,
				MinOrderValue: item.Vendor.MinOrderValue,
				Items:         []CartItem{},
			}
			vendorMap[item.VendorID] = vc
		}

		vc.Items = append(vc.Items, item)
		// In pence, as the order itself: sums of floats miss an exact minimum.
		vc.Subtotal = FromMinorUnits(ToMinorUnits(vc.Subtotal) + ToMinorUnits(item.UnitPrice)*int64(item.Quantity))
	}

	var result []VendorSubCart
	for _, vc := range vendorMap {
		vc.MeetsMinimum = ToMinorUnits(vc.Subtotal) >= ToMinorUnits(vc.MinOrderValue)
		if !vc.MeetsMinimum {
			vc.AmountNeeded = vc.MinOrderValue - vc.Subtotal
		}
		result = append(result, *vc)
	}

	return result
}

// Helper: Calculate cart total
func (s *CartService) calculateTotal(items []CartItem) float64 {
	var total float64
	for _, item := range items {
		total += item.UnitPrice * float64(item.Quantity)
	}
	return total
}

// getTiers fetches pricing tiers with caching
func (s *CartService) getTiers(ctx context.Context, productID int) ([]cache.Tier, error) {
	// 1. Try Cache
	if s.cache != nil {
		tiers, err := s.cache.GetProductTiers(ctx, productID)
		if err == nil && tiers != nil {
			return tiers, nil
		}
	}

	// 2. Fallback DB
	rows, err := s.db.QueryContext(ctx, "SELECT min_qty, unit_price FROM product_tiers WHERE product_id = $1 ORDER BY min_qty DESC", productID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var dbTiers []cache.Tier
	for rows.Next() {
		var t cache.Tier
		if err := rows.Scan(&t.MinQty, &t.Price); err != nil {
			return nil, err
		}
		dbTiers = append(dbTiers, t)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// 3. Populate Cache
	if s.cache != nil {
		_ = s.cache.SetProductTiers(ctx, productID, dbTiers)
	}

	return dbTiers, nil
}
