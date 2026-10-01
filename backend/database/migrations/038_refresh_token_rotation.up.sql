-- Refresh-token rotation with reuse detection (session hardening).
-- Each issued refresh token is stored by SHA-256 hash; rotation revokes the
-- presenting token. Presenting an already-revoked token signals theft and
-- revokes the whole session family via users.token_version.

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);

-- Hygiene: drop long-expired rows (safe: expired tokens are unusable).
-- Run periodically, e.g. weekly cron: DELETE FROM refresh_tokens WHERE expires_at < NOW() - INTERVAL '30 days';
