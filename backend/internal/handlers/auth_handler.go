package handlers

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/buyinggroup/platform/internal/core"
	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/buyinggroup/platform/internal/validator"
)

type AuthHandler struct {
	authService  *core.AuthService
	isProduction bool
	echoOTP      bool // dev only: return the OTP in the response body
}

func NewAuthHandler(authService *core.AuthService, isProduction, echoOTP bool) *AuthHandler {
	return &AuthHandler{authService: authService, isProduction: isProduction, echoOTP: echoOTP}
}

// Helper to set auth cookies
func (h *AuthHandler) setAuthCookies(w http.ResponseWriter, tokens *core.TokenPair) {
	// Secure flag determined by environment configuration
	secure := h.isProduction

	http.SetCookie(w, &http.Cookie{
		Name:     "access_token",
		Value:    tokens.AccessToken,
		Path:     "/",
		HttpOnly: true,
		Secure:   secure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   15 * 60, // 15 mins
	})

	http.SetCookie(w, &http.Cookie{
		Name:     "refresh_token",
		Value:    tokens.RefreshToken,
		Path:     "/", // Use root path to work with nginx proxy
		HttpOnly: true,
		Secure:   secure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   7 * 24 * 60 * 60, // 7 days
	})
}

func (h *AuthHandler) clearAuthCookies(w http.ResponseWriter) {
	secure := h.isProduction

	http.SetCookie(w, &http.Cookie{
		Name:     "access_token",
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		Secure:   secure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	})

	http.SetCookie(w, &http.Cookie{
		Name:     "refresh_token",
		Value:    "",
		Path:     "/", // Match the path used when setting
		HttpOnly: true,
		Secure:   secure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	})
}

// RegisterWithEmail handles email/password registration
func (h *AuthHandler) RegisterWithEmail(w http.ResponseWriter, r *http.Request) {
	var req core.RegisterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	// Validate input
	v := validator.New().
		Email(req.Email, "email").
		Password(req.Password, "password").
		MaxLength(req.BusinessName, "business_name", 200)

	if req.Phone != "" {
		v.Phone(req.Phone, "phone")
	}

	if !v.Valid() {
		RespondValidationError(w, v.Errors())
		return
	}

	tokens, user, err := h.authService.RegisterWithEmail(r.Context(), req)
	if err != nil {
		if errors.Is(err, core.ErrUserExists) {
			RespondAppError(w, apperrors.ErrUserAlreadyExists)
			return
		}
		if errors.Is(err, core.ErrPasswordTooWeak) || errors.Is(err, core.ErrInvalidEmail) ||
			errors.Is(err, core.ErrEmailRequired) || errors.Is(err, core.ErrPasswordRequired) {
			RespondAppError(w, apperrors.ErrBadRequest.WithDetails(err.Error()))
			return
		}
		logger.FromContext(r.Context()).Error("registration failed", "error", err)
		RespondAppError(w, apperrors.ErrInternal)
		return
	}

	h.setAuthCookies(w, tokens)

	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"user":    user,
		"message": "Registration successful",
	})
}

// LoginWithEmail handles email/password login
func (h *AuthHandler) LoginWithEmail(w http.ResponseWriter, r *http.Request) {
	var req core.LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	// Validate input
	v := validator.New().
		Required(req.Email, "email").
		Required(req.Password, "password")

	if !v.Valid() {
		RespondValidationError(w, v.Errors())
		return
	}

	tokens, user, err := h.authService.LoginWithEmail(r.Context(), req)
	if err != nil {
		switch {
		case errors.Is(err, core.ErrUserNotFound), errors.Is(err, core.ErrInvalidPassword):
			RespondAppError(w, apperrors.ErrInvalidCredentials)
		case errors.Is(err, core.ErrAccountSuspended):
			RespondAppError(w, apperrors.ErrAccountSuspended)
		default:
			logger.FromContext(r.Context()).Error("login failed", "error", err)
			RespondAppError(w, apperrors.ErrInternal)
		}
		return
	}

	h.setAuthCookies(w, tokens)

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"user":    user,
		"message": "Login successful",
	})
}

// RefreshToken handles token refresh
func (h *AuthHandler) RefreshToken(w http.ResponseWriter, r *http.Request) {
	// Try to get refresh token from cookie first
	var refreshToken string
	cookie, err := r.Cookie("refresh_token")
	if err == nil {
		refreshToken = cookie.Value
	} else {
		// Fallback to body (for non-browser clients if needed, or backward compat)
		var req struct {
			RefreshToken string `json:"refresh_token"`
		}
		if jsonErr := json.NewDecoder(r.Body).Decode(&req); jsonErr == nil {
			refreshToken = req.RefreshToken
		}
	}

	if refreshToken == "" {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Refresh token is required"))
		return
	}

	tokens, err := h.authService.RefreshToken(r.Context(), refreshToken)
	if err != nil {
		if errors.Is(err, core.ErrInvalidToken) || errors.Is(err, core.ErrUserNotFound) {
			h.clearAuthCookies(w)
			RespondAppError(w, apperrors.ErrTokenInvalid)
			return
		}
		if errors.Is(err, core.ErrAccountSuspended) {
			h.clearAuthCookies(w)
			RespondAppError(w, apperrors.ErrAccountSuspended)
			return
		}
		logger.FromContext(r.Context()).Error("token refresh failed", "error", err)
		RespondAppError(w, apperrors.ErrInternal)
		return
	}

	h.setAuthCookies(w, tokens)

	respondJSON(w, http.StatusOK, map[string]string{"message": "Token refreshed"})
}

