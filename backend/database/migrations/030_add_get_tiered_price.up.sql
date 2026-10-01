CREATE OR REPLACE FUNCTION get_tiered_price(p_id INT, qty INT)
RETURNS NUMERIC AS $$
BEGIN
    RETURN COALESCE(
        (SELECT unit_price FROM product_tiers 
         WHERE product_id = p_id AND min_qty <= qty 
         ORDER BY min_qty DESC LIMIT 1),
        (SELECT unit_price FROM products WHERE id = p_id)
    );
END;
$$ LANGUAGE plpgsql;
