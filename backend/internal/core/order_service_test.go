package core

import "testing"

// Table test of the fulfilment state machine that UpdateOrderStatus and
// UpdateOrderStatusAdmin enforce.
func TestIsValidStatusTransition(t *testing.T) {
	tests := []struct {
		from, to string
		want     bool
	}{
		{"pending", "confirmed", true},
		{"pending", "processing", true},
		{"confirmed", "processing", true},
		{"processing", "ready", true},
		{"processing", "out_for_delivery", true},
		{"ready", "out_for_delivery", true},
		{"pending", "cancelled", true},
		{"processing", "cancelled", true},

		// Delivery needs the customer's OTP (CompleteDelivery), not a status flip.
		{"out_for_delivery", "delivered", false},
		{"pending", "delivered", false},
		// Once a driver has it, the vendor can no longer cancel.
		{"out_for_delivery", "cancelled", false},
		{"ready", "cancelled", false},
		// Terminal and unknown states.
		{"delivered", "cancelled", false},
		{"cancelled", "confirmed", false},
		{"processing", "shipped", false},
	}
	for _, tt := range tests {
		if got := IsValidStatusTransition(tt.from, tt.to); got != tt.want {
			t.Errorf("%s -> %s = %v, want %v", tt.from, tt.to, got, tt.want)
		}
	}
}
