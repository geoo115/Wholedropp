package handlers

import (
	"encoding/json"
	"errors"
	"net/http"
	"os"
	"strconv"
	"strings"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/hokodo"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/go-chi/chi/v5"
)

type CreditHandler struct {
	creditService *core.CreditService
	hokodoClient  *hokodo.Client
}

func NewCreditHandler(creditService *core.CreditService, hokodoClient *hokodo.Client) *CreditHandler {
	return &CreditHandler{
		creditService: creditService,
		hokodoClient:  hokodoClient,
	}
}

// GetCreditSummary returns user's credit line summary
func (h *CreditHandler) GetCreditSummary(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	summary, err := h.creditService.GetCreditSummary(r.Context(), userID)
	if err != nil {
		logger.FromContext(r.Context()).Error("credit summary failed", "user_id", userID, "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to get credit summary")
		return
	}

	respondJSON(w, http.StatusOK, summary)
}

// GetTransactions returns user's credit transactions
func (h *CreditHandler) GetTransactions(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit <= 0 {
		limit = 50
	}

	transactions, err := h.creditService.GetTransactionHistory(r.Context(), userID, limit)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get transactions")
		return
	}

	respondJSON(w, http.StatusOK, transactions)
}

// GetInvoices returns user's invoices
func (h *CreditHandler) GetInvoices(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	invoices, err := h.creditService.GetUserInvoices(r.Context(), userID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get invoices")
		return
	}

	if invoices == nil {
		invoices = []core.Invoice{}
	}

	respondJSON(w, http.StatusOK, invoices)
}

// AdminMarkInvoicePaid settles a BNPL invoice after an admin has confirmed
// the buyer's bank transfer. Buyers cannot settle their own invoices: there
// is no online payment step for invoices, so a buyer-facing "pay" endpoint
// would just be "mark my debt as paid".
func (h *CreditHandler) AdminMarkInvoicePaid(w http.ResponseWriter, r *http.Request) {
	invoiceID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil || invoiceID <= 0 {
		respondError(w, http.StatusBadRequest, "Invalid invoice ID")
		return
	}

	var req struct {
		PaymentRef string `json:"payment_ref"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.PaymentRef) == "" {
		respondError(w, http.StatusBadRequest, "payment_ref (bank transfer reference) is required")
		return
	}

	invoice, err := h.creditService.MarkInvoicePaid(r.Context(), invoiceID, strings.TrimSpace(req.PaymentRef))
	switch {
	case errors.Is(err, core.ErrInvoiceNotFound):
		respondError(w, http.StatusNotFound, "Invoice not found")
		return
	case errors.Is(err, core.ErrInvoiceNotPayable):
		respondError(w, http.StatusConflict, "Invoice is already paid")
		return
	case err != nil:
		logger.FromContext(r.Context()).Error("mark invoice paid failed", "invoice_id", invoiceID, "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to mark invoice paid")
		return
	}

	respondJSON(w, http.StatusOK, invoice)
}

// AdminGetUserCredit returns credit info for a specific user (admin only)
func (h *CreditHandler) AdminGetUserCredit(w http.ResponseWriter, r *http.Request) {
	userID, _ := strconv.Atoi(chi.URLParam(r, "id"))
	summary, err := h.creditService.GetCreditSummary(r.Context(), userID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get credit summary")
		return
	}

	respondJSON(w, http.StatusOK, summary)
}

// AdminUpdateCreditLimit sets a buyer's BNPL limit (and optionally the
// credit line status; see CreditService.UpdateCreditLimit).
func (h *CreditHandler) AdminUpdateCreditLimit(w http.ResponseWriter, r *http.Request) {
	userID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid user ID")
		return
	}

	var req struct {
		CreditLimit float64 `json:"credit_limit"`
		Status      string  `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request")
		return
	}

	err = h.creditService.UpdateCreditLimit(r.Context(), userID, req.CreditLimit, req.Status)
	switch {
	case errors.Is(err, core.ErrInvalidCreditUpdate):
		respondError(w, http.StatusBadRequest, err.Error())
		return
	case errors.Is(err, core.ErrUserNotFound):
		respondError(w, http.StatusNotFound, "User not found")
		return
	case err != nil:
		logger.FromContext(r.Context()).Error("update credit limit failed", "user_id", userID, "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to update credit limit")
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Credit limit updated"})
}

// CheckEligibility validates if a user has enough credit for a specific amount
// Uses Hokodo API for real-time credit checking
func (h *CreditHandler) CheckEligibility(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)

	var req struct {
		Amount        float64 `json:"amount"`
		CompanyName   string  `json:"company_name,omitempty"`
		CompanyNumber string  `json:"company_number,omitempty"`
		Email         string  `json:"email,omitempty"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	// If Hokodo is configured, use it for real credit checking
	if h.hokodoClient != nil && req.CompanyName != "" {
		hokodoResp, err := h.hokodoClient.CheckCreditEligibility(hokodo.Company{
			Country:            "GB",
			Name:               req.CompanyName,
			RegistrationNumber: req.CompanyNumber,
			Email:              req.Email,
		})

		if err != nil {
			// Log error but fall back to internal check
			if os.Getenv("LOG_LEVEL") == "debug" {
				respondError(w, http.StatusInternalServerError, "Hokodo check failed: "+err.Error())
				return
			}
		}

		if hokodoResp != nil {
			// Return Hokodo's decision
			respondJSON(w, http.StatusOK, map[string]interface{}{
				"eligible":            hokodoResp.Status == "accepted",
				"pre_approved_amount": hokodoResp.CreditLimit,
				"currency":            hokodoResp.Currency,
				"payment_terms":       hokodoResp.PaymentTerms,
				"status":              hokodoResp.Status,
				"hokodo_company_id":   hokodoResp.ID,
			})
			return
		}
	}

	// Fall back to internal credit check if Hokodo not configured or failed
	result, err := h.creditService.AuthorizeCredit(r.Context(), userID, req.Amount)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to check eligibility")
		return
	}

	respondJSON(w, http.StatusOK, result)
}
