package errors

import (
	"errors"
	"sync"
	"testing"
)

// WithDetails used to write into the shared ErrBadRequest value: under load
// one request's details showed up in another request's response (and the
// race detector flagged it).
func TestWithMethodsDoNotMutateSharedErrors(t *testing.T) {
	var wg sync.WaitGroup
	for i := 0; i < 50; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			e := ErrBadRequest.WithDetails("private details").WithContext("user_id", 7).WithError(errors.New("db"))
			if !errors.Is(e, ErrBadRequest) {
				t.Error("copy no longer matches its sentinel")
			}
		}()
	}
	wg.Wait()

	if ErrBadRequest.Details != "" || ErrBadRequest.Err != nil || len(ErrBadRequest.Context) != 0 {
		t.Fatalf("shared ErrBadRequest was mutated: %+v", ErrBadRequest)
	}
}
