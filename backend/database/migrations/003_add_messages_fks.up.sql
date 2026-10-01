-- Add foreign keys to messages table.
-- Idempotent: the schema.sql baseline already carries these constraints, so
-- drop-if-exists first to keep fresh installs (schema.sql + migrate up) green.
ALTER TABLE messages DROP CONSTRAINT IF EXISTS fk_messages_sender;
ALTER TABLE messages
ADD CONSTRAINT fk_messages_sender
FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE messages DROP CONSTRAINT IF EXISTS fk_messages_receiver;
ALTER TABLE messages
ADD CONSTRAINT fk_messages_receiver
FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE;

-- Order ID is nullable: keep history with SET NULL on hard delete.
ALTER TABLE messages DROP CONSTRAINT IF EXISTS fk_messages_order;
ALTER TABLE messages
ADD CONSTRAINT fk_messages_order
FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;
