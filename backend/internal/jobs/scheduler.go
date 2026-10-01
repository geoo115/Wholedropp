// Package jobs runs the API's periodic background work.
package jobs

import (
	"context"
	"database/sql"
	"fmt"
	"sync"
	"time"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/logger"
)

// Job is one periodic task.
type Job struct {
	Name    string
	LockKey int64         // Postgres advisory lock key, unique per job
	Every   time.Duration // minimum time between successful runs
	Timeout time.Duration
	Run     func(ctx context.Context) error
}

// Scheduler runs Jobs until its context is cancelled.
//
// Several API replicas can run a Scheduler at once: each run takes a
// session-level pg_try_advisory_lock, and job_runs records the last
// successful run, so a job runs once per period across the fleet and
// across restarts (a deploy does not re-send the daily reminders).
type Scheduler struct {
	db     *sql.DB
	jobs   []Job
	poll   time.Duration
	logger *logger.Logger
	wg     sync.WaitGroup
}

func NewScheduler(db *sql.DB, log *logger.Logger, jobs ...Job) *Scheduler {
	return &Scheduler{db: db, jobs: jobs, poll: 5 * time.Minute, logger: log}
}

// DefaultJobs is the production job list.
func DefaultJobs(db *sql.DB, orders *core.OrderService, reorder *core.ReorderService, notify *core.NotificationService) []Job {
	return []Job{
		{
			Name: "expire-abandoned-card-orders", LockKey: 72001, Every: 10 * time.Minute, Timeout: 2 * time.Minute,
			Run: func(ctx context.Context) error {
				_, err := orders.ExpireAbandonedCardOrders(ctx)
				return err
			},
		},
		{
			Name: "expiry-pricing", LockKey: 72002, Every: 24 * time.Hour, Timeout: 5 * time.Minute,
			Run: func(ctx context.Context) error { return ApplyExpiryPricing(ctx, db) },
		},
		{
			Name: "reorder-reminders", LockKey: 72003, Every: 24 * time.Hour, Timeout: 10 * time.Minute,
			Run: func(ctx context.Context) error { return reorder.CheckDueReordersAndNotify(ctx, notify) },
		},
	}
}

// Start launches one goroutine per job. Call Wait after cancelling ctx.
func (s *Scheduler) Start(ctx context.Context) {
	for _, j := range s.jobs {
		s.wg.Add(1)
		go s.loop(ctx, j)
	}
}

// Wait blocks until every job goroutine has returned.
func (s *Scheduler) Wait() { s.wg.Wait() }

func (s *Scheduler) loop(ctx context.Context, j Job) {
	defer s.wg.Done()
	poll := min(j.Every, s.poll)
	t := time.NewTicker(poll)
	defer t.Stop()
	for {
		if _, err := s.RunIfDue(ctx, j); err != nil && ctx.Err() == nil {
			s.logger.Error("background job failed", "job", j.Name, "error", err)
		}
		select {
		case <-ctx.Done():
			return
		case <-t.C:
		}
	}
}

// RunIfDue runs j if no other instance is running it and its last
// successful run is older than j.Every. It reports whether j ran.
func (s *Scheduler) RunIfDue(ctx context.Context, j Job) (bool, error) {
	// Advisory locks belong to a session, so lock and unlock on one connection.
	conn, err := s.db.Conn(ctx)
	if err != nil {
		return false, err
	}
	defer conn.Close()

	var locked bool
	if err := conn.QueryRowContext(ctx, `SELECT pg_try_advisory_lock($1)`, j.LockKey).Scan(&locked); err != nil {
		return false, err
	}
	if !locked {
		return false, nil // another instance is running it
	}
	defer conn.ExecContext(context.Background(), `SELECT pg_advisory_unlock($1)`, j.LockKey)

	var due bool
	if err := conn.QueryRowContext(ctx, `
		SELECT NOT EXISTS (SELECT 1 FROM job_runs WHERE name = $1 AND last_run_at > NOW() - make_interval(secs => $2))
	`, j.Name, j.Every.Seconds()).Scan(&due); err != nil {
		return false, err
	}
	if !due {
		return false, nil
	}

	runCtx, cancel := context.WithTimeout(ctx, j.Timeout)
	defer cancel()
	started := time.Now()
	if err := j.Run(runCtx); err != nil {
		return true, fmt.Errorf("%s: %w", j.Name, err)
	}
	if _, err := conn.ExecContext(ctx, `
		INSERT INTO job_runs (name, last_run_at) VALUES ($1, NOW())
		ON CONFLICT (name) DO UPDATE SET last_run_at = EXCLUDED.last_run_at
	`, j.Name); err != nil {
		return true, err
	}
	s.logger.Info("background job finished", "job", j.Name, "duration_ms", time.Since(started).Milliseconds())
	return true, nil
}
