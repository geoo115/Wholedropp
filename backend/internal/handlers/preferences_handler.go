package handlers

import (
	"database/sql"
	"encoding/json"
	"net/http"
)

// PreferencesHandler handles user checkout preferences
type PreferencesHandler struct {
	db *sql.DB
}

// NewPreferencesHandler creates a new preferences handler
func NewPreferencesHandler(db *sql.DB) *PreferencesHandler {
	return &PreferencesHandler{db: db}
}

// UserPreferences represents user checkout preferences
type UserPreferences struct {
	UserID                   int    `json:"user_id"`
	DefaultDeliveryAddressID *int   `json:"default_delivery_address_id,omitempty"`
	DefaultDeliveryMethod    string `json:"default_delivery_method"`
	DefaultPaymentMethod     string `json:"default_payment_method"`
	SavePreferences          bool   `json:"save_preferences"`
}

// GetPreferences handles GET /api/user/preferences
func (h *PreferencesHandler) GetPreferences(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	var prefs UserPreferences
	err := h.db.QueryRow(`
		SELECT user_id, default_delivery_address_id, default_delivery_method, 
		       default_payment_method, save_preferences
		FROM user_preferences
		WHERE user_id = $1
	`, userID).Scan(
		&prefs.UserID,
		&prefs.DefaultDeliveryAddressID,
		&prefs.DefaultDeliveryMethod,
		&prefs.DefaultPaymentMethod,
		&prefs.SavePreferences,
	)

	if err == sql.ErrNoRows {
		// Return default preferences if none exist
		prefs = UserPreferences{
			UserID:                userID,
			DefaultDeliveryMethod: "delivery",
			DefaultPaymentMethod:  "card",
			SavePreferences:       false,
		}
	} else if err != nil {
		http.Error(w, "Failed to fetch preferences", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(prefs)
}

// UpdatePreferences handles PUT /api/user/preferences
func (h *PreferencesHandler) UpdatePreferences(w http.ResponseWriter, r *http.Request) {
	// Get user ID from context
	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	var prefs UserPreferences
	if err := json.NewDecoder(r.Body).Decode(&prefs); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	// Validate delivery method
	if prefs.DefaultDeliveryMethod != "delivery" && prefs.DefaultDeliveryMethod != "collection" {
		http.Error(w, "Invalid delivery method. Must be 'delivery' or 'collection'", http.StatusBadRequest)
		return
	}

	// Validate payment method
	validPaymentMethods := map[string]bool{
		"card":    true,
		"credit":  true,
		"invoice": true,
	}
	if !validPaymentMethods[prefs.DefaultPaymentMethod] {
		http.Error(w, "Invalid payment method. Must be 'card', 'credit', or 'invoice'", http.StatusBadRequest)
		return
	}

	// Validate address ID if provided
	if prefs.DefaultDeliveryAddressID != nil {
		var exists bool
		err := h.db.QueryRow(`
			SELECT EXISTS(SELECT 1 FROM user_addresses WHERE id = $1 AND user_id = $2)
		`, *prefs.DefaultDeliveryAddressID, userID).Scan(&exists)

		if err != nil || !exists {
			http.Error(w, "Invalid delivery address ID", http.StatusBadRequest)
			return
		}
	}

	// Upsert preferences
	_, err := h.db.Exec(`
		INSERT INTO user_preferences (
			user_id, default_delivery_address_id, default_delivery_method,
			default_payment_method, save_preferences, updated_at
		) VALUES ($1, $2, $3, $4, $5, NOW())
		ON CONFLICT (user_id)
		DO UPDATE SET
			default_delivery_address_id = $2,
			default_delivery_method = $3,
			default_payment_method = $4,
			save_preferences = $5,
			updated_at = NOW()
	`, userID, prefs.DefaultDeliveryAddressID, prefs.DefaultDeliveryMethod,
		prefs.DefaultPaymentMethod, prefs.SavePreferences)

	if err != nil {
		http.Error(w, "Failed to update preferences", http.StatusInternalServerError)
		return
	}

	// Return updated preferences
	prefs.UserID = userID
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success":     true,
		"message":     "Preferences updated successfully",
		"preferences": prefs,
	})
}
