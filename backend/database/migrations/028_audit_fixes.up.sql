-- P0/P1 audit fixes: token revocation, order variant tracking, stock safety
-- Date: 2026-09-30

-- P1.2: token_version for JWT revocation (bumped on password change)
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

-- P2.1: preserve variant selection on order items
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS variant_id INTEGER REFERENCES product_variants(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_order_items_variant_id ON order_items(variant_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- P0.3: index stock columns used by conditional-update inventory guards
CREATE INDEX IF NOT EXISTS idx_products_stock_qty ON products(stock_qty) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_product_variants_stock_qty ON product_variants(stock_qty) WHERE is_active = TRUE;

-- Webhook/cart performance: payment status lookups
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_user_vendor ON orders(user_id, vendor_id);