// Logout revokes the refresh token (best-effort) and clears auth cookies.
// Revocation is best-effort by design: logout must always succeed, even if
// the token is unknown or the DB is unreachable (cookies are cleared anyway).
func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie("refresh_token"); err == nil {
		h.authService.RevokeRefreshToken(r.Context(), cookie.Value)
	}

	// Clear the auth cookies
	h.clearAuthCookies(w)

	// Return success response
	respondJSON(w, http.StatusOK, map[string]interface{}{
		"message": "Logged out successfully",
	})
}

// ChangePassword handles password change
func (h *AuthHandler) ChangePassword(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var req struct {
		CurrentPassword string `json:"current_password"`
		NewPassword     string `json:"new_password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	// Validate input
	v := validator.New().
		Required(req.CurrentPassword, "current_password").
		Password(req.NewPassword, "new_password")

	if !v.Valid() {
		RespondValidationError(w, v.Errors())
		return
	}

	err := h.authService.ChangePassword(r.Context(), userID, req.CurrentPassword, req.NewPassword)
	if err != nil {
		if errors.Is(err, core.ErrInvalidPassword) {
			RespondAppError(w, apperrors.ErrInvalidCredentials.WithDetails("Current password is incorrect"))
			return
		}
		if errors.Is(err, core.ErrPasswordTooWeak) || errors.Is(err, core.ErrInvalidEmail) ||
			errors.Is(err, core.ErrEmailRequired) || errors.Is(err, core.ErrPasswordRequired) {
			RespondAppError(w, apperrors.ErrBadRequest.WithDetails(err.Error()))
			return
		}
		logger.FromContext(r.Context()).Error("registration failed", "error", err)
		RespondAppError(w, apperrors.ErrInternal)
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{
		"message": "Password changed successfully",
	})
}

// RequestOTP handles OTP request (legacy/mobile flow)
func (h *AuthHandler) RequestOTP(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Phone string `json:"phone"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	v := validator.New().Required(req.Phone, "phone").Phone(req.Phone, "phone")
	if !v.Valid() {
		RespondValidationError(w, v.Errors())
		return
	}

	otp, err := h.authService.RequestOTP(req.Phone)
	if errors.Is(err, core.ErrOTPRateLimited) {
		respondError(w, http.StatusTooManyRequests, err.Error())
		return
	}
	if err != nil {
		RespondAppError(w, apperrors.ErrInternal.WithDetails("Failed to send OTP"))
		return
	}

	resp := map[string]interface{}{
		"message": "OTP sent successfully",
	}
	// No SMS provider is wired in; outside local development the code is
	// never returned to the caller.
	if h.echoOTP {
		resp["otp"] = otp
	}

	respondJSON(w, http.StatusOK, resp)
}

// VerifyOTP handles OTP verification (legacy/mobile flow)
func (h *AuthHandler) VerifyOTP(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Phone string `json:"phone"`
		Code  string `json:"code"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	v := validator.New().
		Required(req.Phone, "phone").
		Phone(req.Phone, "phone").
		Required(req.Code, "code").
		MinLength(req.Code, "code", 6)

	if !v.Valid() {
		RespondValidationError(w, v.Errors())
		return
	}

	token, user, err := h.authService.VerifyOTP(req.Phone, req.Code)
	if err != nil {
		RespondAppError(w, apperrors.ErrInvalidCredentials)
		return
	}

	// Same as email login: tokens travel only in HttpOnly cookies.
	h.setAuthCookies(w, token)

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"user":    user,
		"message": "Authentication successful",
	})
}

// AdminListDrivers returns all driver users (admin only)
func (h *AuthHandler) AdminListDrivers(w http.ResponseWriter, r *http.Request) {
	drivers, err := h.authService.AdminListDrivers(r.Context())
	if err != nil {
		RespondAppError(w, apperrors.ErrInternal.WithDetails(err.Error()))
		return
	}
	if drivers == nil {
		drivers = []core.User{}
	}

	respondJSON(w, http.StatusOK, drivers)
}

// Register completes user registration (after OTP flow)
func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var req struct {
		BusinessName string `json:"business_name"`
		Address      string `json:"address"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	v := validator.New().Required(req.BusinessName, "business_name")
	if !v.Valid() {
		RespondValidationError(w, v.Errors())
		return
	}

	user, err := h.authService.Register(userID, req.BusinessName, req.Address)
	if err != nil {
		RespondAppError(w, apperrors.ErrInternal)
		return
	}

	respondJSON(w, http.StatusOK, user)
}

// GetProfile returns user profile
func (h *AuthHandler) GetProfile(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	user, err := h.authService.GetProfile(userID)
	if err != nil {
		RespondAppError(w, apperrors.ErrNotFound.WithDetails("User not found"))
		return
	}

	respondJSON(w, http.StatusOK, user)
}

// UpdateProfile updates user profile
func (h *AuthHandler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	if userID == 0 {
		RespondAppError(w, apperrors.ErrUnauthorized)
		return
	}

	var req struct {
		BusinessName string `json:"business_name"`
		Name         string `json:"name"` // Corresponds to owner_name
		Phone        string `json:"phone"`
		Address      string `json:"address"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondAppError(w, apperrors.ErrBadRequest.WithDetails("Invalid request body"))
		return
	}

	user, err := h.authService.UpdateProfile(userID, req.BusinessName, req.Name, req.Phone, req.Address)
	if err != nil {
		RespondAppError(w, apperrors.ErrInternal.WithDetails(err.Error()))
		return
	}

	respondJSON(w, http.StatusOK, user)
}
