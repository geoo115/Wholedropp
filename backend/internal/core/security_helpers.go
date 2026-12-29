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

// normalizePhone gives one text for one number however it was typed: without
// spaces and dashes, and a UK number with +44.
func normalizePhone(phone string) string {
	phone = strings.NewReplacer(" ", "", "-", "").Replace(phone)
	if rest, ok := strings.CutPrefix(phone, "00"); ok {
		return "+" + rest
	}
	if rest, ok := strings.CutPrefix(phone, "0"); ok {
		return "+44" + rest
	}
	if strings.HasPrefix(phone, "44") && len(phone) == 12 {
		return "+" + phone
	}
	return phone
}

// phoneSpellings are the texts that a normalised number may be stored as by
// earlier versions, spaces and dashes left out.
func phoneSpellings(phone string) []string {
	digits := strings.TrimPrefix(phone, "+")
	all := []string{phone, digits, "00" + digits}
	if national, ok := strings.CutPrefix(phone, "+44"); ok {
		all = append(all, "0"+national)
	}
	return all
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
