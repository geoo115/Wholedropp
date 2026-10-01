package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/go-chi/chi/v5"
)

// AdminHandler handles admin-specific HTTP requests
type AdminHandler struct {
	adminService    *core.AdminService
	settingsService *core.SettingsService
}

// NewAdminHandler creates a new AdminHandler
func NewAdminHandler(adminService *core.AdminService, settingsService *core.SettingsService) *AdminHandler {
	return &AdminHandler{
		adminService:    adminService,
		settingsService: settingsService,
	}
}

// GetUserDetail returns detailed information about a user
func (h *AdminHandler) GetUserDetail(w http.ResponseWriter, r *http.Request) {
	userID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid user ID"))
		return
	}

	user, err := h.adminService.GetUserDetail(userID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get user detail: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, user)
}

// CreateUser creates a new user
func (h *AdminHandler) CreateUser(w http.ResponseWriter, r *http.Request) {
	var req core.CreateUserRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	// Basic validation
	if req.Email == "" || req.Password == "" || req.BusinessName == "" {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Missing required fields"))
		return
	}

	if err := h.adminService.CreateUser(req); err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to create user: %v", err))
		return
	}

	respondJSON(w, http.StatusCreated, map[string]string{"message": "User created successfully"})
}

// UpdateUser updates user details
func (h *AdminHandler) UpdateUser(w http.ResponseWriter, r *http.Request) {
	userID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid user ID"))
		return
	}

	var req core.UpdateUserRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	err = h.adminService.UpdateUser(userID, req)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to update user: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "User updated successfully"})
}

// UpdateUserStatus updates a user's verification status
func (h *AdminHandler) UpdateUserStatus(w http.ResponseWriter, r *http.Request) {
	userID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid user ID"))
		return
	}

	var req struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	err = h.adminService.UpdateUserStatus(userID, req.Status)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to update user status: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "User status updated successfully"})
}

// GetUserOrders returns orders for a specific user
func (h *AdminHandler) GetUserOrders(w http.ResponseWriter, r *http.Request) {
	userID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid user ID"))
		return
	}

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit == 0 {
		limit = 20
	}

	orders, err := h.adminService.GetUserOrders(userID, limit)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get user orders: %v", err))
		return
	}

	if orders == nil {
		orders = []core.Order{}
	}

	respondJSON(w, http.StatusOK, orders)
}

// GetVendorDetail returns detailed information about a vendor
func (h *AdminHandler) GetVendorDetail(w http.ResponseWriter, r *http.Request) {
	vendorID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid vendor ID"))
		return
	}

	vendor, err := h.adminService.GetVendorDetail(vendorID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get vendor detail: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, vendor)
}

// UpdateVendor updates vendor details
func (h *AdminHandler) UpdateVendor(w http.ResponseWriter, r *http.Request) {
	vendorID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid vendor ID"))
		return
	}

	var req core.UpdateVendorRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	err = h.adminService.UpdateVendor(vendorID, req)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to update vendor: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Vendor updated successfully"})
}

