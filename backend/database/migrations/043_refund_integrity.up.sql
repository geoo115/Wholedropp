-- At most one open refund per order. CreateRefund checks this first for a
-- friendly message; the index is what holds when two requests race.
CREATE UNIQUE INDEX IF NOT EXISTS refunds_one_open_per_order
    ON refunds (order_id) WHERE status IN ('pending', 'approved', 'processing');

-- Refund numbers come from a sequence (the old UnixNano() % 100000 scheme
-- collided against the UNIQUE refund_number constraint).
CREATE SEQUENCE IF NOT EXISTS refund_number_seq;
