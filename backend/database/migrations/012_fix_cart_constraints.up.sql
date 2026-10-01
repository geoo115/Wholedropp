DO $$
DECLARE r RECORD;
BEGIN
    -- Drop unique constraints
    FOR r IN SELECT constraint_name FROM information_schema.table_constraints WHERE table_name = 'cart_items' AND constraint_type = 'UNIQUE'
    LOOP
        EXECUTE 'ALTER TABLE cart_items DROP CONSTRAINT ' || quote_ident(r.constraint_name);
    END LOOP;

    -- Drop standalone unique indexes, but never a PRIMARY KEY backing index
    FOR r IN SELECT i.indexname FROM pg_indexes i
             JOIN pg_class c ON c.relname = i.indexname
             JOIN pg_index x ON x.indexrelid = c.oid
             WHERE i.tablename = 'cart_items' AND i.indexdef LIKE '%UNIQUE%' AND NOT x.indisprimary
    LOOP
        EXECUTE 'DROP INDEX IF EXISTS ' || quote_ident(r.indexname);
    END LOOP;
END $$;

-- Add new unique indexes to handle variants (including NULLs)
CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_unique_product_no_variant ON cart_items (cart_id, product_id) WHERE variant_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_unique_product_variant ON cart_items (cart_id, product_id, variant_id) WHERE variant_id IS NOT NULL;
