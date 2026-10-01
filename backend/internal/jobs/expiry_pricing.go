package jobs

import (
	"context"
	"database/sql"
	"fmt"
)

// expiryDiscounts: the closer to its expiry date, the bigger the discount.
// Applied most aggressive first; a product never moves to a smaller one.
var expiryDiscounts = []struct {
	withinDays int
	percent    float64
}{
	{7, 40},
	{14, 25},
	{30, 10},
}

// ApplyExpiryPricing discounts short-dated stock and flags it as
// clearance. The price is always computed from original_price, so running
// it again (or on another replica) does not compound the discount.
func ApplyExpiryPricing(ctx context.Context, db *sql.DB) error {
	for _, d := range expiryDiscounts {
		if _, err := db.ExecContext(ctx, `
			UPDATE products
			SET original_price   = COALESCE(original_price, unit_price),
			    unit_price       = ROUND(COALESCE(original_price, unit_price) * (1 - $1::numeric / 100), 2),
			    discount_percent = $1::numeric,
			    is_clearance     = TRUE,
			    updated_at       = NOW()
			WHERE expiry_date <= CURRENT_DATE + make_interval(days => $2)
			  AND expiry_date >= CURRENT_DATE
			  AND discount_percent < $1::numeric
			  AND is_active = TRUE
		`, d.percent, d.withinDays); err != nil {
			return fmt.Errorf("apply %.0f%% expiry discount: %w", d.percent, err)
		}
	}
	return nil
}
