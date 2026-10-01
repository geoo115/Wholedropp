package background

import (
	"context"
	"errors"
	"io"
	"sync/atomic"
	"testing"
	"time"

	"github.com/buyinggroup/platform/internal/logger"
)

func quiet() *logger.Logger {
	return logger.New(logger.LoggerConfig{Level: "error", Format: "text", Output: io.Discard})
}

func TestShutdownDrainsQueuedTasks(t *testing.T) {
	r := New(2, 100, time.Second, quiet())
	var done atomic.Int64
	for i := 0; i < 50; i++ {
		r.Go("t", func(context.Context) error {
			time.Sleep(time.Millisecond)
			done.Add(1)
			return nil
		})
	}
	if err := r.Shutdown(context.Background()); err != nil {
		t.Fatal(err)
	}
	if done.Load() != 50 {
		t.Fatalf("%d tasks finished before Shutdown returned, want 50", done.Load())
	}
	r.Go("late", func(context.Context) error { t.Error("task ran after shutdown"); return nil })
}

func TestTaskFailuresAndPanicsDoNotKillWorkers(t *testing.T) {
	r := New(1, 10, time.Second, quiet())
	var ok atomic.Bool
	r.Go("boom", func(context.Context) error { panic("boom") })
	r.Go("err", func(context.Context) error { return errors.New("smtp down") })
	r.Go("ok", func(context.Context) error { ok.Store(true); return nil })
	_ = r.Shutdown(context.Background())
	if !ok.Load() {
		t.Fatal("worker died after a panic")
	}
}

func TestGoNeverBlocksWhenQueueIsFull(t *testing.T) {
	r := New(1, 1, time.Second, quiet())
	release := make(chan struct{})
	r.Go("busy", func(context.Context) error { <-release; return nil })

	start := time.Now()
	for i := 0; i < 100; i++ {
		r.Go("extra", func(context.Context) error { return nil })
	}
	if time.Since(start) > 100*time.Millisecond {
		t.Fatal("Go blocked the caller")
	}
	close(release)
	_ = r.Shutdown(context.Background())
}

func TestShutdownTimeoutCancelsRunningTasks(t *testing.T) {
	r := New(1, 1, time.Minute, quiet())
	cancelled := make(chan struct{})
	r.Go("slow", func(ctx context.Context) error { <-ctx.Done(); close(cancelled); return ctx.Err() })
	time.Sleep(10 * time.Millisecond)

	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()
	if err := r.Shutdown(ctx); err == nil {
		t.Fatal("expected Shutdown to report cancelled tasks")
	}
	select {
	case <-cancelled:
	case <-time.After(time.Second):
		t.Fatal("running task's context was not cancelled")
	}
}
