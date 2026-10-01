-- Vendor Commission Tracking System
-- This migration adds tables to track vendor commissions and generate invoices

-- Add commission_rate to vendors if not exists
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS commission_rate DECIMAL(5,2) DEFAULT 5.00;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS commission_tier VARCHAR(20) DEFAULT 'standard';

-- Commission tiers for reference
COMMENT ON COLUMN vendors.commission_tier IS 'standard=5%, growth=4%, enterprise=3%';

-- Track commission owed per order
CREATE TABLE IF NOT EXISTS vendor_commissions (
    id SERIAL PRIMARY KEY,
    vendor_id INTEGER NOT NULL REFERENCES vendors(id),
    order_id INTEGER NOT NULL REFERENCES orders(id),
    order_number VARCHAR(50) NOT NULL,
    order_total DECIMAL(10,2) NOT NULL,
    commission_rate DECIMAL(5,2) NOT NULL,
    commission_amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending', -- pending, invoiced, paid
    invoice_id INTEGER, -- links to commission_invoices when invoiced
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Monthly commission invoices sent to vendors
CREATE TABLE IF NOT EXISTS commission_invoices (
    id SERIAL PRIMARY KEY,
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    vendor_id INTEGER NOT NULL REFERENCES vendors(id),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_orders INTEGER NOT NULL DEFAULT 0,
    total_gmv DECIMAL(12,2) NOT NULL DEFAULT 0,
    commission_rate DECIMAL(5,2) NOT NULL,
    total_commission DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending', -- pending, sent, paid, overdue
    due_date DATE NOT NULL,
    paid_at TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add foreign key for invoice_id after commission_invoices table exists
ALTER TABLE vendor_commissions 
ADD CONSTRAINT fk_commission_invoice 
FOREIGN KEY (invoice_id) REFERENCES commission_invoices(id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_vendor_commissions_vendor ON vendor_commissions(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_commissions_status ON vendor_commissions(status);
CREATE INDEX IF NOT EXISTS idx_vendor_commissions_order ON vendor_commissions(order_id);
CREATE INDEX IF NOT EXISTS idx_commission_invoices_vendor ON commission_invoices(vendor_id);
CREATE INDEX IF NOT EXISTS idx_commission_invoices_status ON commission_invoices(status);

-- Function to automatically create commission record when order is completed
CREATE OR REPLACE FUNCTION create_vendor_commission()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create commission when order status changes to 'delivered'
    IF NEW.status = 'delivered' AND (OLD.status IS NULL OR OLD.status != 'delivered') THEN
        INSERT INTO vendor_commissions (
            vendor_id,
            order_id,
            order_number,
            order_total,
            commission_rate,
            commission_amount
        )
        SELECT 
            NEW.vendor_id,
            NEW.id,
            NEW.order_number,
            NEW.total_amount,
            COALESCE(v.commission_rate, 5.00),
            ROUND(NEW.total_amount * COALESCE(v.commission_rate, 5.00) / 100, 2)
        FROM vendors v
        WHERE v.id = NEW.vendor_id
        ON CONFLICT DO NOTHING;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-create commission on order delivery
DROP TRIGGER IF EXISTS trigger_create_commission ON orders;
CREATE TRIGGER trigger_create_commission
    AFTER UPDATE ON orders
    FOR EACH ROW
    EXECUTE FUNCTION create_vendor_commission();

-- View for vendor commission summary
CREATE OR REPLACE VIEW vendor_commission_summary AS
SELECT 
    v.id as vendor_id,
    v.name as vendor_name,
    v.commission_rate,
    COUNT(DISTINCT vc.order_id) FILTER (WHERE vc.status = 'pending') as pending_orders,
    COALESCE(SUM(vc.commission_amount) FILTER (WHERE vc.status = 'pending'), 0) as pending_commission,
    COUNT(DISTINCT vc.order_id) FILTER (WHERE vc.status = 'paid') as paid_orders,
    COALESCE(SUM(vc.commission_amount) FILTER (WHERE vc.status = 'paid'), 0) as total_paid,
    COUNT(DISTINCT ci.id) FILTER (WHERE ci.status = 'pending') as unpaid_invoices
FROM vendors v
LEFT JOIN vendor_commissions vc ON v.id = vc.vendor_id
LEFT JOIN commission_invoices ci ON v.id = ci.vendor_id
GROUP BY v.id, v.name, v.commission_rate;
