ALTER TABLE orders DROP COLUMN IF EXISTS stripe_checkout_session_id;
DROP TABLE IF EXISTS stripe_events;
