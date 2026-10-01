package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/go-chi/chi/v5"
)

type AccountingHandler struct {
	accountingService *core.AccountingService
}

func NewAccountingHandler(accountingService *core.AccountingService) *AccountingHandler {
	return &AccountingHandler{accountingService: accountingService}
}

// GetDashboard returns accounting dashboard summary
func (h *AccountingHandler) GetDashboard(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	period := r.URL.Query().Get("period")
	if period == "" {
		period = "30d"
	}

	dashboard, err := h.accountingService.GetDashboard(userID, period)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get dashboard data")
		return
	}

	respondJSON(w, http.StatusOK, dashboard)
}

// CreateExpense creates a new expense
func (h *AccountingHandler) CreateExpense(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)

	var req struct {
		Category          string  `json:"category"`
		Amount            float64 `json:"amount"`
		Description       string  `json:"description"`
		Date              string  `json:"date"`
		VendorID          *int    `json:"vendor_id,omitempty"`
		ReceiptURL        string  `json:"receipt_url"`
		IsRecurring       bool    `json:"is_recurring"`
		RecurringInterval string  `json:"recurring_interval"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	// Validate required fields
	if req.Category == "" || req.Amount <= 0 || req.Date == "" {
		respondError(w, http.StatusBadRequest, "Category, amount, and date are required")
		return
	}

	// Parse date
	date, err := time.Parse("2006-01-02", req.Date)
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid date format")
		return
	}

	expense := &core.Expense{
		UserID:            userID,
		Category:          req.Category,
		Amount:            req.Amount,
		Description:       req.Description,
		Date:              date,
		VendorID:          req.VendorID,
		ReceiptURL:        req.ReceiptURL,
		IsRecurring:       req.IsRecurring,
		RecurringInterval: req.RecurringInterval,
	}

	if err := h.accountingService.CreateExpense(expense); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to create expense")
		return
	}

	respondJSON(w, http.StatusCreated, expense)
}

// GetExpenses returns list of expenses
func (h *AccountingHandler) GetExpenses(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)

	category := r.URL.Query().Get("category")
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit == 0 {
		limit = 50
	}

	var startDate, endDate *time.Time
	if sd := r.URL.Query().Get("start_date"); sd != "" {
		if parsed, err := time.Parse("2006-01-02", sd); err == nil {
			startDate = &parsed
		}
	}
	if ed := r.URL.Query().Get("end_date"); ed != "" {
		if parsed, err := time.Parse("2006-01-02", ed); err == nil {
			endDate = &parsed
		}
	}

	expenses, err := h.accountingService.GetExpenses(userID, category, startDate, endDate, limit)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get expenses")
		return
	}

	respondJSON(w, http.StatusOK, expenses)
}

// GetExpense returns a single expense
func (h *AccountingHandler) GetExpense(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	expenseID, _ := strconv.Atoi(chi.URLParam(r, "id"))

	expense, err := h.accountingService.GetExpense(expenseID, userID)
	if err != nil {
		respondError(w, http.StatusNotFound, "Expense not found")
		return
	}

	respondJSON(w, http.StatusOK, expense)
}

// UpdateExpense updates an expense
func (h *AccountingHandler) UpdateExpense(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	expenseID, _ := strconv.Atoi(chi.URLParam(r, "id"))

	// Get existing expense
	expense, err := h.accountingService.GetExpense(expenseID, userID)
	if err != nil {
		respondError(w, http.StatusNotFound, "Expense not found")
		return
	}

	// Parse update request
	var req struct {
		Category          string  `json:"category"`
		Amount            float64 `json:"amount"`
		Description       string  `json:"description"`
		Date              string  `json:"date"`
		VendorID          *int    `json:"vendor_id"`
		ReceiptURL        string  `json:"receipt_url"`
		IsRecurring       bool    `json:"is_recurring"`
		RecurringInterval string  `json:"recurring_interval"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	// Update fields
	if req.Category != "" {
		expense.Category = req.Category
	}
	if req.Amount > 0 {
		expense.Amount = req.Amount
	}
	if req.Description != "" {
		expense.Description = req.Description
	}
	if req.Date != "" {
		if date, err := time.Parse("2006-01-02", req.Date); err == nil {
			expense.Date = date
		}
	}
	expense.VendorID = req.VendorID
	expense.ReceiptURL = req.ReceiptURL
	expense.IsRecurring = req.IsRecurring
	expense.RecurringInterval = req.RecurringInterval

	if err := h.accountingService.UpdateExpense(expense); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to update expense")
		return
	}

	respondJSON(w, http.StatusOK, expense)
}

// DeleteExpense deletes an expense
func (h *AccountingHandler) DeleteExpense(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	expenseID, _ := strconv.Atoi(chi.URLParam(r, "id"))

	if err := h.accountingService.DeleteExpense(expenseID, userID); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to delete expense")
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Expense deleted successfully"})
}

// GetCategories returns list of HMRC expense categories
// TODO: Implement expense_categories table and query
func (h *AccountingHandler) GetCategories(w http.ResponseWriter, r *http.Request) {
	type Category struct {
		ID                int     `json:"id"`
		Name              string  `json:"name"`
		Description       string  `json:"description"`
		DefaultVATRate    float64 `json:"default_vat_rate"`
		AllowsVATRecovery bool    `json:"allows_vat_recovery"`
	}

	// Return empty array stub until expense_categories table is created
	categories := []Category{}
	respondJSON(w, http.StatusOK, categories)
}

// GetProfitLoss returns profit & loss statement
func (h *AccountingHandler) GetProfitLoss(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)

	// Parse date range
	startDateStr := r.URL.Query().Get("start_date")
	endDateStr := r.URL.Query().Get("end_date")

	var startDate, endDate time.Time
	var err error

	if startDateStr == "" {
		// Default to current month
		now := time.Now()
		startDate = time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.UTC)
	} else {
		startDate, err = time.Parse("2006-01-02", startDateStr)
		if err != nil {
			respondError(w, http.StatusBadRequest, "Invalid start_date format")
			return
		}
	}

	if endDateStr == "" {
		endDate = time.Now()
	} else {
		endDate, err = time.Parse("2006-01-02", endDateStr)
		if err != nil {
			respondError(w, http.StatusBadRequest, "Invalid end_date format")
			return
		}
	}

	pl, err := h.accountingService.GetProfitLoss(userID, startDate, endDate)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to generate profit & loss")
		return
	}

	respondJSON(w, http.StatusOK, pl)
}

// AdminGetRevenueBreakdown returns platform revenue stats (admin)
func (h *AccountingHandler) AdminGetRevenueBreakdown(w http.ResponseWriter, r *http.Request) {
	stats, err := h.accountingService.GetPlatformRevenueStats()
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get revenue stats")
		return
	}

	respondJSON(w, http.StatusOK, stats)
}
