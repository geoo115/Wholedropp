-- Add Stripe Connect fields to vendors table
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS stripe_account_id VARCHAR(255);
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS stripe_account_status VARCHAR(50) DEFAULT 'not_connected';
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS stripe_onboarding_completed BOOLEAN DEFAULT FALSE;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS commission_rate NUMERIC(5,2) DEFAULT 5.00;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS stripe_connected_at TIMESTAMP;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_vendors_stripe_account ON vendors(stripe_account_id);

-- Add comment for documentation
COMMENT ON COLUMN vendors.stripe_account_id IS 'Stripe Connect account ID (e.g., acct_xxxxx)';
COMMENT ON COLUMN vendors.commission_rate IS 'Platform commission percentage (e.g., 5.00 = 5%)';
