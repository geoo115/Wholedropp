-- Group Buy Feature
-- Allows buyers to combine orders for better wholesale prices

-- Drop existing if needed for clean re-run
DROP TABLE IF EXISTS group_buy_participants CASCADE;
DROP TABLE IF EXISTS group_buys CASCADE;

-- Main group buy campaigns table
CREATE TABLE group_buys (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id),
    vendor_id INTEGER NOT NULL REFERENCES vendors(id),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    original_price DECIMAL(10,2) NOT NULL,
    group_price DECIMAL(10,2) NOT NULL,
    discount_percent DECIMAL(5,2) GENERATED ALWAYS AS (
        CASE WHEN original_price > 0 
        THEN ROUND(((original_price - group_price) / original_price) * 100, 1)
        ELSE 0 END
    ) STORED,
    min_quantity INTEGER NOT NULL DEFAULT 10,
    max_quantity INTEGER,
    current_quantity INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    starts_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ends_at TIMESTAMP NOT NULL,
    fulfilled_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_group_buy_status CHECK (status IN ('active', 'reached', 'fulfilling', 'fulfilled', 'expired', 'cancelled')),
    CONSTRAINT chk_group_price_lower CHECK (group_price < original_price),
    CONSTRAINT chk_min_quantity CHECK (min_quantity > 0),
    CONSTRAINT chk_dates CHECK (ends_at > starts_at)
);

-- Participants in each group buy
CREATE TABLE group_buy_participants (
    id SERIAL PRIMARY KEY,
    group_buy_id INTEGER NOT NULL REFERENCES group_buys(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    quantity INTEGER NOT NULL DEFAULT 1,
    status VARCHAR(20) NOT NULL DEFAULT 'joined',
    order_id INTEGER, -- Will be linked when fulfilled (no FK for now)
    joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP,
    
    CONSTRAINT chk_participant_status CHECK (status IN ('joined', 'confirmed', 'fulfilled', 'cancelled')),
    CONSTRAINT chk_quantity CHECK (quantity > 0),
    UNIQUE(group_buy_id, user_id)
);

-- Indexes for performance
CREATE INDEX idx_group_buys_status ON group_buys(status);
CREATE INDEX idx_group_buys_vendor ON group_buys(vendor_id);
CREATE INDEX idx_group_buys_product ON group_buys(product_id);
CREATE INDEX idx_group_buys_ends_at ON group_buys(ends_at);
CREATE INDEX idx_group_buy_participants_user ON group_buy_participants(user_id);
CREATE INDEX idx_group_buy_participants_group ON group_buy_participants(group_buy_id);

-- Function to update current_quantity when participants change
CREATE OR REPLACE FUNCTION update_group_buy_quantity()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE group_buys
    SET current_quantity = (
        SELECT COALESCE(SUM(quantity), 0)
        FROM group_buy_participants
        WHERE group_buy_id = COALESCE(NEW.group_buy_id, OLD.group_buy_id)
        AND status NOT IN ('cancelled')
    ),
    updated_at = NOW()
    WHERE id = COALESCE(NEW.group_buy_id, OLD.group_buy_id);
    
    -- Check if target reached
    UPDATE group_buys
    SET status = 'reached'
    WHERE id = COALESCE(NEW.group_buy_id, OLD.group_buy_id)
    AND current_quantity >= min_quantity
    AND status = 'active';
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger on participant changes
DROP TRIGGER IF EXISTS trigger_update_group_buy_quantity ON group_buy_participants;
CREATE TRIGGER trigger_update_group_buy_quantity
    AFTER INSERT OR UPDATE OR DELETE ON group_buy_participants
    FOR EACH ROW
    EXECUTE FUNCTION update_group_buy_quantity();

-- Sample data for testing (using unit_price)
INSERT INTO group_buys (product_id, vendor_id, name, description, original_price, group_price, min_quantity, ends_at)
SELECT 
    p.id,
    p.vendor_id,
    'Group Buy: ' || p.name,
    'Join this group buy to save up to 20%! Bulk ordering power for everyone.',
    ROUND(p.unit_price * 1.2, 2) as original_price,
    p.unit_price as group_price,
    10,
    NOW() + INTERVAL '7 days'
FROM products p
WHERE p.is_active = true AND p.unit_price > 5
ORDER BY RANDOM()
LIMIT 5
ON CONFLICT DO NOTHING;
