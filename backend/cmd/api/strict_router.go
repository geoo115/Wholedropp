package main

import (
	"net/http"
	"sort"

	"github.com/go-chi/chi/v5"
)

// strictRouter wraps a chi.Router and records every method+path it
// registers. chi silently keeps the last handler when the same route is
// registered twice; that hid two dead admin handlers in this codebase.
// newRouter turns any duplicate into a startup error instead.
type strictRouter struct {
	chi.Router
	prefix string
	seen   map[string]int
}

func newStrictRouter() *strictRouter {
	return &strictRouter{Router: chi.NewRouter(), seen: map[string]int{}}
}

func (s *strictRouter) child(r chi.Router, prefix string) *strictRouter {
	return &strictRouter{Router: r, prefix: prefix, seen: s.seen}
}

func (s *strictRouter) record(method, pattern string) {
	s.seen[method+" "+s.prefix+pattern]++
}

// duplicates lists routes registered more than once.
func (s *strictRouter) duplicates() []string {
	var dups []string
	for route, n := range s.seen {
		if n > 1 {
			dups = append(dups, route)
		}
	}
	sort.Strings(dups)
	return dups
}

func (s *strictRouter) Get(p string, h http.HandlerFunc) { s.record("GET", p); s.Router.Get(p, h) }
func (s *strictRouter) Post(p string, h http.HandlerFunc) {
	s.record("POST", p)
	s.Router.Post(p, h)
}
func (s *strictRouter) Put(p string, h http.HandlerFunc) { s.record("PUT", p); s.Router.Put(p, h) }
func (s *strictRouter) Patch(p string, h http.HandlerFunc) {
	s.record("PATCH", p)
	s.Router.Patch(p, h)
}
func (s *strictRouter) Delete(p string, h http.HandlerFunc) {
	s.record("DELETE", p)
	s.Router.Delete(p, h)
}
func (s *strictRouter) Handle(p string, h http.Handler) { s.record("*", p); s.Router.Handle(p, h) }

func (s *strictRouter) Route(p string, fn func(r chi.Router)) chi.Router {
	sub := s.child(chi.NewRouter(), s.prefix+p)
	fn(sub)
	s.Router.Mount(p, sub.Router)
	return sub
}

func (s *strictRouter) Group(fn func(r chi.Router)) chi.Router {
	g := s.child(s.Router.With(), s.prefix)
	fn(g)
	return g
}

func (s *strictRouter) With(mw ...func(http.Handler) http.Handler) chi.Router {
	return s.child(s.Router.With(mw...), s.prefix)
}
