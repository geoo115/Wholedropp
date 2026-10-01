package core

import (
	"context"
	"errors"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// The admin UI sends only a limit. The handler that actually served the
// route then wrote credit_status = "active", which ReserveCredit rejects,
// so raising a buyer's limit switched their credit line off.
func TestUpdateCreditLimit_GrantingALimitApprovesTheLine(t *testing.T) {
	db := pgtest.New(t)
	svc := NewCreditService(db)
	ctx := context.Background()
	buyer := fxUser(t, db, fxUserOpts{CreditStatus: "pending"})

	if err := svc.UpdateCreditLimit(ctx, buyer, 500, ""); err != nil {
		t.Fatal(err)
	}
	tx, err := db.Begin()
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback()
	if err := svc.ReserveCredit(context.Background(), tx, buyer, 100, 0); err != nil {
		t.Fatalf("ReserveCredit after granting a limit: %v", err)
	}
}

func TestUpdateCreditLimit_Validation(t *testing.T) {
	db := pgtest.New(t)
	svc := NewCreditService(db)
	ctx := context.Background()
	buyer := fxUser(t, db, fxUserOpts{})

	for _, c := range []struct {
		limit  float64
		status string
	}{{-1, ""}, {100, "active"}} {
		if err := svc.UpdateCreditLimit(ctx, buyer, c.limit, c.status); !errors.Is(err, ErrInvalidCreditUpdate) {
			t.Errorf("limit %.0f status %q: err = %v, want ErrInvalidCreditUpdate", c.limit, c.status, err)
		}
	}
	if err := svc.UpdateCreditLimit(ctx, buyer, 0, "suspended"); err != nil {
		t.Fatal(err)
	}
	if got := scalar[string](t, db, `SELECT credit_status FROM users WHERE id = $1`, buyer); got != "suspended" {
		t.Fatalf("credit_status = %q, want suspended", got)
	}
	if err := svc.UpdateCreditLimit(ctx, 999999, 10, ""); !errors.Is(err, ErrUserNotFound) {
		t.Fatalf("unknown user: err = %v, want ErrUserNotFound", err)
	}
}
