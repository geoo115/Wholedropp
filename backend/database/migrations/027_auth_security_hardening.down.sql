-- Rollback auth security hardening

DROP INDEX IF EXISTS idx_shopping_list_items_list_product;
DROP INDEX IF EXISTS idx_otp_codes_phone_unique;

ALTER TABLE otp_codes
    ALTER COLUMN code TYPE VARCHAR(10) USING LEFT(code, 10);
