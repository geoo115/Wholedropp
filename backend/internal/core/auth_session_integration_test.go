package core

import (
	"context"
	"errors"
	"sync"
	"sync/atomic"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

func registerTestUser(t *testing.T, svc *AuthService, email string) (*TokenPair, *User) {
	t.Helper()
	tokens, user, err := svc.RegisterWithEmail(context.Background(), RegisterRequest{
		Email: email, Password: "Corr3ct-Horse-Battery", BusinessName: "Shop",
	})
	if err != nil {
		t.Fatalf("RegisterWithEmail: %v", err)
	}
	return tokens, user
}

// Suspending a user used to change nothing: their tokens kept working and
// they could log in again.
func TestSuspendedUser_IsLockedOutEverywhere(t *testing.T) {
	db := pgtest.New(t)
	auth := NewAuthService(db, testJWTSecret)
	admin := NewAdminService(db)
	admin.SetSessionInvalidator(auth.InvalidateSession)
	ctx := context.Background()

	tokens, user := registerTestUser(t, auth, "suspend-me@test.local")
	if _, err := auth.ValidateToken(tokens.AccessToken); err != nil {
		t.Fatalf("ValidateToken before suspension: %v", err)
	}

	if err := admin.UpdateUserStatus(user.ID, "suspended"); err != nil {
		t.Fatal(err)
	}

	if _, err := auth.ValidateToken(tokens.AccessToken); !errors.Is(err, ErrAccountSuspended) {
		t.Fatalf("ValidateToken: err = %v, want ErrAccountSuspended", err)
	}
	if _, err := auth.RefreshToken(ctx, tokens.RefreshToken); !errors.Is(err, ErrAccountSuspended) {
		t.Fatalf("RefreshToken: err = %v, want ErrAccountSuspended", err)
	}
	_, _, err := auth.LoginWithEmail(ctx, LoginRequest{Email: "suspend-me@test.local", Password: "Corr3ct-Horse-Battery"})
	if !errors.Is(err, ErrAccountSuspended) {
		t.Fatalf("LoginWithEmail: err = %v, want ErrAccountSuspended", err)
	}
}

// Ten parallel refreshes with one token: exactly one new pair is minted.
// Losers inside the grace window do not revoke the user's other sessions.
func TestRefreshToken_RotationIsAtomic(t *testing.T) {
	db := pgtest.New(t)
	auth := NewAuthService(db, testJWTSecret)
	tokens, user := registerTestUser(t, auth, "rotate@test.local")

	var minted, rejected atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 10; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, err := auth.RefreshToken(context.Background(), tokens.RefreshToken)
			switch {
			case err == nil:
				minted.Add(1)
			case errors.Is(err, ErrInvalidToken):
				rejected.Add(1)
			default:
				t.Errorf("RefreshToken: %v", err)
			}
		}()
	}
	wg.Wait()

	if minted.Load() != 1 || rejected.Load() != 9 {
		t.Fatalf("minted=%d rejected=%d, want 1 and 9", minted.Load(), rejected.Load())
	}
	if v := scalar[int](t, db, `SELECT token_version FROM users WHERE id = $1`, user.ID); v != 0 {
		t.Fatalf("token_version = %d, want 0 (concurrent refresh is not theft)", v)
	}
}

// Replaying a token long after it was rotated is treated as theft and
// revokes every session for the user.
func TestRefreshToken_ReuseAfterGraceRevokesAllSessions(t *testing.T) {
	db := pgtest.New(t)
	auth := NewAuthService(db, testJWTSecret)
	ctx := context.Background()
	stolen, user := registerTestUser(t, auth, "reuse@test.local")

	fresh, err := auth.RefreshToken(ctx, stolen.RefreshToken)
	if err != nil {
		t.Fatal(err)
	}
	// Pretend the rotation happened a minute ago.
	if _, err := db.Exec(`UPDATE refresh_tokens SET revoked_at = NOW() - interval '1 minute' WHERE revoked_at IS NOT NULL`); err != nil {
		t.Fatal(err)
	}

	if _, err := auth.RefreshToken(ctx, stolen.RefreshToken); !errors.Is(err, ErrInvalidToken) {
		t.Fatalf("replayed token: err = %v, want ErrInvalidToken", err)
	}
	if v := scalar[int](t, db, `SELECT token_version FROM users WHERE id = $1`, user.ID); v != 1 {
		t.Fatalf("token_version = %d, want 1 (family revoked)", v)
	}
	if _, err := auth.RefreshToken(ctx, fresh.RefreshToken); !errors.Is(err, ErrInvalidToken) {
		t.Fatalf("legit token after theft detection: err = %v, want ErrInvalidToken", err)
	}
}
