-- Add loyalty fields to users
ALTER TABLE users ADD COLUMN IF NOT EXISTS loyalty_points_balance INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS loyalty_tier VARCHAR(20) DEFAULT 'Bronze'; -- Bronze, Silver, Gold

-- Create loyalty_points history table
CREATE TABLE IF NOT EXISTS loyalty_points (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    order_id INTEGER REFERENCES orders(id), -- Nullable for manual adjustments or non-order events
    amount INTEGER NOT NULL, -- Positive for earn, negative for redeem
    type VARCHAR(50) NOT NULL, -- 'EARNED', 'REDEEMED', 'ADJUSTMENT', 'BONUS'
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_loyalty_user ON loyalty_points(user_id);
