package jobs

import (
	"context"
	"database/sql"
	"fmt"
	"io"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/buyinggroup/platform/internal/logger"
	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

func quietLogger() *logger.Logger {
	return logger.New(logger.LoggerConfig{Level: "error", Format: "text", Output: io.Discard})
}

// Three replicas waking up at the same moment run a job once, and a
// restart inside the period does not run it again.
func TestScheduler_OnceAcrossReplicasAndRestarts(t *testing.T) {
	db := pgtest.New(t)
	var runs atomic.Int64
	job := Job{Name: "test-job", LockKey: 99001, Every: time.Hour, Timeout: time.Minute,
		Run: func(context.Context) error {
			runs.Add(1)
			time.Sleep(100 * time.Millisecond)
			return nil
		}}

	var wg sync.WaitGroup
	for i := 0; i < 3; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if _, err := NewScheduler(db, quietLogger(), job).RunIfDue(context.Background(), job); err != nil {
				t.Error(err)
			}
		}()
	}
	wg.Wait()
	if runs.Load() != 1 {
		t.Fatalf("job ran %d times across replicas, want 1", runs.Load())
	}

	// "Restart": a fresh scheduler within the period skips the job.
	ran, err := NewScheduler(db, quietLogger(), job).RunIfDue(context.Background(), job)
	if err != nil || ran {
		t.Fatalf("RunIfDue after restart = %v, %v; want skipped", ran, err)
	}
}

func TestScheduler_StopsOnCancel(t *testing.T) {
	db := pgtest.New(t)
	job := Job{Name: "noop", LockKey: 99002, Every: time.Hour, Timeout: time.Minute, Run: func(context.Context) error { return nil }}
	s := NewScheduler(db, quietLogger(), job)
	ctx, cancel := context.WithCancel(context.Background())
	s.Start(ctx)
	cancel()

	done := make(chan struct{})
	go func() { s.Wait(); close(done) }()
	select {
	case <-done:
	case <-time.After(5 * time.Second):
		t.Fatal("scheduler did not stop after cancel")
	}
}

func TestApplyExpiryPricing_DiscountsWithoutCompounding(t *testing.T) {
	db := pgtest.New(t)
	ctx := context.Background()
	soon := insertExpiringProduct(t, db, 10.00, 5)   // within 7 days -> 40%
	later := insertExpiringProduct(t, db, 10.00, 20) // within 30 days -> 10%

	for i := 0; i < 3; i++ {
		if err := ApplyExpiryPricing(ctx, db); err != nil {
			t.Fatal(err)
		}
	}

	for id, want := range map[int]float64{soon: 6.00, later: 9.00} {
		var price, original float64
		var clearance bool
		if err := db.QueryRow(`SELECT unit_price, original_price, is_clearance FROM products WHERE id = $1`, id).Scan(&price, &original, &clearance); err != nil {
			t.Fatal(err)
		}
		if price != want || original != 10 || !clearance {
			t.Errorf("product %d: price %.2f original %.2f clearance %v; want %.2f / 10.00 / true", id, price, original, clearance, want)
		}
	}
}

func insertExpiringProduct(t *testing.T, db *sql.DB, price float64, daysLeft int) int {
	t.Helper()
	var vendorID, id int
	if err := db.QueryRow(`INSERT INTO vendors (name) VALUES ('V') RETURNING id`).Scan(&vendorID); err != nil {
		t.Fatal(err)
	}
	err := db.QueryRow(`
		INSERT INTO products (vendor_id, sku, name, unit_price, is_active, expiry_date)
		VALUES ($1, $2, 'Yoghurt', $3, true, CURRENT_DATE + $4::int) RETURNING id`,
		vendorID, fmt.Sprintf("SKU-%d-%d", vendorID, daysLeft), price, daysLeft).Scan(&id)
	if err != nil {
		t.Fatal(err)
	}
	return id
}
