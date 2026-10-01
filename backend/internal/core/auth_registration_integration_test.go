package core

import (
	"context"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// Drivers can read customer names, phones and addresses, so the role is
// admin-assigned only. Asking for it (or for admin) at signup yields a buyer.
func TestRegisterWithEmail_CannotSelfAssignPrivilegedRoles(t *testing.T) {
	db := pgtest.New(t)
	svc := NewAuthService(db, testJWTSecret)

	for _, role := range []string{"driver", "admin"} {
		_, user, err := svc.RegisterWithEmail(context.Background(), RegisterRequest{
			Email:        role + "-signup@test.local",
			Password:     "Corr3ct-Horse-Battery",
			BusinessName: "Corner Shop",
			Role:         role,
		})
		if err != nil {
			t.Fatalf("RegisterWithEmail(role=%s): %v", role, err)
		}
		got := scalar[string](t, db, `SELECT role FROM users WHERE id = $1`, user.ID)
		isAdmin := scalar[bool](t, db, `SELECT COALESCE(is_admin, false) FROM users WHERE id = $1`, user.ID)
		if got != "shop_owner" || isAdmin {
			t.Fatalf("role %q signup stored role=%q is_admin=%v, want shop_owner/false", role, got, isAdmin)
		}
	}
}

// complete-registration used to set verification_status='verified' and
// credit_limit=50000 for whoever called it.
func TestCompleteRegistration_DoesNotSelfVerifyOrGrantCredit(t *testing.T) {
	db := pgtest.New(t)
	svc := NewAuthService(db, testJWTSecret)
	userID := fxUser(t, db, fxUserOpts{CreditLimit: 1000})
	if _, err := db.Exec(`UPDATE users SET verification_status = 'pending' WHERE id = $1`, userID); err != nil {
		t.Fatal(err)
	}

	if _, err := svc.Register(userID, "New Name Ltd", "1 High St"); err != nil {
		t.Fatalf("Register: %v", err)
	}

	if got := scalar[float64](t, db, `SELECT credit_limit FROM users WHERE id = $1`, userID); got != 1000 {
		t.Fatalf("credit_limit = %.2f, want 1000 (unchanged)", got)
	}
	if got := scalar[string](t, db, `SELECT verification_status FROM users WHERE id = $1`, userID); got != "pending" {
		t.Fatalf("verification_status = %q, want pending (unchanged)", got)
	}
	if got := scalar[string](t, db, `SELECT business_name FROM users WHERE id = $1`, userID); got != "New Name Ltd" {
		t.Fatalf("business_name = %q, want updated", got)
	}
}
