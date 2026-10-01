-- Rollback Stripe Connect fields
DROP INDEX IF EXISTS idx_vendors_stripe_account;

ALTER TABLE vendors DROP COLUMN IF EXISTS stripe_connected_at;
ALTER TABLE vendors DROP COLUMN IF EXISTS commission_rate;
ALTER TABLE vendors DROP COLUMN IF EXISTS stripe_onboarding_completed;
ALTER TABLE vendors DROP COLUMN IF EXISTS stripe_account_status;
ALTER TABLE vendors DROP COLUMN IF EXISTS stripe_account_id;
