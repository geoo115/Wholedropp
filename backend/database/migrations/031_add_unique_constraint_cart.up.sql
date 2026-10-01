-- Add unique constraint to cart_items to support ON CONFLICT upsert
ALTER TABLE cart_items 
ADD CONSTRAINT user_cart_product_unique UNIQUE (cart_id, product_id);
