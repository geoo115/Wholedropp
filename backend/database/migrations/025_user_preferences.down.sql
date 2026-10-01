-- Rollback: Remove user preferences table
-- Date: 2026-01-21

DROP INDEX IF EXISTS idx_user_preferences_user_id;
DROP TABLE IF EXISTS user_preferences;