// UpdateVendorCommission updates a vendor's commission rate
func (h *AdminHandler) UpdateVendorCommission(w http.ResponseWriter, r *http.Request) {
	vendorID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid vendor ID"))
		return
	}

	var req struct {
		CommissionRate float64 `json:"commission_rate"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	err = h.adminService.UpdateVendorCommission(vendorID, req.CommissionRate)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to update commission rate: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Commission rate updated successfully"})
}

// CreateVendor creates a new vendor (admin action)
func (h *AdminHandler) CreateVendor(w http.ResponseWriter, r *http.Request) {
	var req core.CreateVendorRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	// Basic validation
	if req.Name == "" || req.ContactEmail == "" || req.Password == "" {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Missing required fields"))
		return
	}

	vendorID, err := h.adminService.CreateVendor(req)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to create vendor: %v", err))
		return
	}

	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"message":   "Vendor created successfully",
		"vendor_id": vendorID,
	})
}

// GetVendorPayouts returns payout history for a specific vendor
func (h *AdminHandler) GetVendorPayouts(w http.ResponseWriter, r *http.Request) {
	vendorID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid vendor ID"))
		return
	}

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit == 0 {
		limit = 20
	}

	payouts, err := h.adminService.GetVendorPayouts(vendorID, limit)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get vendor payouts: %v", err))
		return
	}

	if payouts == nil {
		payouts = []core.VendorPayout{}
	}

	respondJSON(w, http.StatusOK, payouts)
}

// GetAnalytics returns comprehensive platform analytics
// GetAnalytics returns comprehensive platform analytics
// TODO: Implement full analytics service integration
func (h *AdminHandler) GetAnalytics(w http.ResponseWriter, r *http.Request) {
	// Return stub analytics data until service is fully implemented
	analytics := map[string]interface{}{
		"total_revenue":  0,
		"total_orders":   0,
		"total_users":    0,
		"total_vendors":  0,
		"total_products": 0,
		"active_users":   0,
		"growth_rate":    0,
	}
	respondJSON(w, http.StatusOK, analytics)
}

// GetCategories returns all categories with product counts
func (h *AdminHandler) GetCategories(w http.ResponseWriter, r *http.Request) {
	categories, err := h.adminService.GetCategories()
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get categories: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, categories)
}

// CreateCategory creates a new category
func (h *AdminHandler) CreateCategory(w http.ResponseWriter, r *http.Request) {
	var req core.CreateCategoryRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	categoryID, err := h.adminService.CreateCategory(req)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to create category: %v", err))
		return
	}

	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"message": "Category created successfully",
		"id":      categoryID,
	})
}

// UpdateCategory updates a category
func (h *AdminHandler) UpdateCategory(w http.ResponseWriter, r *http.Request) {
	categoryID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid category ID"))
		return
	}

	var req core.UpdateCategoryRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	err = h.adminService.UpdateCategory(categoryID, req)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to update category: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Category updated successfully"})
}

// DeleteCategory deletes a category
func (h *AdminHandler) DeleteCategory(w http.ResponseWriter, r *http.Request) {
	categoryID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid category ID"))
		return
	}

	err = h.adminService.DeleteCategory(categoryID)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to delete category: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Category deleted successfully"})
}

// GetSettings returns platform settings
func (h *AdminHandler) GetSettings(w http.ResponseWriter, r *http.Request) {
	settings, err := h.settingsService.GetSettings()
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to get settings: %v", err))
		return
	}
	respondJSON(w, http.StatusOK, settings)
}

// UpdateSettings updates platform settings
func (h *AdminHandler) UpdateSettings(w http.ResponseWriter, r *http.Request) {
	var settings core.PlatformSettings
	if err := json.NewDecoder(r.Body).Decode(&settings); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	// DEBUG LOG

	err := h.settingsService.UpdateSettings(settings)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to update settings: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Settings updated successfully"})
}

// GetAuditLogs returns audit logs with optional filtering
// GetAuditLogs returns audit logs with optional filtering
// TODO: Implement audit logging system
func (h *AdminHandler) GetAuditLogs(w http.ResponseWriter, r *http.Request) {
	// Return empty array stub until audit logging is implemented
	logs := []map[string]interface{}{}
	respondJSON(w, http.StatusOK, logs)
}

// ListUsers returns all users
func (h *AdminHandler) ListUsers(w http.ResponseWriter, r *http.Request) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit == 0 {
		limit = 50
	}
	offset := (page - 1) * limit
	role := r.URL.Query().Get("role")

	users, err := h.adminService.ListUsers(role, limit, offset)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("Failed to list users: %v", err))
		return
	}

	if users == nil {
		users = []core.UserDetail{}
	}

	respondJSON(w, http.StatusOK, users)
}
