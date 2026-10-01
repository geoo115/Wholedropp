package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
)

// GetAvailableJobs returns delivery jobs available for drivers to accept
func (h *DriverHandler) GetAvailableJobs(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)

	// Parse query parameters
	radiusKm, _ := strconv.ParseFloat(r.URL.Query().Get("radius"), 64)
	if radiusKm == 0 {
		radiusKm = 15.0 // Default 15km
	}

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit == 0 {
		limit = 20
	}

	jobs, err := h.driverService.GetAvailableJobs(driverID, radiusKm, limit)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch available jobs")
		return
	}

	if jobs == nil {
		jobs = []core.AvailableJob{}
	}

	respondJSON(w, http.StatusOK, jobs)
}

// AcceptJob assigns a delivery job to the driver
func (h *DriverHandler) AcceptJob(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)

	var req struct {
		OrderID int `json:"order_id"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if req.OrderID == 0 {
		respondError(w, http.StatusBadRequest, "order_id is required")
		return
	}

	err := h.driverService.AcceptJob(r.Context(), driverID, req.OrderID)
	if err != nil {
		// Check for specific error messages
		errMsg := err.Error()
		if errMsg == "order not found" {
			respondError(w, http.StatusNotFound, "Order not found")
		} else if errMsg == "order already assigned to another driver" {
			respondError(w, http.StatusConflict, "This job has already been taken by another driver")
		} else {
			respondError(w, http.StatusInternalServerError, "Failed to accept job: "+errMsg)
		}
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"success":  true,
		"message":  "Job accepted successfully",
		"order_id": req.OrderID,
	})
}

// DeclineJob logs that a driver declined a job
func (h *DriverHandler) DeclineJob(w http.ResponseWriter, r *http.Request) {
	driverID := GetUserID(r)

	var req struct {
		OrderID int    `json:"order_id"`
		Reason  string `json:"reason"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if req.OrderID == 0 {
		respondError(w, http.StatusBadRequest, "order_id is required")
		return
	}

	err := h.driverService.DeclineJob(r.Context(), driverID, req.OrderID, req.Reason)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to log decline")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"success": true,
		"message": "Job declined",
	})
}
