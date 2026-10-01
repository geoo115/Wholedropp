package core

import (
	"context"
	"database/sql"
)

// StripeEventLog remembers which Stripe webhook events have been applied.
//
// The handlers behind it are idempotent on their own (status guards under
// row locks); the log is the first line of defence and an audit trail.
// An event is recorded only after it was applied successfully, so a
// failure is retried by Stripe rather than silently dropped.
type StripeEventLog struct {
	db *sql.DB
}

func NewStripeEventLog(db *sql.DB) *StripeEventLog {
	return &StripeEventLog{db: db}
}

// Seen reports whether eventID was already applied.
func (l *StripeEventLog) Seen(ctx context.Context, eventID string) (bool, error) {
	var seen bool
	err := l.db.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM stripe_events WHERE event_id = $1)`, eventID).Scan(&seen)
	return seen, err
}

// Record marks eventID as applied. Recording twice is a no-op.
func (l *StripeEventLog) Record(ctx context.Context, eventID, eventType string) error {
	_, err := l.db.ExecContext(ctx, `
		INSERT INTO stripe_events (event_id, type) VALUES ($1, $2) ON CONFLICT (event_id) DO NOTHING
	`, eventID, eventType)
	return err
}
