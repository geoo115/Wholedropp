-- Rollback for 028_audit_fixes (data-preserving: indexes first, columns last)

DROP INDEX IF EXISTS idx_orders_user_vendor;
DROP INDEX IF EXISTS idx_orders_payment_status;
DROP INDEX IF EXISTS idx_product_variants_stock_qty;
DROP INDEX IF EXISTS idx_products_stock_qty;
DROP INDEX IF EXISTS idx_order_items_order_id;
DROP INDEX IF EXISTS idx_order_items_variant_id;
ALTER TABLE order_items DROP COLUMN IF EXISTS variant_id;
ALTER TABLE users DROP COLUMN IF EXISTS token_version;
