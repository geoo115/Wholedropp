package handlers

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

func TestVendorMiddleware_BlocksSuspendedVendors(t *testing.T) {
	db := pgtest.New(t)

	var ownerID, vendorID int
	if err := db.QueryRow(`INSERT INTO users (email, password_hash, role) VALUES ('v@test.local', 'x', 'vendor') RETURNING id`).Scan(&ownerID); err != nil {
		t.Fatal(err)
	}
	if err := db.QueryRow(`INSERT INTO vendors (user_id, name, status) VALUES ($1, 'V', 'active') RETURNING id`, ownerID).Scan(&vendorID); err != nil {
		t.Fatal(err)
	}

	var seenVendor int
	h := VendorMiddleware(db)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		seenVendor = GetVendorID(r)
		w.WriteHeader(http.StatusNoContent)
	}))
	call := func() int {
		// The user row is not linked (vendor_id NULL), as for older accounts.
		req := httptest.NewRequest(http.MethodGet, "/seller/dashboard", nil)
		req = req.WithContext(context.WithValue(req.Context(), UserContextKey, &core.User{ID: ownerID}))
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		return rec.Code
	}

	if code := call(); code != http.StatusNoContent || seenVendor != vendorID {
		t.Fatalf("active vendor: status %d, vendor %d; want 204 and %d", code, seenVendor, vendorID)
	}

	if _, err := db.Exec(`UPDATE vendors SET status = 'suspended' WHERE id = $1`, vendorID); err != nil {
		t.Fatal(err)
	}
	if code := call(); code != http.StatusForbidden {
		t.Fatalf("suspended vendor: status %d, want 403", code)
	}
}
