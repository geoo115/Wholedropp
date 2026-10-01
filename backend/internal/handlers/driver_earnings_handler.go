package handlers

import (
	"net/http"
)

// GetEarnings returns earnings summary for a driver
func (h *DriverHandler) GetEarnings(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)
	period := r.URL.Query().Get("period") // week, month, all

	if period == "" {
		period = "week"
	}

	earnings, err := h.driverService.GetEarnings(driverID, period)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch earnings")
		return
	}

	respondJSON(w, http.StatusOK, earnings)
}

// GetPerformance returns performance stats for a driver
func (h *DriverHandler) GetPerformance(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)

	stats, err := h.driverService.GetPerformanceStats(r.Context(), driverID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch performance stats")
		return
	}

	respondJSON(w, http.StatusOK, stats)
}
