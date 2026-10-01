package core

import (
	"errors"
	"fmt"
	"sync"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

const testJWTSecret = "integration-test-secret-at-least-32-chars" // gitleaks:allow (test-only value)

func TestRequestOTP_ThrottledPerPhone(t *testing.T) {
	db := pgtest.New(t)
	svc := NewAuthService(db, testJWTSecret)

	if _, err := svc.RequestOTP("+447700900123"); err != nil {
		t.Fatalf("first RequestOTP: %v", err)
	}
	if _, err := svc.RequestOTP("+447700900123"); !errors.Is(err, ErrOTPRateLimited) {
		t.Fatalf("second RequestOTP err = %v, want ErrOTPRateLimited", err)
	}
}

// After maxOTPAttempts wrong guesses (sent in parallel) the code is dead,
// even for the attacker who finally guesses it right.
func TestVerifyOTP_LocksAfterMaxAttempts(t *testing.T) {
	db := pgtest.New(t)
	svc := NewAuthService(db, testJWTSecret)
	phone := "+447700900124"
	userID := fxUser(t, db, fxUserOpts{})
	if _, err := db.Exec(`UPDATE users SET phone = $1 WHERE id = $2`, phone, userID); err != nil {
		t.Fatal(err)
	}

	code, err := svc.RequestOTP(phone)
	if err != nil {
		t.Fatal(err)
	}
	wrong := fmt.Sprintf("%06d", (mustAtoi(t, code)+1)%1000000)

	var wg sync.WaitGroup
	for i := 0; i < 20; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if _, _, err := svc.VerifyOTP(phone, wrong); !errors.Is(err, ErrInvalidOTP) {
				t.Errorf("wrong guess err = %v, want ErrInvalidOTP", err)
			}
		}()
	}
	wg.Wait()

	if got := scalar[int](t, db, `SELECT attempts FROM otp_codes WHERE phone = $1`, phone); got != maxOTPAttempts {
		t.Fatalf("attempts = %d, want capped at %d", got, maxOTPAttempts)
	}
	if _, _, err := svc.VerifyOTP(phone, code); !errors.Is(err, ErrInvalidOTP) {
		t.Fatalf("correct code after lockout: err = %v, want ErrInvalidOTP", err)
	}
}

func TestVerifyOTP_CorrectCodeLogsInOnce(t *testing.T) {
	db := pgtest.New(t)
	svc := NewAuthService(db, testJWTSecret)
	phone := "+447700900125"
	userID := fxUser(t, db, fxUserOpts{})
	if _, err := db.Exec(`UPDATE users SET phone = $1 WHERE id = $2`, phone, userID); err != nil {
		t.Fatal(err)
	}

	code, err := svc.RequestOTP(phone)
	if err != nil {
		t.Fatal(err)
	}
	tokens, user, err := svc.VerifyOTP(phone, code)
	if err != nil || tokens == nil || user.ID != userID {
		t.Fatalf("VerifyOTP = (%v, %+v, %v), want tokens for user %d", tokens, user, err, userID)
	}
	if _, _, err := svc.VerifyOTP(phone, code); !errors.Is(err, ErrInvalidOTP) {
		t.Fatalf("replayed code: err = %v, want ErrInvalidOTP", err)
	}
}

func mustAtoi(t *testing.T, s string) int {
	t.Helper()
	var n int
	if _, err := fmt.Sscanf(s, "%d", &n); err != nil {
		t.Fatal(err)
	}
	return n
}
