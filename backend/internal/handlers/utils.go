package handlers

import (
	"net/http"
	"strconv"
)

// GetPaginationParams extracts limit and offset from request with safety bounds
// Default limit: 20
// Max limit: 100
func GetPaginationParams(r *http.Request) (limit, offset int) {
	q := r.URL.Query()

	limit, _ = strconv.Atoi(q.Get("limit"))
	if limit <= 0 {
		limit = 20
	} else if limit > 100 {
		limit = 100
	}

	offset, _ = strconv.Atoi(q.Get("offset"))
	if offset < 0 {
		offset = 0
	}

	return limit, offset
}
