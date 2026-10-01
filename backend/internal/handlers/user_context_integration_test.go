package handlers

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

// The loyalty and checkout-preference handlers looked the user up with a
// plain "user_id" string key, which AuthMiddleware never sets, so they
// answered 401 to every signed-in user.
func TestHandlersReadTheAuthenticatedUser(t *testing.T) {
	db := pgtest.New(t)
	var userID int
	if err := db.QueryRow(`INSERT INTO users (email, password_hash) VALUES ('ctx@test.local', 'x') RETURNING id`).Scan(&userID); err != nil {
		t.Fatal(err)
	}

	loyalty := NewLoyaltyHandler(db)
	prefs := NewPreferencesHandler(db)
	for name, h := range map[string]http.HandlerFunc{
		"loyalty history":  loyalty.GetHistory,
		"user preferences": prefs.GetPreferences,
	} {
		req := httptest.NewRequest(http.MethodGet, "/", nil)
		req = req.WithContext(context.WithValue(req.Context(), UserContextKey, &core.User{ID: userID}))
		rec := httptest.NewRecorder()
		h(rec, req)
		if rec.Code == http.StatusUnauthorized {
			t.Errorf("%s: 401 for an authenticated user", name)
		}
	}
}
