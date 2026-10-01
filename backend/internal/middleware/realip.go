package middleware

import (
	"net"
	"net/http"
	"net/netip"
	"strings"
)

// DefaultTrustedProxies covers loopback and private networks, which is
// where the reverse proxy (Caddy on the Docker network) connects from.
var DefaultTrustedProxies = []string{"127.0.0.0/8", "::1/128", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "fc00::/7"}

// RealIP rewrites r.RemoteAddr to the client address reported by
// X-Forwarded-For / X-Real-IP, but only when the TCP peer is a trusted
// proxy.
//
// chi's middleware.RealIP trusts those headers from anyone, and the rate
// limiters key on RemoteAddr, so a client could send a fresh
// X-Forwarded-For per request and never be limited. Here a direct client
// keeps its socket address, and behind a proxy we take the right-most
// X-Forwarded-For entry that is not itself a trusted proxy (entries to its
// left were supplied by the client and cannot be trusted).
func RealIP(trusted []netip.Prefix) func(http.Handler) http.Handler {
	isTrusted := func(a netip.Addr) bool {
		for _, p := range trusted {
			if p.Contains(a.Unmap()) {
				return true
			}
		}
		return false
	}

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			peer, ok := parseAddr(r.RemoteAddr)
			if ok && isTrusted(peer) {
				if client, found := clientFromHeaders(r, isTrusted); found {
					r.RemoteAddr = client.String()
				}
			}
			next.ServeHTTP(w, r)
		})
	}
}

func clientFromHeaders(r *http.Request, isTrusted func(netip.Addr) bool) (netip.Addr, bool) {
	if xff := r.Header.Values("X-Forwarded-For"); len(xff) > 0 {
		hops := strings.Split(strings.Join(xff, ","), ",")
		for i := len(hops) - 1; i >= 0; i-- {
			a, ok := parseAddr(strings.TrimSpace(hops[i]))
			if !ok {
				return netip.Addr{}, false // malformed chain: keep the peer address
			}
			if !isTrusted(a) {
				return a, true
			}
		}
	}
	if a, ok := parseAddr(strings.TrimSpace(r.Header.Get("X-Real-IP"))); ok {
		return a, true
	}
	return netip.Addr{}, false
}

// parseAddr accepts "ip" or "ip:port".
func parseAddr(s string) (netip.Addr, bool) {
	if host, _, err := net.SplitHostPort(s); err == nil {
		s = host
	}
	a, err := netip.ParseAddr(s)
	return a, err == nil
}

// ParsePrefixes parses CIDR strings, skipping blanks.
func ParsePrefixes(cidrs []string) ([]netip.Prefix, error) {
	out := make([]netip.Prefix, 0, len(cidrs))
	for _, c := range cidrs {
		if c = strings.TrimSpace(c); c == "" {
			continue
		}
		p, err := netip.ParsePrefix(c)
		if err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, nil
}
