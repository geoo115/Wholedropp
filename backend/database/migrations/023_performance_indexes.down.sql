-- Rollback migration: Remove performance indexes
-- Date: 2026-01-21

DROP INDEX IF EXISTS idx_carts_user_id;
DROP INDEX IF EXISTS idx_cart_items_cart_id;
DROP INDEX IF EXISTS idx_product_tiers_lookup;
DROP INDEX IF EXISTS idx_products_vendor_active;
DROP INDEX IF EXISTS idx_orders_user_created;
DROP INDEX IF EXISTS idx_order_items_product;
