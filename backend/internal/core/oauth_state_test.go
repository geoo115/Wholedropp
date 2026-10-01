package core

import (
	"errors"
	"strings"
	"testing"
	"time"
)

func TestOAuthState(t *testing.T) {
	key := []byte("test-key")
	now := time.Unix(1_700_000_000, 0)
	state, err := SignOAuthState(key, 42, 10*time.Minute, now)
	if err != nil {
		t.Fatal(err)
	}

	if err := VerifyOAuthState(key, state, 42, now.Add(time.Minute)); err != nil {
		t.Fatalf("valid state rejected: %v", err)
	}

	forgedMAC := state[:strings.Index(state, ".")+1] + "AAAA"
	cases := map[string]struct {
		key   []byte
		state string
		user  int
		at    time.Time
	}{
		"other user":       {key, state, 43, now},
		"expired":          {key, state, 42, now.Add(11 * time.Minute)},
		"wrong key":        {[]byte("other"), state, 42, now},
		"forged signature": {key, forgedMAC, 42, now},
		"old format":       {key, "state_*", 42, now},
	}
	for name, c := range cases {
		if err := VerifyOAuthState(c.key, c.state, c.user, c.at); !errors.Is(err, ErrInvalidOAuthState) {
			t.Errorf("%s: err = %v, want ErrInvalidOAuthState", name, err)
		}
	}
}
