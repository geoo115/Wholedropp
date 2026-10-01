DROP TABLE IF EXISTS loyalty_points;
ALTER TABLE users DROP COLUMN IF EXISTS loyalty_tier;
ALTER TABLE users DROP COLUMN IF EXISTS loyalty_points_balance;
