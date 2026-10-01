-- Auth security hardening

ALTER TABLE otp_codes
    ALTER COLUMN code TYPE TEXT;

DELETE FROM otp_codes a
USING otp_codes b
WHERE a.phone = b.phone
  AND a.id < b.id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_otp_codes_phone_unique ON otp_codes(phone);

WITH merged AS (
    SELECT list_id, product_id, MIN(id) AS keep_id, SUM(quantity) AS total_quantity
    FROM shopping_list_items
    GROUP BY list_id, product_id
    HAVING COUNT(*) > 1
)
UPDATE shopping_list_items item
SET quantity = merged.total_quantity
FROM merged
WHERE item.id = merged.keep_id;

DELETE FROM shopping_list_items item
USING shopping_list_items keep
WHERE item.list_id = keep.list_id
  AND item.product_id = keep.product_id
  AND item.id > keep.id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_shopping_list_items_list_product
    ON shopping_list_items(list_id, product_id);
