-- Retire shop_orders / shop_order_items compatibility views.
-- All services, handlers, and migrations now use the base tables orders /
-- order_items directly (identical columns; order_items additionally carries
-- variant_id and VAT fields the views never had).

DROP VIEW IF EXISTS shop_order_items;
DROP VIEW IF EXISTS shop_orders;
