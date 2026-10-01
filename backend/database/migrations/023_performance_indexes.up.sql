-- Migration: Add critical performance indexes for cart operations and reorder service
-- Date: 2026-01-21
-- Purpose: Reduce query latency by ~30% for cart operations and support efficient reorder calculations

-- Index for cart lookups by user
CREATE INDEX IF NOT EXISTS idx_carts_user_id ON carts(user_id);

-- Index for cart items by cart
CREATE INDEX IF NOT EXISTS idx_cart_items_cart_id ON cart_items(cart_id);

-- Composite index for product tier pricing lookups (optimized for DESC order)
CREATE INDEX IF NOT EXISTS idx_product_tiers_lookup ON product_tiers(product_id, min_qty DESC);

-- Partial index for active products by vendor
CREATE INDEX IF NOT EXISTS idx_products_vendor_active ON products(vendor_id) WHERE is_active = true;

-- Composite index for order history queries (used by reorder service)
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders(user_id, created_at DESC);

-- Index for order items by product (used by reorder service to calculate purchase patterns)
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);

-- Verify indexes were created
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE indexname IN (
    'idx_carts_user_id',
    'idx_cart_items_cart_id',
    'idx_product_tiers_lookup',
    'idx_products_vendor_active',
    'idx_orders_user_created',
    'idx_order_items_product'
)
ORDER BY tablename, indexname;
