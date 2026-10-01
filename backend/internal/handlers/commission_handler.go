package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/logger"
)

// CommissionHandler handles commission-related HTTP requests
type CommissionHandler struct {
	commissionService *core.CommissionService
}

// NewCommissionHandler creates a new commission handler
func NewCommissionHandler(cs *core.CommissionService) *CommissionHandler {
	return &CommissionHandler{commissionService: cs}
}

// GetVendorCommissionSummary returns commission overview for the authenticated vendor
func (h *CommissionHandler) GetVendorCommissionSummary(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "User ID not found in context", http.StatusUnauthorized)
		return
	}

	// Get vendor_id from user_id
	vendorID, err := h.commissionService.GetVendorIDByUserID(userID)
	if err != nil {
		http.Error(w, "Vendor not found", http.StatusNotFound)
		return
	}

	summary, err := h.commissionService.GetVendorCommissionSummary(vendorID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    summary,
	})
}

// GetPendingCommissions returns all pending commission records for the vendor
func (h *CommissionHandler) GetPendingCommissions(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "User ID not found in context", http.StatusUnauthorized)
		return
	}

	vendorID, err := h.commissionService.GetVendorIDByUserID(userID)
	if err != nil {
		http.Error(w, "Vendor not found", http.StatusNotFound)
		return
	}

	commissions, err := h.commissionService.GetPendingCommissions(vendorID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    commissions,
	})
}

// GetVendorInvoices returns all invoices for the vendor
func (h *CommissionHandler) GetVendorInvoices(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "User ID not found in context", http.StatusUnauthorized)
		return
	}

	vendorID, err := h.commissionService.GetVendorIDByUserID(userID)
	if err != nil {
		http.Error(w, "Vendor not found", http.StatusNotFound)
		return
	}

	invoices, err := h.commissionService.GetVendorInvoices(vendorID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    invoices,
	})
}

// --- Admin Endpoints ---

// AdminGetAllPendingCommissions returns all vendors with pending commissions
func (h *CommissionHandler) AdminGetAllPendingCommissions(w http.ResponseWriter, r *http.Request) {
	summaries, err := h.commissionService.GetAllPendingCommissions()
	if err != nil {
		logger.FromContext(r.Context()).Error("list pending commissions failed", "error", err)
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    summaries,
	})
}

// AdminGenerateInvoice generates a monthly invoice for a vendor
func (h *CommissionHandler) AdminGenerateInvoice(w http.ResponseWriter, r *http.Request) {
	var req struct {
		VendorID    int    `json:"vendor_id"`
		PeriodStart string `json:"period_start"` // YYYY-MM-DD
		PeriodEnd   string `json:"period_end"`   // YYYY-MM-DD
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	periodStart, err := time.Parse("2006-01-02", req.PeriodStart)
	if err != nil {
		http.Error(w, "Invalid period_start format (use YYYY-MM-DD)", http.StatusBadRequest)
		return
	}

	periodEnd, err := time.Parse("2006-01-02", req.PeriodEnd)
	if err != nil {
		http.Error(w, "Invalid period_end format (use YYYY-MM-DD)", http.StatusBadRequest)
		return
	}

	invoice, err := h.commissionService.GenerateMonthlyInvoice(req.VendorID, periodStart, periodEnd)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    invoice,
		"message": "Invoice generated successfully",
	})
}

// AdminMarkInvoicePaid marks an invoice as paid
func (h *CommissionHandler) AdminMarkInvoicePaid(w http.ResponseWriter, r *http.Request) {
	invoiceIDStr := r.PathValue("id")
	invoiceID, err := strconv.Atoi(invoiceIDStr)
	if err != nil {
		http.Error(w, "Invalid invoice ID", http.StatusBadRequest)
		return
	}

	if err := h.commissionService.MarkInvoicePaid(invoiceID); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"message": "Invoice marked as paid",
	})
}

// AdminUpdateCommissionRate updates a vendor's commission rate
func (h *CommissionHandler) AdminUpdateCommissionRate(w http.ResponseWriter, r *http.Request) {
	var req struct {
		VendorID int     `json:"vendor_id"`
		Rate     float64 `json:"rate"`
		Tier     string  `json:"tier"` // standard, growth, enterprise
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	if req.Rate < 0 || req.Rate > 100 {
		http.Error(w, "Commission rate must be between 0 and 100", http.StatusBadRequest)
		return
	}

	if err := h.commissionService.UpdateVendorCommissionRate(req.VendorID, req.Rate, req.Tier); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"message": "Commission rate updated",
	})
}
