package core

import "testing"

// Regression: 19.99 * 100 in float64 is 1998.999..., truncation gives
// 1998. ToMinorUnits must round to 1999.
func TestToMinorUnits_Rounding(t *testing.T) {
	cases := []struct {
		amount float64
		want   int64
	}{
		{19.99, 1999},
		{10.00, 1000},
		{0.07, 7},
		{100.555, 10056}, // rounds half away via math.Round
		{0, 0},
	}
	for _, c := range cases {
		if got := ToMinorUnits(c.amount); got != c.want {
			t.Errorf("ToMinorUnits(%v) = %d, want %d", c.amount, got, c.want)
		}
	}
}

func TestMulRatePence_ExactIntegerMath(t *testing.T) {
	cases := []struct {
		net  int64
		rate float64
		want int64
	}{
		{10000, 20, 2000}, // £100 @20% -> £20
		{5050, 20, 1010},  // £50.50 @20% -> £10.10
		{1999, 20, 400},   // £19.99 @20% -> £4.00 (399.8 rounds up)
		{10000, 5, 500},   // reduced rate
		{10000, 0, 0},     // zero rate
		{333, 20, 67},     // £3.33 @20% -> £0.67 (66.6 rounds up)
		{10000, 7.5, 750}, // fractional rate
		{0, 20, 0},
	}
	for _, c := range cases {
		if got := MulRatePence(c.net, c.rate); got != c.want {
			t.Errorf("MulRatePence(%d, %v) = %d, want %d", c.net, c.rate, got, c.want)
		}
	}
}

func TestFromMinorUnits(t *testing.T) {
	if got := FromMinorUnits(1999); got != 19.99 {
		t.Errorf("FromMinorUnits(1999) = %v, want 19.99", got)
	}
}

// Public registration can only create buyers and sellers.
func TestSanitizeRole_Allowlist(t *testing.T) {
	cases := []struct{ in, want string }{
		{"buyer", "shop_owner"},
		{"shop_owner", "shop_owner"},
		{"seller", "vendor"},
		{"vendor", "vendor"},
		{"driver", "shop_owner"},
		{" Seller ", "vendor"},
		{"admin", "shop_owner"},
		{"ADMIN", "shop_owner"},
		{"", "shop_owner"},
		{"superuser'; DROP TABLE users;--", "shop_owner"},
	}
	for _, c := range cases {
		if got := SanitizeRole(c.in); got != c.want {
			t.Errorf("SanitizeRole(%q) = %q, want %q", c.in, got, c.want)
		}
	}
}
