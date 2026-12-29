package core

import "testing"

// Without its version, a cached profile refuses the tokens of every user who
// once changed the password, and accepts the ones from before.
func TestSessionCacheKeepsTheTokenVersion(t *testing.T) {
	raw, err := encodeSession(&User{ID: 7, Email: "a@example.test", TokenVersion: 3})
	if err != nil {
		t.Fatal(err)
	}
	u, err := decodeSession(raw)
	if err != nil || u.ID != 7 || u.Email != "a@example.test" || u.TokenVersion != 3 {
		t.Errorf("%+v, %v", u, err)
	}
}
