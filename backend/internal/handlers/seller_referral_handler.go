package handlers

import (
	"database/sql"
	"fmt"
	"net/http"
	"strings"

	apperrors "github.com/buyinggroup/platform/internal/errors"
)

type SellerReferralHandler struct {
	db        *sql.DB
	publicURL string // storefront base URL for invite links
}

func NewSellerReferralHandler(db *sql.DB, publicURL string) *SellerReferralHandler {
	return &SellerReferralHandler{db: db, publicURL: strings.TrimRight(publicURL, "/")}
}

// GetReferralLink returns the unique invite link for the seller
func (h *SellerReferralHandler) GetReferralLink(w http.ResponseWriter, r *http.Request) {
	// 1. Get current user (vendor owner)
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	// 2. Resolve Vendor ID: prefer vendor id from context (set by VendorMiddleware) and fall back to user lookup
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		// fallback to owner lookup
		var tmp int
		err := h.db.QueryRow("SELECT id FROM vendors WHERE user_id = $1", userID).Scan(&tmp)
		if err == sql.ErrNoRows {
			RespondAppError(w, apperrors.ErrNotFound.WithDetails("Vendor profile not found"))
			return
		} else if err != nil {
			RespondAppError(w, apperrors.Internalf("DB Error: %v", err))
			return
		}
		vendorID = tmp
	}

	// 3. Invite link on the public storefront
	link := fmt.Sprintf("%s/auth/register?ref_vendor=%d", h.publicURL, vendorID)

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"link":      link,
		"vendor_id": vendorID, // Return ID too so frontend can build custom links
	})
}

// GetReferralStats returns stats on invited buyers
func (h *SellerReferralHandler) GetReferralStats(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)

	// Resolve Vendor ID: prefer vendor id from context (set by VendorMiddleware) and fall back to user lookup
	vendorID := GetVendorID(r)
	if vendorID == 0 {
		var tmp int
		err := h.db.QueryRow("SELECT id FROM vendors WHERE user_id = $1", userID).Scan(&tmp)
		if err == sql.ErrNoRows {
			RespondAppError(w, apperrors.ErrNotFound.WithDetails("Vendor profile not found"))
			return
		} else if err != nil {
			RespondAppError(w, apperrors.Internalf("Failed to get vendor: %v", err))
			return
		}
		vendorID = tmp
	}

	// Get Stats: Count of referred users & estimated fee savings (optional)
	// For "Fee Savings", we'd sum the 'subtotal * commission_rate' of all orders from these users...
	// But simply counting them is a good MVP start.
	var count int
	err := h.db.QueryRow(`
		SELECT COUNT(*) FROM users WHERE referred_by_vendor_id = $1
	`, vendorID).Scan(&count)
	if err != nil {
		RespondAppError(w, apperrors.Internalf("DB Error: %v", err))
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"referred_users_count": count,
		"fee_waiver_active":    true,
		"referral_code":        fmt.Sprintf("%d", vendorID),
	})
}
