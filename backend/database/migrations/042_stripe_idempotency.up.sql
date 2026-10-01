-- Stripe delivers webhooks at least once. Processed event IDs are kept so
-- a redelivery is acknowledged without being applied again.
CREATE TABLE IF NOT EXISTS stripe_events (
    event_id     TEXT PRIMARY KEY,
    type         TEXT NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- The Checkout Session opened for a card order, so repeated "Pay" clicks
-- reuse it instead of creating a second payable session.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS stripe_checkout_session_id VARCHAR(255);
