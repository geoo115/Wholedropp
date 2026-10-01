package core

import (
	"context"
	"regexp"
	"sync"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// 2,000 numbers drawn from 20 goroutines: all unique, all well-formed.
// The old UnixNano()%100000 scheme had a ~50% chance of a duplicate after
// only ~370 orders (birthday bound), and each duplicate failed checkout.
func TestNextOrderNumber_UniqueUnderConcurrency(t *testing.T) {
	db := pgtest.New(t)
	format := regexp.MustCompile(`^ORD-\d{4}-\d{6,}$`)

	var mu sync.Mutex
	seen := make(map[string]bool)
	var wg sync.WaitGroup
	for g := 0; g < 20; g++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < 100; i++ {
				n, err := nextOrderNumber(context.Background(), db)
				if err != nil {
					t.Error(err)
					return
				}
				mu.Lock()
				if seen[n] || !format.MatchString(n) {
					t.Errorf("duplicate or malformed order number %q", n)
				}
				seen[n] = true
				mu.Unlock()
			}
		}()
	}
	wg.Wait()
	if len(seen) != 2000 {
		t.Fatalf("got %d unique numbers, want 2000", len(seen))
	}
}
