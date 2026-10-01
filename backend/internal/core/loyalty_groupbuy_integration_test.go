package core

import (
	"context"
	"errors"
	"sync"
	"sync/atomic"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// The balance used to be read, compared, then decremented in a separate
// statement: parallel redemptions all passed the check.
func TestRedeemReward_ConcurrentRedemptionsCannotOverspend(t *testing.T) {
	db := pgtest.New(t)
	svc := NewLoyaltyService(db)
	rewards, err := svc.GetRewards()
	if err != nil || len(rewards) == 0 {
		t.Fatalf("GetRewards: %v", err)
	}
	reward := rewards[0]
	user := fxUser(t, db, fxUserOpts{})
	if _, err := db.Exec(`UPDATE users SET loyalty_points_balance = $1 WHERE id = $2`, 2*reward.PointsCost, user); err != nil {
		t.Fatal(err)
	}

	var ok, refused atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 6; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			switch err := svc.RedeemReward(context.Background(), user, reward.ID); {
			case err == nil:
				ok.Add(1)
			case errors.Is(err, ErrInsufficientPoints):
				refused.Add(1)
			default:
				t.Errorf("RedeemReward: %v", err)
			}
		}()
	}
	wg.Wait()

	if ok.Load() != 2 || refused.Load() != 4 {
		t.Fatalf("redeemed=%d refused=%d, want 2 and 4", ok.Load(), refused.Load())
	}
	if got := scalar[int](t, db, `SELECT loyalty_points_balance FROM users WHERE id = $1`, user); got != 0 {
		t.Fatalf("balance = %d, want 0", got)
	}
	if got := scalar[int](t, db, `SELECT COUNT(*) FROM loyalty_points WHERE user_id = $1 AND type = 'REDEEMED'`, user); got != 2 {
		t.Fatalf("ledger rows = %d, want 2", got)
	}
}

// Capacity was checked before the participant row was written, without a
// lock, so concurrent joins could overshoot max_quantity.
func TestJoinGroupBuy_ConcurrentJoinsRespectMaxQuantity(t *testing.T) {
	db := pgtest.New(t)
	svc := NewGroupBuyService(db)
	vendorID := fxVendor(t, db, fxVendorOpts{})
	productID := fxProduct(t, db, vendorID, 10, 100, 20)
	groupBuyID := scalar[int](t, db, `
		INSERT INTO group_buys (product_id, vendor_id, name, original_price, group_price, min_quantity, max_quantity, ends_at)
		VALUES ($1, $2, 'Bulk rice', 10, 8, 4, 10, NOW() + interval '7 days') RETURNING id`, productID, vendorID)

	var joined, full atomic.Int64
	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		buyer := fxUser(t, db, fxUserOpts{})
		wg.Add(1)
		go func() {
			defer wg.Done()
			switch _, err := svc.JoinGroupBuy(context.Background(), buyer, groupBuyID, 2); {
			case err == nil:
				joined.Add(1)
			case errors.Is(err, ErrGroupBuyFull):
				full.Add(1)
			default:
				t.Errorf("JoinGroupBuy: %v", err)
			}
		}()
	}
	wg.Wait()

	if joined.Load() != 5 || full.Load() != 3 {
		t.Fatalf("joined=%d full=%d, want 5 and 3", joined.Load(), full.Load())
	}
	if got := scalar[int](t, db, `SELECT current_quantity FROM group_buys WHERE id = $1`, groupBuyID); got != 10 {
		t.Fatalf("current_quantity = %d, want 10", got)
	}
}

func TestJoinGroupBuy_RejoinStartsFromNewQuantity(t *testing.T) {
	db := pgtest.New(t)
	svc := NewGroupBuyService(db)
	ctx := context.Background()
	vendorID := fxVendor(t, db, fxVendorOpts{})
	productID := fxProduct(t, db, vendorID, 10, 100, 20)
	groupBuyID := scalar[int](t, db, `
		INSERT INTO group_buys (product_id, vendor_id, name, original_price, group_price, min_quantity, ends_at)
		VALUES ($1, $2, 'Bulk oil', 10, 8, 50, NOW() + interval '7 days') RETURNING id`, productID, vendorID)
	buyer := fxUser(t, db, fxUserOpts{})

	if _, err := svc.JoinGroupBuy(ctx, buyer, groupBuyID, 5); err != nil {
		t.Fatal(err)
	}
	if err := svc.LeaveGroupBuy(buyer, groupBuyID); err != nil {
		t.Fatal(err)
	}
	p, err := svc.JoinGroupBuy(ctx, buyer, groupBuyID, 2)
	if err != nil || p.Quantity != 2 {
		t.Fatalf("rejoin = %+v, %v; want quantity 2 (not 7)", p, err)
	}
}
