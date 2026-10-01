CREATE TABLE IF NOT EXISTS public.vendor_commissions (
    id SERIAL PRIMARY KEY,
    vendor_id INTEGER NOT NULL, -- soft link or FK depending on schema, likely FK to vendors
    order_id INTEGER NOT NULL,  -- soft link or FK to orders
    order_number VARCHAR(50) NOT NULL,
    order_total NUMERIC(10,2) NOT NULL,
    commission_rate NUMERIC(5,2) NOT NULL,
    commission_amount NUMERIC(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending'::character varying NOT NULL,
    invoice_id INTEGER, -- FK to commission_invoices
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Add indexes/constraints if needed compatible with existing code
-- Based on error logs or standard usage
