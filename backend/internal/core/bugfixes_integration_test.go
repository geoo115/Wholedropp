package core

import (
	"context"
	"errors"
	"strings"
	"testing"

	"github.com/buyinggroup/platform/internal/testutil/pgtest"
)

const testPassword = "Passw0rd!xyz"

// Every login used to leave token_version out of the token, so after one
// password change no new token was accepted any more.
func TestLogin_WorksAfterPasswordChange(t *testing.T) {
	db := pgtest.New(t)
	svc := NewAuthService(db, testJWTSecret)
	ctx := context.Background()
	old, user, err := svc.RegisterWithEmail(ctx, RegisterRequest{Email: "Alice@Example.test", Password: testPassword, BusinessName: "Shop"})
	if err != nil {
		t.Fatal(err)
	}
	if err := svc.ChangePassword(ctx, user.ID, testPassword, "N3w!"+testPassword); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.ValidateToken(old.AccessToken); err == nil {
		t.Error("a token from before the change is still accepted")
	}
	// Typed as at registration, which stored it in lower case.
	tokens, _, err := svc.LoginWithEmail(ctx, LoginRequest{Email: "Alice@Example.test", Password: "N3w!" + testPassword})
	if err != nil {
		t.Fatalf("login: %v", err)
	}
	if _, err := svc.ValidateToken(tokens.AccessToken); err != nil {
		t.Errorf("new access token: %v", err)
	}
	if _, err := svc.RefreshToken(ctx, tokens.RefreshToken); err != nil {
		t.Errorf("new refresh token: %v", err)
	}
}

