-- Migration: Add client_order_id for offline sync idempotency
-- Date: 2026-01-21

ALTER TABLE orders ADD COLUMN IF NOT EXISTS client_order_id VARCHAR(255) UNIQUE;

CREATE INDEX IF NOT EXISTS idx_orders_client_order_id ON orders(client_order_id) WHERE client_order_id IS NOT NULL;

COMMENT ON COLUMN orders.client_order_id IS 'Client-generated UUID for offline order deduplication';
