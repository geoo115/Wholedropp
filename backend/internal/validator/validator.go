package validator

import (
	"fmt"
	"regexp"
	"strings"
	"unicode"
)

// ValidationError represents a single field validation error
type ValidationError struct {
	Field   string `json:"field"`
	Message string `json:"message"`
	Code    string `json:"code"`
}

// ValidationErrors is a collection of validation errors
type ValidationErrors []ValidationError

// Error implements the error interface
func (ve ValidationErrors) Error() string {
	if len(ve) == 0 {
		return "validation failed"
	}
	var msgs []string
	for _, e := range ve {
		msgs = append(msgs, fmt.Sprintf("%s: %s", e.Field, e.Message))
	}
	return strings.Join(msgs, "; ")
}

// HasErrors returns true if there are validation errors
func (ve ValidationErrors) HasErrors() bool {
	return len(ve) > 0
}

// Add adds a validation error
func (ve *ValidationErrors) Add(field, message, code string) {
	*ve = append(*ve, ValidationError{
		Field:   field,
		Message: message,
		Code:    code,
	})
}

// ToMap converts errors to a map for JSON response
func (ve ValidationErrors) ToMap() map[string][]string {
	result := make(map[string][]string)
	for _, e := range ve {
		result[e.Field] = append(result[e.Field], e.Message)
	}
	return result
}

// Validator provides fluent validation API
type Validator struct {
	errors ValidationErrors
}

// New creates a new validator
func New() *Validator {
	return &Validator{
		errors: make(ValidationErrors, 0),
	}
}

// Errors returns all validation errors
func (v *Validator) Errors() ValidationErrors {
	return v.errors
}

// Valid returns true if no validation errors
func (v *Validator) Valid() bool {
	return len(v.errors) == 0
}

// Check adds an error if the condition is false
func (v *Validator) Check(condition bool, field, message, code string) *Validator {
	if !condition {
		v.errors.Add(field, message, code)
	}
	return v
}

// Required validates that a string is not empty
func (v *Validator) Required(value, field string) *Validator {
	if strings.TrimSpace(value) == "" {
		v.errors.Add(field, fmt.Sprintf("%s is required", field), "required")
	}
	return v
}

// RequiredInt validates that an int is not zero
func (v *Validator) RequiredInt(value int, field string) *Validator {
	if value == 0 {
		v.errors.Add(field, fmt.Sprintf("%s is required", field), "required")
	}
	return v
}

// RequiredFloat validates that a float is not zero
func (v *Validator) RequiredFloat(value float64, field string) *Validator {
	if value == 0 {
		v.errors.Add(field, fmt.Sprintf("%s is required", field), "required")
	}
	return v
}

// MinLength validates minimum string length
func (v *Validator) MinLength(value, field string, min int) *Validator {
	if len(strings.TrimSpace(value)) < min {
		v.errors.Add(field, fmt.Sprintf("%s must be at least %d characters", field, min), "min_length")
	}
	return v
}

// MaxLength validates maximum string length
func (v *Validator) MaxLength(value, field string, max int) *Validator {
	if len(value) > max {
		v.errors.Add(field, fmt.Sprintf("%s must be at most %d characters", field, max), "max_length")
	}
	return v
}

// Length validates exact string length
func (v *Validator) Length(value, field string, length int) *Validator {
	if len(value) != length {
		v.errors.Add(field, fmt.Sprintf("%s must be exactly %d characters", field, length), "length")
	}
	return v
}

// Min validates minimum numeric value
func (v *Validator) Min(value int, field string, min int) *Validator {
	if value < min {
		v.errors.Add(field, fmt.Sprintf("%s must be at least %d", field, min), "min")
	}
	return v
}

// Max validates maximum numeric value
func (v *Validator) Max(value int, field string, max int) *Validator {
	if value > max {
		v.errors.Add(field, fmt.Sprintf("%s must be at most %d", field, max), "max")
	}
	return v
}

// MinFloat validates minimum float value
func (v *Validator) MinFloat(value float64, field string, min float64) *Validator {
	if value < min {
		v.errors.Add(field, fmt.Sprintf("%s must be at least %.2f", field, min), "min")
	}
	return v
}

// MaxFloat validates maximum float value
func (v *Validator) MaxFloat(value float64, field string, max float64) *Validator {
	if value > max {
		v.errors.Add(field, fmt.Sprintf("%s must be at most %.2f", field, max), "max")
	}
	return v
}

// Range validates a value is within a range
func (v *Validator) Range(value int, field string, min, max int) *Validator {
	if value < min || value > max {
		v.errors.Add(field, fmt.Sprintf("%s must be between %d and %d", field, min, max), "range")
	}
	return v
}

// Email validates email format
var emailRegex = regexp.MustCompile(`^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$`)

