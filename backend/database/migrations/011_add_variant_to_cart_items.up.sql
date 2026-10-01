ALTER TABLE cart_items ADD COLUMN variant_id INTEGER REFERENCES product_variants(id);
CREATE INDEX idx_cart_items_variant_id ON cart_items(variant_id);
