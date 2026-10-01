-- Migration: Add user preferences for express checkout
-- Date: 2026-01-21
-- Purpose: Store user checkout preferences to enable express checkout flow

CREATE TABLE IF NOT EXISTS user_preferences (
    user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    default_delivery_address_id INT REFERENCES user_addresses(id) ON DELETE SET NULL,
    default_delivery_method VARCHAR(20) DEFAULT 'delivery',
    default_payment_method VARCHAR(20) DEFAULT 'card',
    save_preferences BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id ON user_preferences(user_id);

COMMENT ON TABLE user_preferences IS 'User checkout preferences for express checkout';
COMMENT ON COLUMN user_preferences.default_delivery_method IS 'delivery or collection';
COMMENT ON COLUMN user_preferences.default_payment_method IS 'card, credit, or invoice';
COMMENT ON COLUMN user_preferences.save_preferences IS 'Whether to use saved preferences for express checkout';