func (v *Validator) Email(value, field string) *Validator {
	value = strings.TrimSpace(value)
	if value == "" {
		return v // Skip if empty (use Required for required check)
	}
	if !emailRegex.MatchString(value) {
		v.errors.Add(field, "must be a valid email address", "email")
	}
	return v
}

// Phone validates phone format (generic)
var phoneRegex = regexp.MustCompile(`^\+?[0-9]{10,15}$`)

func (v *Validator) Phone(value, field string) *Validator {
	value = strings.ReplaceAll(value, " ", "")
	value = strings.ReplaceAll(value, "-", "")
	if value == "" {
		return v
	}
	if !phoneRegex.MatchString(value) {
		v.errors.Add(field, "must be a valid UK phone number", "phone")
	}
	return v
}

// URL validates URL format
var urlRegex = regexp.MustCompile(`^https?://[^\s/$.?#].[^\s]*$`)

func (v *Validator) URL(value, field string) *Validator {
	if value == "" {
		return v
	}
	if !urlRegex.MatchString(value) {
		v.errors.Add(field, "must be a valid URL", "url")
	}
	return v
}

// Password validates password strength
func (v *Validator) Password(value, field string) *Validator {
	if len(value) < 8 {
		v.errors.Add(field, "password must be at least 8 characters", "password_length")
		return v
	}

	var hasUpper, hasLower, hasDigit bool
	for _, char := range value {
		switch {
		case unicode.IsUpper(char):
			hasUpper = true
		case unicode.IsLower(char):
			hasLower = true
		case unicode.IsDigit(char):
			hasDigit = true
		}
	}

	if !hasUpper {
		v.errors.Add(field, "password must contain at least one uppercase letter", "password_uppercase")
	}
	if !hasLower {
		v.errors.Add(field, "password must contain at least one lowercase letter", "password_lowercase")
	}
	if !hasDigit {
		v.errors.Add(field, "password must contain at least one digit", "password_digit")
	}

	return v
}

// OneOf validates value is one of allowed options
func (v *Validator) OneOf(value, field string, allowed []string) *Validator {
	for _, a := range allowed {
		if value == a {
			return v
		}
	}
	v.errors.Add(field, fmt.Sprintf("%s must be one of: %s", field, strings.Join(allowed, ", ")), "one_of")
	return v
}

// UUID validates UUID format
var uuidRegex = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$`)

func (v *Validator) UUID(value, field string) *Validator {
	if value == "" {
		return v
	}
	if !uuidRegex.MatchString(value) {
		v.errors.Add(field, "must be a valid UUID", "uuid")
	}
	return v
}

// Slug validates URL-safe slug format
var slugRegex = regexp.MustCompile(`^[a-z0-9]+(?:-[a-z0-9]+)*$`)

func (v *Validator) Slug(value, field string) *Validator {
	if value == "" {
		return v
	}
	if !slugRegex.MatchString(value) {
		v.errors.Add(field, "must be a valid slug (lowercase letters, numbers, and hyphens)", "slug")
	}
	return v
}

// Postcode validates UK postcode format
var postcodeRegex = regexp.MustCompile(`^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$`)

func (v *Validator) Postcode(value, field string) *Validator {
	if value == "" {
		return v
	}
	value = strings.ToUpper(strings.TrimSpace(value))
	if !postcodeRegex.MatchString(value) {
		v.errors.Add(field, "must be a valid UK postcode", "postcode")
	}
	return v
}

// SKU validates SKU format (alphanumeric with hyphens)
var skuRegex = regexp.MustCompile(`^[A-Z0-9][A-Z0-9\-]{2,19}$`)

func (v *Validator) SKU(value, field string) *Validator {
	if value == "" {
		return v
	}
	value = strings.ToUpper(value)
	if !skuRegex.MatchString(value) {
		v.errors.Add(field, "must be a valid SKU (3-20 alphanumeric characters with hyphens)", "sku")
	}
	return v
}

// Currency validates GBP amount (positive, max 2 decimal places)
func (v *Validator) Currency(value float64, field string) *Validator {
	if value < 0 {
		v.errors.Add(field, "amount cannot be negative", "currency_negative")
	}
	// Check for more than 2 decimal places
	formatted := fmt.Sprintf("%.2f", value)
	var reparsed float64
	fmt.Sscanf(formatted, "%f", &reparsed)
	if value != reparsed && (value-reparsed) > 0.001 {
		v.errors.Add(field, "amount can have at most 2 decimal places", "currency_decimals")
	}
	return v
}

// NotEmpty validates that a slice is not empty
func (v *Validator) NotEmpty(length int, field string) *Validator {
	if length == 0 {
		v.errors.Add(field, fmt.Sprintf("%s cannot be empty", field), "not_empty")
	}
	return v
}