// An account that an admin created keeps capitals in its address.
func TestLogin_EmailStoredWithCapitals(t *testing.T) {
	db := pgtest.New(t)
	svc := NewAuthService(db, testJWTSecret)
	ctx := context.Background()
	_, user, err := svc.RegisterWithEmail(ctx, RegisterRequest{Email: "bob@example.test", Password: testPassword, BusinessName: "Shop"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`UPDATE users SET email = 'Bob@Example.test', phone = NULL WHERE id = $1`, user.ID); err != nil {
		t.Fatal(err)
	}
	for _, typed := range []string{"Bob@Example.test", "bob@example.test"} {
		if _, _, err := svc.LoginWithEmail(ctx, LoginRequest{Email: typed, Password: testPassword}); err != nil {
			t.Errorf("%s: %v", typed, err)
		}
	}
	if _, _, err := svc.RegisterWithEmail(ctx, RegisterRequest{Email: "bob@example.test", Password: testPassword, BusinessName: "Shop"}); !errors.Is(err, ErrUserExists) {
		t.Errorf("a second account for the same address: %v", err)
	}
}

// A seller that an admin created has no phone, and logs in all the same.
func TestLogin_VendorCreatedByAdmin(t *testing.T) {
	db := pgtest.New(t)
	if _, err := NewAdminService(db).CreateVendor(CreateVendorRequest{Name: "Shop", ContactName: "Sam", ContactEmail: "Sam@Shop.test", Password: testPassword, CommissionRate: 5}); err != nil {
		t.Fatal(err)
	}
	svc := NewAuthService(db, testJWTSecret)
	tokens, _, err := svc.LoginWithEmail(context.Background(), LoginRequest{Email: "sam@shop.test", Password: testPassword})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := svc.ValidateToken(tokens.AccessToken); err != nil {
		t.Error(err)
	}
}

func TestVerifyOTP_OneAccountHoweverThePhoneIsTyped(t *testing.T) {
	db := pgtest.New(t)
	svc := NewAuthService(db, testJWTSecret)
	_, user, err := svc.RegisterWithEmail(context.Background(), RegisterRequest{Email: "p@example.test", Password: testPassword, BusinessName: "Shop"})
	if err != nil {
		t.Fatal(err)
	}
	// Stored before phones were normalised.
	if _, err := db.Exec(`UPDATE users SET phone = '+44 7700-900 777' WHERE id = $1`, user.ID); err != nil {
		t.Fatal(err)
	}
	code, err := svc.RequestOTP("+447700 900777")
	if err != nil {
		t.Fatal(err)
	}
	_, got, err := svc.VerifyOTP("07700 900777", code)
	if err != nil || got.ID != user.ID {
		t.Errorf("account %+v, %v; want %d", got, err, user.ID)
	}
}

// Without a phone nobody logs in by phone: it would open the first account that
// has none.
func TestOTP_NoPhoneIsNoAccount(t *testing.T) {
	svc := NewAuthService(nil, testJWTSecret) // refused before the database
	for _, phone := range []string{"", "-", " - "} {
		if _, err := svc.RequestOTP(phone); !errors.Is(err, ErrInvalidPhone) {
			t.Errorf("RequestOTP(%q): %v", phone, err)
		}
		if _, _, err := svc.VerifyOTP(phone, "123456"); !errors.Is(err, ErrInvalidPhone) {
			t.Errorf("VerifyOTP(%q): %v", phone, err)
		}
	}
}

func TestNormalizePhone(t *testing.T) {
	for _, typed := range []string{"07700900999", "+447700900999", "447700900999", "00447700900999", "+44 7700-900 999"} {
		if got := normalizePhone(typed); got != "+447700900999" {
			t.Errorf("%q -> %q", typed, got)
		}
	}
	if got := normalizePhone("0033 6 12 34 56 78"); got != "+33612345678" {
		t.Errorf("a French number -> %q", got)
	}
}

func TestVerifyOTP_NewPhoneSignsUp(t *testing.T) {
	db := pgtest.New(t)
	svc := NewAuthService(db, testJWTSecret)
	phone := "+447700900999"
	var ids []int
	for range 2 { // the first time it signs up, the second time it logs in
		code, err := svc.RequestOTP(phone)
		if err != nil {
			t.Fatal(err)
		}
		tokens, user, err := svc.VerifyOTP(phone, code)
		if err != nil {
			t.Fatalf("VerifyOTP: %v", err)
		}
		if _, err := svc.ValidateToken(tokens.AccessToken); err != nil {
			t.Errorf("token of a phone account: %v", err)
		}
		ids = append(ids, user.ID)
	}
	if ids[0] != ids[1] {
		t.Errorf("the same phone got two accounts: %v", ids)
	}
	email := scalar[string](t, db, `SELECT email FROM users WHERE id = $1`, ids[0])
	for _, password := range []string{"", testPassword} {
		if _, _, err := svc.LoginWithEmail(context.Background(), LoginRequest{Email: email, Password: password}); err == nil {
			t.Error("a phone account opened with a password")
		}
	}
}

// commission_rate is a percentage: 0.10 was a tenth of a percent.
func TestRegister_SellerPaysPlatformCommission(t *testing.T) {
	db := pgtest.New(t)
	settings, err := NewSettingsService(db).GetSettings()
	if err != nil {
		t.Fatal(err)
	}
	settings.DefaultCommissionRate = 7.5
	if err := NewSettingsService(db).UpdateSettings(*settings); err != nil {
		t.Fatal(err)
	}
	_, user, err := NewAuthService(db, testJWTSecret).RegisterWithEmail(context.Background(),
		RegisterRequest{Email: "s@example.test", Password: testPassword, BusinessName: "Shop", Role: "seller"})
	if err != nil {
		t.Fatal(err)
	}
	if rate := scalar[float64](t, db, `SELECT commission_rate FROM vendors WHERE user_id = $1`, user.ID); rate != 7.5 {
		t.Errorf("commission_rate = %v, want 7.5", rate)
	}
}

func TestGDPR_DeletionAndExport(t *testing.T) {
	db := pgtest.New(t)
	ctx := context.Background()
	auth, gdpr := NewAuthService(db, testJWTSecret), NewGDPRService(db)
	tokens, user, err := auth.RegisterWithEmail(ctx, RegisterRequest{
		Email: "eve@example.test", Password: testPassword, BusinessName: "Eve's", OwnerName: "Eve", Phone: "+447700900111", Address: "1 High St", Role: "seller"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := auth.RequestOTP("+447700900111"); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`INSERT INTO user_addresses (user_id, line1, city, postcode) VALUES ($1, '1 High St', 'London', 'N1')`, user.ID); err != nil {
		t.Fatal(err)
	}
	if _, err := gdpr.ExportUserData(user.ID); err != nil {
		t.Errorf("export with empty fields: %v", err)
	}

	var dropped int
	gdpr.SetSessionInvalidator(func(id int) { dropped = id })
	if _, err := gdpr.RequestDeletion(user.ID); err != nil {
		t.Fatalf("deletion: %v", err)
	}
	if n := scalar[int](t, db, `SELECT COUNT(*) FROM users WHERE concat_ws(' ', email, phone, business_name, owner_name, address, delivery_address) ~ 'eve@|900111|Eve|High St'`); n != 0 {
		t.Error("personal data is still in users")
	}
	if n := scalar[int](t, db, `SELECT COUNT(*) FROM vendors WHERE user_id = $1 AND status = 'suspended' AND concat_ws('', contact_name, contact_email, contact_phone, address) = ''`, user.ID); n != 1 {
		t.Error("the shop is still open or has the contact details")
	}
	if d, err := NewAdminService(db).GetVendorDetail(scalar[int](t, db, `SELECT id FROM vendors WHERE user_id = $1`, user.ID)); err != nil || d.ContactEmail != "" {
		t.Errorf("the admin page of the shop: %+v, %v", d, err)
	}
	if dropped != user.ID {
		t.Error("the cached session was not dropped")
	}
	for _, table := range []string{"otp_codes", "user_addresses", "refresh_tokens"} {
		if n := scalar[int](t, db, `SELECT COUNT(*) FROM `+table); n != 0 {
			t.Errorf("%s still has %d row(s)", table, n)
		}
	}
	if _, err := auth.ValidateToken(tokens.AccessToken); err == nil {
		t.Error("the session outlives the deletion")
	}
	if gone, err := gdpr.IsUserAnonymized(user.ID); err != nil || !gone {
		t.Errorf("IsUserAnonymized = %v, %v", gone, err)
	}
	if _, err := gdpr.ExportUserData(user.ID); err != nil {
		t.Errorf("export after deletion: %v", err)
	}
}

func TestCreateProducts_FromImport(t *testing.T) {
	db := pgtest.New(t)
	vendorID := fxVendor(t, db, fxVendorOpts{})
	if _, err := db.Exec(`INSERT INTO categories (name) VALUES ('Dairy test')`); err != nil {
		t.Fatal(err)
	}
	err := NewProductService(db, nil).CreateProducts([]Product{
		{VendorID: vendorID, Name: "Milk", SKU: "M1", UnitPrice: 1.5, Category: "Dairy test", IsAvailable: true},
		{VendorID: vendorID, Name: "Nails", SKU: "N1", UnitPrice: 2, Category: "no such category", IsAvailable: true},
	})
	if err != nil {
		t.Fatal(err)
	}
	if n := scalar[int](t, db, `SELECT COUNT(*) FROM products p JOIN categories c ON c.id = p.category_id WHERE p.sku = 'M1' AND c.name = 'Dairy test'`); n != 1 {
		t.Error("the product is not in its category")
	}
	if n := scalar[int](t, db, `SELECT COUNT(*) FROM products WHERE sku = 'N1' AND category_id IS NULL`); n != 1 {
		t.Error("a product of an unknown category was not imported")
	}
}

func TestRefund_SameProductTwiceCannotExceedOrder(t *testing.T) {
	f := newRefundFixture(t, "credit_line") // 2 units
	ask := func(quantities ...int) (*Refund, error) {
		req := RefundRequest{OrderID: f.orderID, Reason: RefundReasonDamaged}
		for _, q := range quantities {
			req.Items = append(req.Items, RefundItemRequest{ProductID: f.product, Quantity: q})
		}
		return f.svc.CreateRefund(context.Background(), f.buyer, req)
	}
	for _, q := range [][]int{{2, 2}, {2, 1}, {3, -1}, {0}} {
		if r, err := ask(q...); err == nil {
			t.Fatalf("%v units of 2 accepted: %.2f", q, r.Amount)
		}
	}
	r, err := ask(1, 1)
	if err != nil || r.Amount != 24 {
		t.Fatalf("both units in two lines: %+v, %v", r, err)
	}
}

// Two lines of one product at two prices (variants, or orders of an earlier
// version): every unit can be refunded once, at what it cost.
func TestRefund_ProductInTwoOrderLines(t *testing.T) {
	f := newRefundFixture(t, "credit_line") // 2 units at 10.00
	ctx := context.Background()
	if _, err := f.svc.db.Exec(`INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price, vat_rate, vat_amount) VALUES ($1, $2, 1, 5, 5, 20, 1)`, f.orderID, f.product); err != nil {
		t.Fatal(err)
	}
	admin := fxUser(t, f.svc.db, fxUserOpts{Role: "admin"})
	for i, want := range []struct {
		units  int
		amount float64
		order  string
	}{{2, 24, "delivered"}, {1, 6, "refunded"}} {
		r, err := f.request(t, want.units)
		if err != nil || r.Amount != want.amount {
			t.Fatalf("refund %d: %+v, %v; want %.2f", i+1, r, err, want.amount)
		}
		if _, err := f.svc.AdminResolveRefund(ctx, r.ID, RefundStatusApproved, "", admin); err != nil {
			t.Fatal(err)
		}
		if st := scalar[string](t, f.svc.db, `SELECT status FROM orders WHERE id = $1`, f.orderID); st != want.order {
			t.Errorf("after refund %d the order is %s, want %s", i+1, st, want.order)
		}
	}
	if r, err := f.request(t, 1); err == nil {
		t.Errorf("a fourth unit of 3: %+v", r)
	}
}

// 3 x £0.99 with 20 % VAT is £3.56; unit by unit it must not become £3.57.
func TestRefund_UnitByUnitGivesBackWhatWasPaid(t *testing.T) {
	f := newRefundFixture(t, "credit_line")
	if _, err := f.svc.db.Exec(`UPDATE order_items SET quantity = 3, unit_price = 0.99, total_price = 2.97, vat_amount = 0.59 WHERE order_id = $1`, f.orderID); err != nil {
		t.Fatal(err)
	}
	var total int64
	for range 3 {
		r, err := f.request(t, 1)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := f.svc.db.Exec(`UPDATE refunds SET status = 'completed' WHERE id = $1`, r.ID); err != nil {
			t.Fatal(err)
		}
		total += ToMinorUnits(r.Amount)
	}
	if total != 356 {
		t.Errorf("refunded %dp, paid 356p", total)
	}
}

func TestCancelOrderAdmin_RefusesRefundedOrder(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	buyer := fxUser(t, db, fxUserOpts{CreditLimit: 1000, CreditUsed: 100})
	orderID := fxOrder(t, db, buyer, fxVendor(t, db, fxVendorOpts{}), fxOrderOpts{Status: "refunded", PaymentStatus: "paid", Total: 24})
	if err := svc.CancelOrderAdmin(context.Background(), orderID); !errors.Is(err, ErrOrderNotCancellable) {
		t.Errorf("err = %v, want ErrOrderNotCancellable", err)
	}
	if used := scalar[float64](t, db, `SELECT credit_used FROM users WHERE id = $1`, buyer); used != 100 {
		t.Errorf("credit_used = %.2f, want 100", used)
	}
}

// A card order that nobody paid must not move towards delivery, and even one
// that got that far must not credit the vendor.
func TestCardOrder_UnpaidIsNotFulfilled(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	ctx := context.Background()
	buyer, driver := fxUser(t, db, fxUserOpts{}), fxUser(t, db, fxUserOpts{Role: "driver"})
	vendorID := fxVendor(t, db, fxVendorOpts{})

	waiting := fxOrder(t, db, buyer, vendorID, fxOrderOpts{PaymentMethod: "card", Total: 100, VendorPayout: 90})
	if err := svc.UpdateOrderStatus(ctx, vendorID, waiting, "confirmed"); !errors.Is(err, ErrOrderNotPaid) {
		t.Errorf("confirm an unpaid order: %v, want ErrOrderNotPaid", err)
	}
	if err := svc.ConfirmCardPayment(ctx, waiting, "pi_1"); err != nil {
		t.Fatal(err)
	}
	if s := scalar[string](t, db, `SELECT status FROM orders WHERE id = $1`, waiting); s == "pending" {
		if err := svc.UpdateOrderStatus(ctx, vendorID, waiting, "confirmed"); err != nil {
			t.Errorf("confirm the paid order: %v", err)
		}
	}

	onTheRoad := fxOrder(t, db, buyer, vendorID, fxOrderOpts{Status: "out_for_delivery", PaymentMethod: "card", Total: 100, VendorPayout: 90, DriverID: driver, DeliveryOTP: "123456"})
	if err := svc.CompleteDelivery(ctx, DeliveryCompletion{OrderID: onTheRoad, OTP: "123456", ActorID: driver}); !errors.Is(err, ErrOrderNotPaid) {
		t.Errorf("deliver an unpaid order: %v, want ErrOrderNotPaid", err)
	}
	if balance := scalar[float64](t, db, `SELECT balance FROM vendors WHERE id = $1`, vendorID); balance != 0 {
		t.Errorf("vendor balance = %.2f, want 0", balance)
	}

	cancelled := fxOrder(t, db, buyer, vendorID, fxOrderOpts{PaymentMethod: "card", Total: 10})
	if err := svc.UpdateOrderStatus(ctx, vendorID, cancelled, "cancelled"); err != nil {
		t.Errorf("cancel an unpaid order: %v", err)
	}
}

func TestExpireCardCheckout_IgnoresAnOlderSession(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	ctx := context.Background()
	_, _, order := cardOrderFixture(t, svc)
	if _, err := db.Exec(`UPDATE orders SET stripe_checkout_session_id = 'cs_new' WHERE id = $1`, order.ID); err != nil {
		t.Fatal(err)
	}
	for _, step := range []struct{ session, want string }{{"cs_old", "pending"}, {"cs_new", "cancelled"}} {
		if err := svc.ExpireCardCheckout(ctx, order.ID, step.session); err != nil {
			t.Fatal(err)
		}
		if got := scalar[string](t, db, `SELECT status FROM orders WHERE id = $1`, order.ID); got != step.want {
			t.Errorf("after %s expired: %s, want %s", step.session, got, step.want)
		}
	}
}

func TestGetDelivery_KeepsTheCodeFromTheDriver(t *testing.T) {
	db := pgtest.New(t)
	driver := fxUser(t, db, fxUserOpts{Role: "driver"})
	orderID := fxOrder(t, db, fxUser(t, db, fxUserOpts{}), fxVendor(t, db, fxVendorOpts{}), fxOrderOpts{Status: "out_for_delivery", DriverID: driver, DeliveryOTP: "123456", Total: 10})
	got, err := NewDriverService(db).GetDelivery(driver, orderID)
	if err != nil {
		t.Fatal(err)
	}
	if got.ID != orderID || got.DeliveryOTP != "" {
		t.Errorf("driver got order %d with code %q", got.ID, got.DeliveryOTP)
	}
}

func TestQuickOrder(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	ctx := context.Background()
	buyer, vendorID := fxUser(t, db, fxUserOpts{CreditLimit: 50}), fxVendor(t, db, fxVendorOpts{})
	inCart, scarce := fxProduct(t, db, vendorID, 10, 10, 20), fxProduct(t, db, vendorID, 5, 2, 20)
	if _, err := svc.cartService.AddItem(ctx, buyer, inCart, nil, 3); err != nil {
		t.Fatal(err)
	}
	refused := func(what string, item SimpleItem, want error) {
		t.Helper()
		_, err := svc.CreateOrderFromItemList(ctx, buyer, vendorID, []SimpleItem{item})
		if !errors.Is(err, want) || !IsCheckoutRejection(err) || strings.Contains(err.Error(), "restore") {
			t.Errorf("%s: err = %v, want %v", what, err, want)
		}
		if n := scalar[int](t, db, `SELECT COALESCE(SUM(quantity), 0) FROM cart_items WHERE product_id = $1`, inCart); n != 3 {
			t.Errorf("%s: %d units of the old cart left, want 3", what, n)
		}
		if n := scalar[int](t, db, `SELECT COUNT(*) FROM cart_items`); n != 1 {
			t.Errorf("%s: %d lines in the cart, want 1", what, n)
		}
	}
	prefer := func(payment string, addressID any) {
		t.Helper()
		if _, err := db.Exec(`
			INSERT INTO user_preferences (user_id, default_delivery_address_id, default_payment_method, save_preferences) VALUES ($1, $2, $3, true)
			ON CONFLICT (user_id) DO UPDATE SET default_delivery_address_id = $2, default_payment_method = $3
		`, buyer, addressID, payment); err != nil {
			t.Fatal(err)
		}
	}
	one := SimpleItem{ProductID: scarce, Quantity: 1}

	refused("no preferences", one, ErrPreferencesNotSet)
	prefer("credit", nil)
	refused("no address", one, ErrPreferencesNotSet)
	addressID := scalar[int](t, db, `INSERT INTO user_addresses (user_id, line1, city, postcode) VALUES ($1, '1 High St', 'London', 'N1') RETURNING id`, buyer)
	prefer("invoice", addressID)
	refused("a payment method the checkout does not know", one, ErrPreferencesNotSet)
	prefer("credit", addressID)
	refused("an unknown product", SimpleItem{ProductID: 999999, Quantity: 1}, ErrProductNotFound)
	refused("too many", SimpleItem{ProductID: scarce, Quantity: 5}, ErrInsufficientStock)
	refused("over the credit limit", SimpleItem{ProductID: inCart, Quantity: 9}, ErrInsufficientCredit)

	other := fxProduct(t, db, fxVendor(t, db, fxVendorOpts{}), 1, 10, 20)
	refused("a product of another shop", SimpleItem{ProductID: other, Quantity: 1}, ErrProductNotFound)

	if _, err := db.Exec(`INSERT INTO product_tiers (product_id, min_qty, unit_price) VALUES ($1, 2, 4)`, scarce); err != nil {
		t.Fatal(err)
	}
	one.Quantity = 2
	order, err := svc.CreateOrderFromItemList(ctx, buyer, vendorID, []SimpleItem{one})
	if err != nil {
		t.Fatal(err)
	}
	if order.PaymentMethod != "credit_line" || order.DeliveryAddress != "1 High St, London, N1" {
		t.Errorf("paid by %q, delivered to %q", order.PaymentMethod, order.DeliveryAddress)
	}
	if order.Subtotal != 8 {
		t.Errorf("subtotal = %.2f, want 2 units at the volume price of 4.00", order.Subtotal)
	}
	if used := scalar[float64](t, db, `SELECT credit_used FROM users WHERE id = $1`, buyer); used != order.TotalAmount || used == 0 {
		t.Errorf("credit_used = %.2f, order total %.2f", used, order.TotalAmount)
	}

	// By card and for pickup. Neither the order nor its payment touches what
	// else is in the cart.
	if _, err := db.Exec(`UPDATE user_preferences SET default_payment_method = 'card', default_delivery_method = 'collection' WHERE user_id = $1`, buyer); err != nil {
		t.Fatal(err)
	}
	second := fxProduct(t, db, vendorID, 5, 5, 20)
	byCard, err := svc.CreateOrderFromItemList(ctx, buyer, vendorID, []SimpleItem{{ProductID: second, Quantity: 1}, {ProductID: inCart, Quantity: 1}, {ProductID: second, Quantity: 1}})
	if err != nil {
		t.Fatal(err)
	}
	if n := scalar[int](t, db, `SELECT COUNT(*) FROM order_items WHERE order_id = $1 AND product_id = $2 AND quantity = 2`, byCard.ID, second); n != 1 {
		t.Error("a product named twice is not one line of 2")
	}
	if byCard.DeliveryMethod != "pickup" || byCard.PaymentMethod != "card" {
		t.Errorf("delivery %q, payment %q", byCard.DeliveryMethod, byCard.PaymentMethod)
	}
	if err := svc.ConfirmCardPayment(ctx, byCard.ID, "pi_1"); err != nil {
		t.Fatal(err)
	}
	if n := scalar[int](t, db, `SELECT COALESCE(SUM(quantity), 0) FROM cart_items WHERE product_id = $1`, inCart); n != 3 {
		t.Errorf("%d units of the cart left after the orders, want 3", n)
	}
	if _, err := db.Exec(`UPDATE vendors SET allow_pickup = false WHERE id = $1`, vendorID); err != nil {
		t.Fatal(err)
	}
	refused("pickup at a shop that has none", SimpleItem{ProductID: second, Quantity: 1}, ErrDeliveryUnavailable)
}

// A rejected refund does not hold its units. Approved later, it must not add to
// refunds that gave everything back already.
func TestRefund_ApprovingARejectedOneCannotExceedOrder(t *testing.T) {
	f := newRefundFixture(t, "credit_line") // 2 units
	ctx := context.Background()
	admin := fxUser(t, f.svc.db, fxUserOpts{Role: "admin"})
	first, err := f.request(t, 1)
	if err != nil {
		t.Fatal(err)
	}
	reject := func() {
		t.Helper()
		if _, err := f.svc.AdminResolveRefund(ctx, first.ID, RefundStatusRejected, "", admin); err != nil {
			t.Fatal(err)
		}
	}
	reject()
	second, err := f.request(t, 2)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := f.svc.AdminResolveRefund(ctx, second.ID, RefundStatusApproved, "", admin); err != nil {
		t.Fatal(err)
	}
	if r, err := f.svc.AdminResolveRefund(ctx, first.ID, RefundStatusApproved, "", admin); err == nil {
		t.Errorf("3 units of 2 refunded: %+v", r)
	}
	if total := scalar[float64](t, f.svc.db, `SELECT SUM(amount) FROM refunds WHERE status = 'completed'`); total != 24 {
		t.Errorf("refunded %.2f of 24.00", total)
	}

	if st := scalar[string](t, f.svc.db, `SELECT status FROM refunds WHERE id = $1`, first.ID); st != "rejected" {
		t.Errorf("the refused one is %s, want rejected", st)
	}

	// Stored by an earlier version: one product in two lines, 2 + 2 of 2.
	f = newRefundFixture(t, "credit_line")
	twice, err := f.request(t, 2)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := f.svc.db.Exec(`INSERT INTO refund_items (refund_id, product_id, quantity, unit_price, total_price) VALUES ($1, $2, 2, 10, 24)`, twice.ID, f.product); err != nil {
		t.Fatal(err)
	}
	vendor := scalar[int](t, f.svc.db, `SELECT vendor_id FROM refunds WHERE id = $1`, twice.ID)
	if r, err := f.svc.ApproveRefund(ctx, vendor, twice.ID, ""); err == nil {
		t.Errorf("4 units of 2 refunded by the shop: %+v", r)
	}

	// The same, but waiting for a retry: Stripe may have paid it, so it stays open.
	if _, err := f.svc.db.Exec(`UPDATE refunds SET status = 'approved' WHERE id = $1`, twice.ID); err != nil {
		t.Fatal(err)
	}
	if err := f.svc.ProcessRefund(ctx, twice.ID, ""); err == nil {
		t.Error("4 units of 2 refunded by a retry")
	}
	if st := scalar[string](t, f.svc.db, `SELECT status FROM refunds WHERE id = $1`, twice.ID); st != "approved" {
		t.Errorf("a retry that asks for too much is %s, want approved", st)
	}

	// With room for it, it is approved as before.
	f = newRefundFixture(t, "credit_line")
	admin = fxUser(t, f.svc.db, fxUserOpts{Role: "admin"})
	if first, err = f.request(t, 2); err != nil {
		t.Fatal(err)
	}
	reject()
	if r, err := f.svc.AdminResolveRefund(ctx, first.ID, RefundStatusApproved, "", admin); err != nil || r.Status != RefundStatusCompleted {
		t.Errorf("a rejected refund with room: %+v, %v", r, err)
	}
}

func TestCart_ExactMinimumIsEnough(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	ctx := context.Background()
	buyer, vendorID := fxUser(t, db, fxUserOpts{}), fxVendor(t, db, fxVendorOpts{})
	if _, err := db.Exec(`UPDATE vendors SET min_order_value = 115 WHERE id = $1`, vendorID); err != nil {
		t.Fatal(err)
	}
	productID := fxProduct(t, db, vendorID, 1.15, 200, 20)
	for quantity, enough := range map[int]bool{100: true, 99: false} {
		if _, err := svc.cartService.AddItem(ctx, buyer, productID, nil, quantity); err != nil {
			t.Fatal(err)
		}
		if _, err := svc.cartService.ValidateCheckout(ctx, buyer, vendorID); (err == nil) != enough {
			t.Errorf("%d x 1.15 for a minimum of 115: %v", quantity, err)
		}
	}
}

func TestOrderFromSync_ZeroMaximumMeansNoLimit(t *testing.T) {
	db := pgtest.New(t)
	svc := newTestOrderService(t, db)
	ctx := context.Background()
	buyer, vendorID := fxUser(t, db, fxUserOpts{CreditLimit: 1000}), fxVendor(t, db, fxVendorOpts{})
	productID := fxProduct(t, db, vendorID, 10, 10, 20)
	for limit, want := range map[int]error{0: nil, 1: ErrInvalidQuantity} {
		if _, err := db.Exec(`UPDATE products SET max_order_qty = $1 WHERE id = $2`, limit, productID); err != nil {
			t.Fatal(err)
		}
		if _, _, err := svc.CreateOrderFromSync(ctx, buyer, offlineOrder(vendorID, productID, 2)); !errors.Is(err, want) {
			t.Errorf("maximum %d: %v, want %v", limit, err, want)
		}
	}
}
