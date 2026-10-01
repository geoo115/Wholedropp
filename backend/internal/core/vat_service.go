package core

import (
	"database/sql"
)

// UK VAT rates
const (
	VATRateStandard = 20.0 // Standard rate (most goods)
	VATRateReduced  = 5.0  // Reduced rate (home energy, sanitary products)
	VATRateZero     = 0.0  // Zero rate (most food, children's clothes, books)
)

// VATService handles UK VAT calculations
type VATService struct {
	db *sql.DB
}

// NewVATService creates a new VATService instance
func NewVATService(db *sql.DB) *VATService {
	return &VATService{db: db}
}

// CommonZeroRatedCategories returns categories typically zero-rated for UK VAT
// Used for setting default VAT rates on products
var CommonZeroRatedCategories = []string{
	"Fresh Food",
	"Frozen Food",
	"Beverages", // Non-alcoholic
	"Baby Products",
	"Children's Clothing",
	"Books",
	"Newspapers",
}

// CommonStandardRatedCategories returns categories typically standard-rated
var CommonStandardRatedCategories = []string{
	"Cleaning Products",
	"Electronics",
	"Alcohol",
	"Tobacco",
	"Confectionery", // Sweets, chocolates
	"Ice Cream",
	"Soft Drinks", // Fizzy drinks
}
