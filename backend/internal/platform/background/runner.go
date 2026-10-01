// Package background runs fire-and-forget side effects (emails, push,
// third-party syncs) off the request path.
//
// Unlike a bare `go func()`, a Runner is bounded (a fixed number of
// workers and a queue), gives each task a timeout, recovers panics, and
// Shutdown drains queued work so a deploy does not cut tasks off.
//
// Delivery is at most once: a task lost to a crash is not retried. Side
// effects that must not be lost need an outbox table instead.
package background

import (
	"context"
	"errors"
	"sync"
	"time"

	"github.com/buyinggroup/platform/internal/logger"
)

type task struct {
	name string
	fn   func(ctx context.Context) error
}

// Runner is a fixed-size worker pool for background tasks.
type Runner struct {
	queue   chan task
	timeout time.Duration
	log     *logger.Logger

	mu     sync.RWMutex // guards closed vs. sends on queue
	closed bool
	wg     sync.WaitGroup
	ctx    context.Context // cancelled if Shutdown gives up waiting
	cancel context.CancelFunc
}

// New starts workers goroutines draining a queue of queueSize tasks.
func New(workers, queueSize int, timeout time.Duration, log *logger.Logger) *Runner {
	ctx, cancel := context.WithCancel(context.Background())
	r := &Runner{queue: make(chan task, queueSize), timeout: timeout, log: log, ctx: ctx, cancel: cancel}
	for i := 0; i < workers; i++ {
		r.wg.Add(1)
		go r.work()
	}
	return r
}

// Go queues fn. It never blocks the caller: if the queue is full or the
// runner is shutting down, the task is dropped and logged.
func (r *Runner) Go(name string, fn func(ctx context.Context) error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	if r.closed {
		r.log.Warn("background task dropped: shutting down", "task", name)
		return
	}
	select {
	case r.queue <- task{name, fn}:
	default:
		r.log.Error("background task dropped: queue full", "task", name)
	}
}

// Shutdown stops accepting tasks and waits for queued and running ones.
// If ctx expires first, running tasks' contexts are cancelled.
func (r *Runner) Shutdown(ctx context.Context) error {
	r.mu.Lock()
	if !r.closed {
		r.closed = true
		close(r.queue)
	}
	r.mu.Unlock()

	done := make(chan struct{})
	go func() { r.wg.Wait(); close(done) }()
	select {
	case <-done:
		return nil
	case <-ctx.Done():
		r.cancel()
		<-done
		return errors.New("background tasks cancelled before finishing")
	}
}

func (r *Runner) work() {
	defer r.wg.Done()
	for t := range r.queue {
		r.run(t)
	}
}

func (r *Runner) run(t task) {
	ctx, cancel := context.WithTimeout(r.ctx, r.timeout)
	defer cancel()
	defer func() {
		if p := recover(); p != nil {
			r.log.Error("background task panicked", "task", t.name, "panic", p)
		}
	}()
	if err := t.fn(ctx); err != nil {
		r.log.Error("background task failed", "task", t.name, "error", err)
	}
}
