-- Fix for order_items VAT fields
-- Run this to add VAT fields to the base order_items table

ALTER TABLE order_items
ADD COLUMN IF NOT EXISTS vat_rate NUMERIC(5,2) DEFAULT 20.00,
ADD COLUMN IF NOT EXISTS vat_amount NUMERIC(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS price_ex_vat NUMERIC(10,2);

COMMENT ON COLUMN order_items.vat_rate IS 'VAT rate applied to this item (20.00, 5.00, 0.00)';
COMMENT ON COLUMN order_items.vat_amount IS 'VAT amount for this line item';
COMMENT ON COLUMN order_items.price_ex_vat IS 'Unit price excluding VAT';
