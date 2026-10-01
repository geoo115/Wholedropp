-- Create vendor_payouts table if not exists with all required columns
CREATE TABLE IF NOT EXISTS vendor_payouts (
    id SERIAL PRIMARY KEY,
    vendor_id INTEGER NOT NULL REFERENCES vendors(id),
    amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    status VARCHAR(20) DEFAULT 'pending', -- pending, processing, completed, failed
    payment_method VARCHAR(50),
    payment_reference VARCHAR(255),
    stripe_transfer_id VARCHAR(255),
    period_start DATE,
    period_end DATE,
    orders_count INTEGER DEFAULT 0,
    gross_amount DECIMAL(12,2) DEFAULT 0,
    commission_amount DECIMAL(12,2) DEFAULT 0,
    net_amount DECIMAL(12,2) DEFAULT 0,
    processed_at TIMESTAMP,
    completed_at TIMESTAMP,
    paid_at TIMESTAMP, -- keeping both if used interchangeably or alias one
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add missing columns if table already exists (safe migration)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='stripe_transfer_id') THEN
        ALTER TABLE vendor_payouts ADD COLUMN stripe_transfer_id VARCHAR(255);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='period_start') THEN
        ALTER TABLE vendor_payouts ADD COLUMN period_start DATE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='period_end') THEN
        ALTER TABLE vendor_payouts ADD COLUMN period_end DATE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='orders_count') THEN
        ALTER TABLE vendor_payouts ADD COLUMN orders_count INTEGER DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='gross_amount') THEN
        ALTER TABLE vendor_payouts ADD COLUMN gross_amount DECIMAL(12,2) DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='commission_amount') THEN
        ALTER TABLE vendor_payouts ADD COLUMN commission_amount DECIMAL(12,2) DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='net_amount') THEN
        ALTER TABLE vendor_payouts ADD COLUMN net_amount DECIMAL(12,2) DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='processed_at') THEN
        ALTER TABLE vendor_payouts ADD COLUMN processed_at TIMESTAMP;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='completed_at') THEN
        ALTER TABLE vendor_payouts ADD COLUMN completed_at TIMESTAMP;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='paid_at') THEN
        ALTER TABLE vendor_payouts ADD COLUMN paid_at TIMESTAMP;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='payment_method') THEN
        ALTER TABLE vendor_payouts ADD COLUMN payment_method VARCHAR(50);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendor_payouts' AND column_name='payment_reference') THEN
        ALTER TABLE vendor_payouts ADD COLUMN payment_reference VARCHAR(255);
    END IF;
END $$;

-- Drop alias logic if needed or ensure code consistency in backend.
-- The Go code selects `completed_at` into `PaidAt` field but ListPayouts selects `paid_at`.
-- We will support both columns for now to support different handlers.
