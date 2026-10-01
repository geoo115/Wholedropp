package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestRealIP(t *testing.T) {
	trusted, err := ParsePrefixes(DefaultTrustedProxies)
	if err != nil {
		t.Fatal(err)
	}
	cases := []struct {
		name, peer, xff, realIP, want string
	}{
		{"direct client spoofing XFF is ignored", "203.0.113.7:5000", "1.2.3.4", "", "203.0.113.7:5000"},
		{"direct client spoofing X-Real-IP is ignored", "203.0.113.7:5000", "", "1.2.3.4", "203.0.113.7:5000"},
		{"behind proxy: client from XFF", "172.18.0.5:40000", "198.51.100.9", "", "198.51.100.9"},
		{"behind proxy: spoofed left-most entries skipped", "172.18.0.5:40000", "1.2.3.4, 198.51.100.9", "", "198.51.100.9"},
		{"behind two proxies", "10.0.0.2:1", "198.51.100.9, 10.0.0.3", "", "198.51.100.9"},
		{"behind proxy: X-Real-IP fallback", "127.0.0.1:1", "", "198.51.100.9", "198.51.100.9"},
		{"behind proxy: garbage XFF keeps peer", "127.0.0.1:1", "not-an-ip", "", "127.0.0.1:1"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			var got string
			h := RealIP(trusted)(http.HandlerFunc(func(_ http.ResponseWriter, r *http.Request) { got = r.RemoteAddr }))
			req := httptest.NewRequest(http.MethodGet, "/", nil)
			req.RemoteAddr = c.peer
			if c.xff != "" {
				req.Header.Set("X-Forwarded-For", c.xff)
			}
			if c.realIP != "" {
				req.Header.Set("X-Real-IP", c.realIP)
			}
			h.ServeHTTP(httptest.NewRecorder(), req)
			if got != c.want {
				t.Fatalf("RemoteAddr = %q, want %q", got, c.want)
			}
		})
	}
}
