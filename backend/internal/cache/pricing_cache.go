package cache

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	platform "github.com/buyinggroup/platform/internal/platform/cache"
)

// Tier represents a pricing tier
type Tier struct {
	MinQty int     `json:"min_qty"`
	Price  float64 `json:"price"`
}

// ProductCache handles caching of pricing and product data
type ProductCache struct {
	redis *platform.RedisCache
}

// NewProductCache creates a new ProductCache
func NewProductCache(redis *platform.RedisCache) *ProductCache {
	return &ProductCache{redis: redis}
}

// GetProductTiers retrieves tiers from cache
func (c *ProductCache) GetProductTiers(ctx context.Context, productID int) ([]Tier, error) {
	key := fmt.Sprintf("product:%d:tiers", productID)
	val, err := c.redis.Get(ctx, key)
	if err != nil {
		return nil, err
	}

	var tiers []Tier
	if err := json.Unmarshal([]byte(val), &tiers); err != nil {
		return nil, err
	}
	return tiers, nil
}

// SetProductTiers caches tiers
func (c *ProductCache) SetProductTiers(ctx context.Context, productID int, tiers []Tier) error {
	key := fmt.Sprintf("product:%d:tiers", productID)
	data, err := json.Marshal(tiers)
	if err != nil {
		return err
	}
	return c.redis.Set(ctx, key, data, 1*time.Hour)
}

// InvalidateProductTiers removes tiers from cache
func (c *ProductCache) InvalidateProductTiers(ctx context.Context, productID int) error {
	key := fmt.Sprintf("product:%d:tiers", productID)
	return c.redis.Del(ctx, key)
}

// GetVendorMinOrder retrieves min order value from cache
func (c *ProductCache) GetVendorMinOrder(ctx context.Context, vendorID int) (float64, error) {
	key := fmt.Sprintf("vendor:%d:min_order", vendorID)
	val, err := c.redis.Get(ctx, key)
	if err != nil {
		return 0, err
	}

	var minOrder float64
	// Allow for simple string number parsing? Or generic unmarshal
	// Since redis stores string, json marshaling float is just string representation
	if err := json.Unmarshal([]byte(val), &minOrder); err != nil {
		return 0, err
	}
	return minOrder, nil
}

// SetVendorMinOrder caches min order value
func (c *ProductCache) SetVendorMinOrder(ctx context.Context, vendorID int, amount float64) error {
	key := fmt.Sprintf("vendor:%d:min_order", vendorID)
	data, err := json.Marshal(amount)
	if err != nil {
		return err
	}
	return c.redis.Set(ctx, key, data, 30*time.Minute)
}

// GetProduct retrieves product details
func (c *ProductCache) GetProduct(ctx context.Context, productID int, dest interface{}) error {
	key := fmt.Sprintf("product:%d:details", productID)
	val, err := c.redis.Get(ctx, key)
	if err != nil {
		return err
	}
	return json.Unmarshal([]byte(val), dest)
}

// SetProduct caches product details
func (c *ProductCache) SetProduct(ctx context.Context, productID int, product interface{}) error {
	key := fmt.Sprintf("product:%d:details", productID)
	data, err := json.Marshal(product)
	if err != nil {
		return err
	}
	return c.redis.Set(ctx, key, data, 1*time.Hour)
}

// InvalidateProduct removes product details and tiers from cache
func (c *ProductCache) InvalidateProduct(ctx context.Context, productID int) error {
	// Invalidate tiers
	_ = c.InvalidateProductTiers(ctx, productID)

	key := fmt.Sprintf("product:%d:details", productID)
	return c.redis.Del(ctx, key)
}
