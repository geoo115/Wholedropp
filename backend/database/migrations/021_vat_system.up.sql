-- UK VAT System Migration
-- Adds VAT breakdown fields for MTD compliance

-- Add VAT breakdown fields to orders table
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS vat_breakdown JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS vat_total NUMERIC(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS subtotal_ex_vat NUMERIC(10,2) DEFAULT 0.00;

COMMENT ON COLUMN orders.vat_breakdown IS 'JSON breakdown: {"20": 45.00, "5": 2.50, "0": 0.00, "exempt": 0.00}';
COMMENT ON COLUMN orders.vat_total IS 'Total VAT amount across all rates';
COMMENT ON COLUMN orders.subtotal_ex_vat IS 'Order subtotal excluding VAT';

-- Add VAT fields to order_items (using order_items base table)
ALTER TABLE order_items
ADD COLUMN IF NOT EXISTS vat_rate NUMERIC(5,2) DEFAULT 20.00,
ADD COLUMN IF NOT EXISTS vat_amount NUMERIC(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS price_ex_vat NUMERIC(10,2);

COMMENT ON COLUMN order_items.vat_rate IS 'VAT rate applied to this item (20.00, 5.00, 0.00)';
COMMENT ON COLUMN order_items.vat_amount IS 'VAT amount for this line item';
COMMENT ON COLUMN order_items.price_ex_vat IS 'Unit price excluding VAT';

-- Enhance invoices table for MTD compliance
ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS vat_breakdown JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS vat_number VARCHAR(20),
ADD COLUMN IF NOT EXISTS invoice_date DATE DEFAULT CURRENT_DATE,
ADD COLUMN IF NOT EXISTS pdf_url TEXT,
ADD COLUMN IF NOT EXISTS mtd_submitted BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS mtd_submission_date TIMESTAMP;

COMMENT ON COLUMN invoices.vat_breakdown IS 'VAT breakdown by rate for MTD reporting';
COMMENT ON COLUMN invoices.vat_number IS 'Customer VAT registration number';
COMMENT ON COLUMN invoices.mtd_submitted IS 'Whether invoice has been submitted to HMRC MTD';

-- Create VAT rates lookup table
CREATE TABLE IF NOT EXISTS vat_rates (
    id SERIAL PRIMARY KEY,
    rate_type VARCHAR(20) NOT NULL UNIQUE,
    rate NUMERIC(5,2) NOT NULL,
    description TEXT,
    effective_from DATE NOT NULL,
    effective_to DATE,
    created_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE vat_rates IS 'UK VAT rates lookup table for compliance';

-- Insert UK VAT rates
INSERT INTO vat_rates (rate_type, rate, description, effective_from) VALUES
('standard', 20.00, 'Standard VAT rate for most goods and services', '2011-01-04'),
('reduced', 5.00, 'Reduced rate for energy-saving materials, children''s car seats', '1997-09-01'),
('zero', 0.00, 'Zero-rated for food, books, children''s clothes', '1973-04-01'),
('exempt', 0.00, 'Exempt items like insurance, education', '1973-04-01')
ON CONFLICT (rate_type) DO NOTHING;

-- Create index for faster VAT rate lookups
CREATE INDEX IF NOT EXISTS idx_vat_rates_effective ON vat_rates(effective_from, effective_to);
