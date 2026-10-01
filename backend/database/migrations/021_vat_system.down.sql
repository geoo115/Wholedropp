-- Rollback UK VAT System Migration

-- Drop VAT rates table
DROP TABLE IF EXISTS vat_rates;

-- Remove invoice VAT fields
ALTER TABLE invoices
DROP COLUMN IF EXISTS vat_breakdown,
DROP COLUMN IF EXISTS vat_number,
DROP COLUMN IF EXISTS invoice_date,
DROP COLUMN IF EXISTS pdf_url,
DROP COLUMN IF EXISTS mtd_submitted,
DROP COLUMN IF EXISTS mtd_submission_date;

-- Remove order_items VAT fields
ALTER TABLE order_items
DROP COLUMN IF EXISTS vat_rate,
DROP COLUMN IF EXISTS vat_amount,
DROP COLUMN IF EXISTS price_ex_vat;

-- Remove orders VAT fields
ALTER TABLE orders
DROP COLUMN IF EXISTS vat_breakdown,
DROP COLUMN IF EXISTS vat_total,
DROP COLUMN IF EXISTS subtotal_ex_vat;
