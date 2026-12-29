package handlers

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"io"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

func newVendor(t *testing.T, db *sql.DB) (userID, vendorID int) {
	t.Helper()
	if err := db.QueryRow(`INSERT INTO users (email, password_hash, role, business_name) VALUES ('v@test.local', 'x', 'vendor', 'V') RETURNING id`).Scan(&userID); err != nil {
		t.Fatal(err)
	}
	if err := db.QueryRow(`INSERT INTO vendors (user_id, name, status) VALUES ($1, 'V', 'active') RETURNING id`, userID).Scan(&vendorID); err != nil {
		t.Fatal(err)
	}
	return userID, vendorID
}

func TestAdminImportProducts(t *testing.T) {
	db := pgtest.New(t)
	_, vendorID := newVendor(t, db)
	h := &VendorHandler{db: db, productService: core.NewProductService(db, nil)}
	upload := func(rows string) *httptest.ResponseRecorder {
		var form bytes.Buffer
		mw := multipart.NewWriter(&form)
		_ = mw.WriteField("vendor_id", strconv.Itoa(vendorID))
		part, err := mw.CreateFormFile("file", "p.csv")
		if err != nil {
			t.Fatal(err)
		}
		_, _ = io.WriteString(part, "Name,SKU,Description,Price,Stock,Category,Barcode,VAT\n")
		for _, row := range strings.Split(strings.TrimSuffix(rows, "\n"), "\n") {
			_, _ = io.WriteString(part, row+strings.Repeat(",", 7-strings.Count(row, ","))+"\n")
		}
		_ = mw.Close()
		req := httptest.NewRequest(http.MethodPost, "/admin/products/import", &form)
		req.Header.Set("Content-Type", mw.FormDataContentType())
		rec := httptest.NewRecorder()
		h.AdminImportProducts(rec, req)
		return rec
	}
	for _, c := range []struct {
		what, rows string
		status     int
		products   int
	}{
		{"a price with a currency sign", "Eggs,E1,,2.50,5,Dairy\nMilk,M1,Fresh,£12.50,5,Dairy\n", http.StatusBadRequest, 0},
		{"no price", "Milk,M1,Fresh,,5,Dairy\n", http.StatusBadRequest, 0},
		{"a price that is no number", "Milk,M1,Fresh,NaN,5,Dairy\n", http.StatusBadRequest, 0},
		{"a stock that is no number", "Milk,M1,Fresh,1.50,many,Dairy\n", http.StatusBadRequest, 0},
		{"a price that rounds to nothing", "Milk,M1,Fresh,0.004,5,Dairy\n", http.StatusBadRequest, 0},
		{"a VAT rate that is none", "Milk,M1,Fresh,1.50,5,Dairy,,-20\n", http.StatusBadRequest, 0},
		{"good rows, one without a stock", "Milk,M1,Fresh, 12.50 ,5,Dairy,, 0%\nEggs,E1,,2.50,,Dairy\n", http.StatusCreated, 2},
		{"a SKU that is there", "Milk,M1,Fresh,12.50,5,Dairy\n", http.StatusBadRequest, 2},
	} {
		rec := upload(c.rows)
		if rec.Code != c.status || strings.Contains(rec.Body.String(), "parse CSV") {
			t.Errorf("%s: status %d, want %d: %s", c.what, rec.Code, c.status, rec.Body)
		}
		var n int
		if err := db.QueryRow(`SELECT COUNT(*) FROM products WHERE vendor_id = $1`, vendorID).Scan(&n); err != nil || n != c.products {
			t.Errorf("%s: %d products, want %d (%v)", c.what, n, c.products, err)
		}
	}
}

func TestProductsFromCSV_VATAndMinimum(t *testing.T) {
	rows := [][]string{{"header"}}
	for _, vat := range []string{"0%", " 0", "5", ""} {
		rows = append(rows, []string{"Milk", "M", "", "1.50", "5", "Dairy", "", vat})
	}
	products, err := productsFromCSV(rows, 1)
	if err != nil || len(products) != 4 {
		t.Fatal(products, err)
	}
	for i, want := range []float64{0, 0, 5, 20} {
		if products[i].VATRate != want || products[i].MinOrderQty != 1 {
			t.Errorf("row %d: VAT %v, minimum %d; want %v and 1", i+1, products[i].VATRate, products[i].MinOrderQty, want)
		}
	}
}

func TestIsDuplicate(t *testing.T) {
	db := pgtest.New(t)
	_, vendorID := newVendor(t, db)
	insert := func() error {
		_, err := db.Exec(`INSERT INTO products (vendor_id, sku, name, unit_price) VALUES ($1, 'S1', 'x', 1)`, vendorID)
		return err
	}
	if err := insert(); err != nil || isDuplicate(err) {
		t.Fatal(err)
	}
	if err := insert(); !isDuplicate(err) {
		t.Errorf("a second product with the same SKU: %v is not seen as a duplicate", err)
	}
}

func TestListPayouts_WithoutAReference(t *testing.T) {
	db := pgtest.New(t)
	userID, vendorID := newVendor(t, db)
	if _, err := db.Exec(`INSERT INTO vendor_payouts (vendor_id, amount, status, payment_method, created_at) VALUES ($1, 50, 'pending', 'bank_transfer', '2026-03-04 05:06:07')`, vendorID); err != nil {
		t.Fatal(err)
	}
	req := asUser(httptest.NewRequest(http.MethodGet, "/seller/payouts", nil), userID, false)
	req = req.WithContext(context.WithValue(req.Context(), VendorContextKey, vendorID))
	rec := httptest.NewRecorder()
	(&VendorHandler{db: db}).ListPayouts(rec, req)

	var body struct {
		Data []core.VendorPayout `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil || len(body.Data) != 1 {
		t.Fatalf("status %d: %s", rec.Code, rec.Body)
	}
	if p := body.Data[0]; p.Amount != 50 || p.CreatedAt.Year() != 2026 {
		t.Errorf("payout = %+v", p)
	}
}

func TestUpdateLocation_ZeroIsAPlace(t *testing.T) {
	db := pgtest.New(t)
	driver, _ := newVendor(t, db)
	h := NewDriverHandler(core.NewDriverService(db), nil)
	for body, want := range map[string]int{
		`{"latitude":51.4779,"longitude":0}`: http.StatusOK, // Greenwich
		`{"latitude":51.4779}`:               http.StatusBadRequest,
	} {
		rec := httptest.NewRecorder()
		h.UpdateLocation(rec, asUser(httptest.NewRequest(http.MethodPost, "/driver/location", strings.NewReader(body)), driver, false))
		if rec.Code != want {
			t.Errorf("%s: status %d, want %d: %s", body, rec.Code, want, rec.Body)
		}
	}
}
