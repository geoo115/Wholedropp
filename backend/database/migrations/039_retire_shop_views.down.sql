-- Rollback for 039_retire_shop_views (recreates the read-only views).
CREATE OR REPLACE VIEW shop_order_items AS
 SELECT id, order_id, product_id, quantity, unit_price, total_price, created_at
   FROM public.order_items;

CREATE OR REPLACE VIEW shop_orders AS
 SELECT * FROM public.orders;
