package core

import "math"

// ToMinorUnits converts a major-unit amount (e.g. GBP) to integer minor units
// (pence) using banker's-safe rounding. Always use this instead of int64(x*100).
func ToMinorUnits(amount float64) int64 {
	return int64(math.Round(amount * 100))
}

// FromMinorUnits converts integer minor units back to major units.
func FromMinorUnits(minor int64) float64 {
	return float64(minor) / 100
}

// MulRatePence applies a percentage rate to integer minor units using exact
// integer math (rate converted to basis points, half-up rounding). Use for
// VAT, commissions, and fees so totals never accumulate float drift.
func MulRatePence(netPence int64, ratePercent float64) int64 {
	bps := int64(math.Round(ratePercent * 100)) // e.g. 20% -> 2000 bps
	return (netPence*bps + 5000) / 10000
}
