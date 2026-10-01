package core

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"
)

// ErrInvalidOAuthState: the OAuth callback's state is forged, expired, or
// belongs to a different user.
var ErrInvalidOAuthState = errors.New("invalid or expired OAuth state")

// SignOAuthState returns an OAuth "state" value bound to userID that
// expires after ttl. It is HMAC-signed, so nothing has to be stored: the
// callback proves it continues a flow this user started (prevents login
// CSRF, where a victim is linked to the attacker's Xero organisation).
func SignOAuthState(key []byte, userID int, ttl time.Duration, now time.Time) (string, error) {
	nonce := make([]byte, 12)
	if _, err := rand.Read(nonce); err != nil {
		return "", err
	}
	payload := fmt.Sprintf("%d.%d.%s", userID, now.Add(ttl).Unix(), hex.EncodeToString(nonce))
	return base64.RawURLEncoding.EncodeToString([]byte(payload)) + "." +
		base64.RawURLEncoding.EncodeToString(oauthStateMAC(key, payload)), nil
}

// VerifyOAuthState checks state's signature, expiry and owner.
func VerifyOAuthState(key []byte, state string, userID int, now time.Time) error {
	encPayload, encMAC, ok := strings.Cut(state, ".")
	if !ok {
		return ErrInvalidOAuthState
	}
	payload, err1 := base64.RawURLEncoding.DecodeString(encPayload)
	mac, err2 := base64.RawURLEncoding.DecodeString(encMAC)
	if err1 != nil || err2 != nil || !hmac.Equal(mac, oauthStateMAC(key, string(payload))) {
		return ErrInvalidOAuthState
	}
	parts := strings.Split(string(payload), ".")
	if len(parts) != 3 {
		return ErrInvalidOAuthState
	}
	uid, err1 := strconv.Atoi(parts[0])
	exp, err2 := strconv.ParseInt(parts[1], 10, 64)
	if err1 != nil || err2 != nil || uid != userID || now.Unix() > exp {
		return ErrInvalidOAuthState
	}
	return nil
}

func oauthStateMAC(key []byte, payload string) []byte {
	m := hmac.New(sha256.New, key)
	m.Write([]byte("oauth-state:v1:"))
	m.Write([]byte(payload))
	return m.Sum(nil)
}
