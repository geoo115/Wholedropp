-- Order numbers used to be ORD-<year>-<UnixNano() % 100000>: five random
-- digits against a UNIQUE column, so checkout started failing at random
-- once a few thousand orders existed. A sequence is unique by construction.
-- New numbers are zero-padded to six digits and so never equal an old
-- five-digit one.
CREATE SEQUENCE IF NOT EXISTS order_number_seq;
