-- Login finds an account by its email in any spelling. Not unique: older
-- accounts may differ only in capitals.
CREATE INDEX IF NOT EXISTS idx_users_lower_email ON users (LOWER(email));
