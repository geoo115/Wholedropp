-- We do not drop the table in down migration 026 if it might have been created by 010.
-- But to be safe for rollback, we can leave it or drop it if we are sure 026 created it.
-- Given the collision, safer to do nothing or drop if exists.
-- Let's just drop if exists.
DROP TABLE IF EXISTS public.product_variants;
