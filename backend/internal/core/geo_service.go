package core

import (
	"regexp"
)

// GeoService handles location-based calculations for UK delivery radius
type GeoService struct{}

// NewGeoService creates a new GeoService instance
func NewGeoService() *GeoService {
	return &GeoService{}
}

// UK Postcode Validation
// UK postcodes follow patterns like: SW1A 1AA, M1 1AE, B33 8TH, CR2 6XH, DN55 1PT
var ukPostcodeRegex = regexp.MustCompile(`^([A-Za-z]{1,2}[0-9][0-9A-Za-z]?\s?[0-9][A-Za-z]{2})$`)

// ValidateUKPostcode validates a UK postcode format
func ValidateUKPostcode(postcode string) bool {
	return ukPostcodeRegex.MatchString(postcode)
}

// NormalizeUKPostcode formats a UK postcode with standard spacing
func NormalizeUKPostcode(postcode string) string {
	// Remove all spaces
	cleaned := regexp.MustCompile(`\s+`).ReplaceAllString(postcode, "")

	if len(cleaned) < 5 || len(cleaned) > 7 {
		return postcode // Return as-is if invalid length
	}

	// Insert space before last 3 characters
	outward := cleaned[:len(cleaned)-3]
	inward := cleaned[len(cleaned)-3:]

	return outward + " " + inward
}

// LondonPostcodeAreas for delivery estimation
var LondonPostcodeAreas = []string{
	"E", "EC", "N", "NW", "SE", "SW", "W", "WC",
}

// IsLondonPostcode checks if postcode is in Greater London
func IsLondonPostcode(postcode string) bool {
	normalized := NormalizeUKPostcode(postcode)
	for _, area := range LondonPostcodeAreas {
		if len(normalized) > 0 && len(area) <= len(normalized) {
			prefix := normalized[:len(area)]
			if prefix == area {
				return true
			}
		}
	}
	return false
}
