-- Smart Reordering System Migration
-- Tracks purchase patterns for predictive reordering

-- Purchase patterns table
CREATE TABLE IF NOT EXISTS purchase_patterns (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    last_order_date DATE NOT NULL,
    average_days_between INTEGER NOT NULL,
    total_orders INTEGER NOT NULL DEFAULT 1,
    next_predicted_date DATE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, product_id)
);

CREATE INDEX idx_purchase_patterns_user ON purchase_patterns(user_id);
CREATE INDEX idx_purchase_patterns_next_date ON purchase_patterns(next_predicted_date);
CREATE INDEX idx_purchase_patterns_user_product ON purchase_patterns(user_id, product_id);

COMMENT ON TABLE purchase_patterns IS 'Tracks user purchase frequency for smart reordering suggestions';
COMMENT ON COLUMN purchase_patterns.average_days_between IS 'Average days between purchases (calculated from order history)';
COMMENT ON COLUMN purchase_patterns.next_predicted_date IS 'Predicted date for next order based on cadence';

-- Reorder interactions tracking (for analytics)
CREATE TABLE IF NOT EXISTS reorder_interactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    action VARCHAR(20) NOT NULL, -- 'view', 'skip', 'add_to_cart'
    days_until_due INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_reorder_interactions_user ON reorder_interactions(user_id);
CREATE INDEX idx_reorder_interactions_created ON reorder_interactions(created_at);

COMMENT ON TABLE reorder_interactions IS 'Tracks user interactions with reorder suggestions for analytics';
