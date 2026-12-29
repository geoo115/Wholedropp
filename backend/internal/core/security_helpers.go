package core

import (
	"fmt"
	"regexp"
	"strings"
	"unicode"
)

var (
	emailRegex = regexp.MustCompile(`^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$`)
)

// ============================================================================
// SECURITY HELPER FUNCTIONS
// ============================================================================

// sanitizeInput removes potentially dangerous characters from user input
func sanitizeInput(input string) string {
	input = strings.TrimSpace(input)
	var cleaned strings.Builder
	for _, r := range input {
		if unicode.IsControl(r) && r != '\n' && r != '\t' {
			continue
		}
		if r == '<' || r == '>' {
			continue
		}
		cleaned.WriteRune(r)
	}
	return cleaned.String()
}

// isValidEmail validates email format
func isValidEmail(email string) bool {
	if len(email) < 3 || len(email) > 254 {
		return false
	}
	return emailRegex.MatchString(email)
}

// normalizePhone drops the spaces and dashes that the validator allows, so that
// one number is one text however it was typed.
func normalizePhone(phone string) string {
	return strings.NewReplacer(" ", "", "-", "").Replace(phone)
}

// validatePasswordStrength enforces strong password policy
func validatePasswordStrength(password string) error {
	if len(password) < 8 {
		return ErrPasswordTooWeak
	}

	var hasUpper, hasLower, hasDigit, hasSpecial bool
	for _, char := range password {
		switch {
		case unicode.IsUpper(char):
			hasUpper = true
		case unicode.IsLower(char):
			hasLower = true
		case unicode.IsDigit(char):
			hasDigit = true
		case unicode.IsPunct(char) || unicode.IsSymbol(char):
			hasSpecial = true
		}
	}

	if !hasUpper || !hasLower || !hasDigit || !hasSpecial {
		return fmt.Errorf("%w: password must include uppercase, lowercase, digit, and special character", ErrPasswordTooWeak)
	}

	// Check for common weak passwords
	weakPasswords := []string{"password123", "admin12345", "welcome123", "qwerty1234"}
	lowerPass := strings.ToLower(password)
	for _, weak := range weakPasswords {
		if strings.Contains(lowerPass, weak) {
			return fmt.Errorf("%w: password is too common", ErrPasswordTooWeak)
		}
	}
	return nil
}

// SanitizeRole maps the role a visitor picks at public registration to an
// internal role. Only buyers and sellers can sign themselves up: drivers
// see customer names, phones and addresses, so they are created by an
// admin, and admin can never be self-assigned. Unknown values fall back
// to a buyer account.
func SanitizeRole(input string) string {
	switch strings.ToLower(strings.TrimSpace(input)) {
	case "seller", "vendor":
		return "vendor"
	default:
		return "shop_owner"
	}
}
