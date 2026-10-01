package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/go-chi/chi/v5"
)

// UKHandler handles UK-specific endpoints
type UKHandler struct {
	productService     *core.ProductService
	gdprService        *core.GDPRService
	integrationService *core.IntegrationService
	vatService         *core.VATService
	geoService         *core.GeoService
	oauthStateKey      []byte
}

// NewUKHandler creates a new UK features handler
func NewUKHandler(
	productService *core.ProductService,
	gdprService *core.GDPRService,
	integrationService *core.IntegrationService,
	vatService *core.VATService,
	geoService *core.GeoService,
	oauthStateKey []byte,
) *UKHandler {
	return &UKHandler{
		productService:     productService,
		gdprService:        gdprService,
		integrationService: integrationService,
		vatService:         vatService,
		geoService:         geoService,
		oauthStateKey:      oauthStateKey,
	}
}

// GetProductByBarcode handles GET /api/v1/products/barcode/{ean}
// @Summary Find product by barcode
// @Description Returns the cheapest product matching the EAN-13 barcode
// @Tags Products
// @Param ean path string true "EAN-13 barcode"
// @Success 200 {object} core.Product
// @Router /api/v1/products/barcode/{ean} [get]
func (h *UKHandler) GetProductByBarcode(w http.ResponseWriter, r *http.Request) {
	barcode := chi.URLParam(r, "ean")

	if len(barcode) != 13 {
		respondError(w, http.StatusBadRequest, "Invalid EAN-13 barcode: must be 13 digits")
		return
	}

	product, err := h.productService.GetProductByBarcode(barcode)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to lookup barcode")
		return
	}

	if product == nil {
		respondError(w, http.StatusNotFound, "Product not found for barcode")
		return
	}

	respondJSON(w, http.StatusOK, product)
}

// GetClearanceProducts handles GET /api/v1/products/clearance
// @Summary List clearance products
// @Description Returns short-dated and clearance products
// @Tags Products
// @Param limit query int false "Limit results (default 20)"
// @Success 200 {array} core.ClearanceProduct
// @Router /api/v1/products/clearance [get]
func (h *UKHandler) GetClearanceProducts(w http.ResponseWriter, r *http.Request) {
	limit := 20 // Default limit
	if l := r.URL.Query().Get("limit"); l != "" {
		if parsed, err := strconv.Atoi(l); err == nil && parsed > 0 && parsed <= 100 {
			limit = parsed
		}
	}

	products, err := h.productService.GetClearanceProducts(limit)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get clearance products")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"products": products,
		"count":    len(products),
	})
}

// GetFrequentItems handles GET /api/v1/orders/frequent-items
// @Summary Get frequently ordered items
// @Description Returns user's most frequently ordered products for quick reorder
// @Tags Orders
// @Success 200 {array} core.FrequentItem
// @Router /api/v1/orders/frequent-items [get]
func (h *UKHandler) GetFrequentItems(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		respondError(w, http.StatusUnauthorized, "User not authenticated")
		return
	}

	items, err := h.productService.GetFrequentItems(userID, 10)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to get frequent items")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"items": items,
		"count": len(items),
	})
}

// RequestDataDeletion handles POST /api/v1/me/request-deletion
// @Summary Request GDPR data deletion
// @Description Initiates GDPR data deletion request, anonymizing user data while retaining order history for HMRC compliance
// @Tags User
// @Success 200 {object} core.GDPRRequest
// @Router /api/v1/me/request-deletion [post]
func (h *UKHandler) RequestDataDeletion(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		respondError(w, http.StatusUnauthorized, "User not authenticated")
		return
	}

	// Check if user is already anonymized
	isAnonymized, err := h.gdprService.IsUserAnonymized(userID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to check user status")
		return
	}
	if isAnonymized {
		respondError(w, http.StatusBadRequest, "User data has already been deleted")
		return
	}

	request, err := h.gdprService.RequestDeletion(userID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to process deletion request")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"message":       "Your data has been anonymized. Order history is retained for 7 years per HMRC requirements.",
		"request":       request,
		"retention_end": request.RetentionEndDate,
	})
}

// ExportUserData handles GET /api/v1/me/data-export
// @Summary Export user data (GDPR portability)
// @Description Exports all user data for GDPR data portability
// @Tags User
// @Success 200 {object} map[string]interface{}
// @Router /api/v1/me/data-export [get]
func (h *UKHandler) ExportUserData(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		respondError(w, http.StatusUnauthorized, "User not authenticated")
		return
	}

	data, err := h.gdprService.ExportUserData(userID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to export user data")
		return
	}

	respondJSON(w, http.StatusOK, data)
}

// GetXeroAuthURL handles GET /api/v1/integrations/xero/auth-url
// @Summary Get Xero OAuth URL
// @Description Returns the URL to initiate Xero OAuth connection
// @Tags Integrations
// @Success 200 {object} map[string]string
// @Router /api/v1/integrations/xero/auth-url [get]
func (h *UKHandler) GetXeroAuthURL(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		respondError(w, http.StatusUnauthorized, "User not authenticated")
		return
	}

	state, err := core.SignOAuthState(h.oauthStateKey, userID, 10*time.Minute, time.Now())
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to start Xero connection")
		return
	}
	authURL := h.integrationService.GetXeroAuthURL(userID, state)

	respondJSON(w, http.StatusOK, map[string]string{
		"auth_url": authURL,
		"state":    state,
	})
}

// XeroCallback handles GET /api/v1/integrations/xero/callback
// @Summary Handle Xero OAuth callback
// @Description Exchanges authorization code for access tokens
// @Tags Integrations
// @Param code query string true "Authorization code"
// @Param state query string true "State token"
// @Success 200 {object} map[string]interface{}
// @Router /api/v1/integrations/xero/callback [get]
func (h *UKHandler) XeroCallback(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		respondError(w, http.StatusUnauthorized, "User not authenticated")
		return
	}

	code := r.URL.Query().Get("code")
	if code == "" {
		respondError(w, http.StatusBadRequest, "Authorization code required")
		return
	}
	// The state must come from a flow this user started in the last 10
	// minutes; otherwise an attacker could get the victim's account linked
	// to the attacker's Xero organisation.
	if err := core.VerifyOAuthState(h.oauthStateKey, r.URL.Query().Get("state"), userID, time.Now()); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid or expired state, please start the Xero connection again")
		return
	}

	token, err := h.integrationService.ExchangeXeroCode(userID, code)
	if err != nil {
		logger.FromContext(r.Context()).Error("xero code exchange failed", "error", err)
		respondError(w, http.StatusBadGateway, "Failed to connect to Xero")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"message":   "Successfully connected to Xero",
		"connected": true,
		"expires":   token.TokenExpiry,
	})
}

// DisconnectXero handles DELETE /api/v1/integrations/xero
// @Summary Disconnect Xero integration
// @Description Removes Xero OAuth tokens
// @Tags Integrations
// @Success 200 {object} map[string]interface{}
// @Router /api/v1/integrations/xero [delete]
func (h *UKHandler) DisconnectXero(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		respondError(w, http.StatusUnauthorized, "User not authenticated")
		return
	}

	err := h.integrationService.DeleteToken(userID, "XERO")
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to disconnect Xero")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"message":   "Xero disconnected successfully",
		"connected": false,
	})
}

// GetIntegrationStatus handles GET /api/v1/integrations/status
// @Summary Get integration status
// @Description Returns connection status for all integrations
// @Tags Integrations
// @Success 200 {object} map[string]interface{}
// @Router /api/v1/integrations/status [get]
func (h *UKHandler) GetIntegrationStatus(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		respondError(w, http.StatusUnauthorized, "User not authenticated")
		return
	}

	xeroConnected, _ := h.integrationService.IsConnected(userID, "XERO")
	quickbooksConnected, _ := h.integrationService.IsConnected(userID, "QUICKBOOKS")

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"xero": map[string]interface{}{
			"connected": xeroConnected,
			"provider":  "Xero",
		},
		"quickbooks": map[string]interface{}{
			"connected": quickbooksConnected,
			"provider":  "QuickBooks",
		},
	})
}

// ValidatePostcode handles POST /api/v1/validate/postcode
// @Summary Validate UK postcode
// @Description Validates and normalizes a UK postcode
// @Tags Validation
// @Param body body object{postcode=string} true "Postcode to validate"
// @Success 200 {object} map[string]interface{}
// @Router /api/v1/validate/postcode [post]
func (h *UKHandler) ValidatePostcode(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Postcode string `json:"postcode"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	isValid := core.ValidateUKPostcode(req.Postcode)
	normalized := core.NormalizeUKPostcode(req.Postcode)
	isLondon := core.IsLondonPostcode(req.Postcode)

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"valid":      isValid,
		"normalized": normalized,
		"is_london":  isLondon,
	})
}
