package core

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"database/sql"
	"errors"
	"fmt"
	"math"
	"math/big"
	"strings"
	"time"

	"github.com/buyinggroup/platform/internal/logger"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/lib/pq"
)

var (
	ErrOrderNotFound       = errors.New("order not found")
	ErrInvalidQuantity     = errors.New("invalid quantity")
	ErrProductNotFound     = errors.New("product not found")
	ErrInsufficientCredit  = errors.New("insufficient credit")
	ErrInsufficientStock   = errors.New("insufficient stock")
	ErrMinimumNotMet       = errors.New("minimum order value not met")
	ErrEmptyVendorCart     = errors.New("no items from this vendor in cart")
	ErrVendorUnavailable   = errors.New("vendor not found or inactive")
	ErrDeliveryUnavailable = errors.New("delivery method not available for this vendor")
	ErrOfflinePayment      = errors.New("offline orders must be paid with the credit line")
	ErrAddressNotFound     = errors.New("delivery address not found")
	ErrPreferencesNotSet   = errors.New("checkout preferences not set; place one order with \"save preferences\" first")
	ErrUnauthorized        = errors.New("unauthorized")
	ErrInvalidOTP          = errors.New("invalid or expired OTP")
	ErrOrderNotDeliverable = errors.New("order cannot be delivered in current status")
	ErrOrderNotPaid        = errors.New("card order is not paid yet")
)

// IsCheckoutRejection reports whether err is a business reason for
// refusing an order (safe to show the buyer) rather than an internal
// failure.
func IsCheckoutRejection(err error) bool {
	for _, target := range []error{
		ErrInvalidQuantity, ErrProductNotFound, ErrInsufficientCredit, ErrInsufficientStock,
		ErrMinimumNotMet, ErrEmptyVendorCart, ErrVendorUnavailable, ErrDeliveryUnavailable,
		ErrOfflinePayment, ErrAddressNotFound, ErrPreferencesNotSet,
	} {
		if errors.Is(err, target) {
			return true
		}
	}
	return false
}

// Background runs side effects after the main work has committed
// (implemented by platform/background.Runner).
type Background interface {
	Go(name string, fn func(ctx context.Context) error)
}

// OrderService handles marketplace order operations
type OrderService struct {
	db                 *sql.DB
	cartService        *CartService
	creditService      *CreditService
	integrationService *IntegrationService
	loyaltyService     *LoyaltyService
	emailService       EmailService
	logger             *logger.Logger
	bg                 Background
}

// NewOrderService creates a new OrderService
func NewOrderService(db *sql.DB, cartService *CartService, creditService *CreditService, integrationService *IntegrationService, loyaltyService *LoyaltyService, emailService EmailService, log *logger.Logger, bg Background) *OrderService {
	return &OrderService{
		db:                 db,
		cartService:        cartService,
		creditService:      creditService,
		integrationService: integrationService,
		loyaltyService:     loyaltyService,
		emailService:       emailService,
		logger:             log,
		bg:                 bg,
	}
}

// orderLine is one priced line of a new order. UnitPrice always comes
// from the server (cart or product table), never from the client.
type orderLine struct {
	ProductID int
	VariantID *int
	Quantity  int
	UnitPrice float64
}

// placeOrderOpts controls the differences between order sources.
type placeOrderOpts struct {
	// ClientOrderID is the offline client's idempotency key (UNIQUE).
	ClientOrderID string
	// ClearCart removes the vendor's items from the buyer's cart in the
	// same transaction.
	ClearCart bool
}

// CreateOrderFromCart places an order for one vendor's items in the
// buyer's cart.
//
// The cart is cleared in the same transaction, except for card payments:
// those keep the cart until the Stripe webhook confirms capture (see
// ConfirmCardPayment), so an abandoned payment does not lose the cart.
func (s *OrderService) CreateOrderFromCart(ctx context.Context, userID int, req CheckoutRequest) (*Order, error) {
	vendorCart, err := s.cartService.ValidateCheckout(ctx, userID, req.VendorID)
	if err != nil {
		return nil, err
	}

	lines := make([]orderLine, 0, len(vendorCart.Items))
	for _, item := range vendorCart.Items {
		lines = append(lines, orderLine{
			ProductID: item.ProductID,
			VariantID: item.VariantID,
			Quantity:  item.Quantity,
			UnitPrice: item.UnitPrice,
		})
	}

	return s.placeOrder(ctx, userID, req, lines, placeOrderOpts{ClearCart: req.PaymentMethod != "card"})
}

// OfflineOrder is an order a client queued while offline and is now
// syncing. ClientOrderID makes the sync idempotent across retries.
type OfflineOrder struct {
	ClientOrderID string
	Checkout      CheckoutRequest
	AddressID     *int // saved address the client picked, if any
	Items         []SimpleItem
}

// CreateOrderFromSync places an offline-queued order through the same path
// as a normal checkout: server-side prices, per-item VAT, credit
// reservation, conditional stock deduction.
//
// Replaying the same ClientOrderID returns the existing order with
// duplicate=true, including when two retries race each other.
func (s *OrderService) CreateOrderFromSync(ctx context.Context, userID int, in OfflineOrder) (order *Order, duplicate bool, err error) {
	if existing, err := s.findByClientOrderID(ctx, userID, in.ClientOrderID); err == nil {
		return existing, true, nil
	} else if !errors.Is(err, ErrOrderNotFound) {
		return nil, false, err
	}

	// Card payments need the buyer online for Stripe Checkout.
	if in.Checkout.PaymentMethod != "credit_line" {
		return nil, false, ErrOfflinePayment
	}

	if in.AddressID != nil {
		var ok bool
		if err := s.db.QueryRowContext(ctx, `
			SELECT EXISTS(SELECT 1 FROM user_addresses WHERE id = $1 AND user_id = $2)
		`, *in.AddressID, userID).Scan(&ok); err != nil {
			return nil, false, err
		}
		if !ok {
			return nil, false, ErrAddressNotFound
		}
	}

	lines, err := s.priceItems(ctx, in.Checkout.VendorID, in.Items)
	if err != nil {
		return nil, false, err
	}

	order, err = s.placeOrder(ctx, userID, in.Checkout, lines, placeOrderOpts{ClientOrderID: in.ClientOrderID})
	if isUniqueViolation(err, "client_order_id") {
		// A concurrent retry of the same offline order won the insert.
		existing, findErr := s.findByClientOrderID(ctx, userID, in.ClientOrderID)
		if findErr != nil {
			return nil, false, findErr
		}
		return existing, true, nil
	}
	return order, false, err
}

// priceItems turns client-supplied product IDs and quantities into order
// lines priced from the product table, enforcing per-product limits.
func (s *OrderService) priceItems(ctx context.Context, vendorID int, items []SimpleItem) ([]orderLine, error) {
	if len(items) == 0 {
		return nil, ErrEmptyVendorCart
	}
	// One line for each product: limits, volume prices and refunds go by it.
	merged := make([]SimpleItem, 0, len(items))
	at := map[int]int{}
	for _, item := range items {
		if item.ProductID <= 0 || item.Quantity <= 0 || item.Quantity > math.MaxInt32 {
			return nil, ErrInvalidQuantity
		}
		if i, ok := at[item.ProductID]; ok {
			merged[i].Quantity += item.Quantity
			continue
		}
		at[item.ProductID] = len(merged)
		merged = append(merged, item)
	}
	lines := make([]orderLine, 0, len(merged))
	for _, item := range merged {
		var price float64
		var minQty int
		var maxQty sql.NullInt64
		err := s.db.QueryRowContext(ctx, `
			SELECT unit_price, COALESCE(min_order_qty, 1), max_order_qty
			FROM products
			WHERE id = $1 AND vendor_id = $2 AND is_active = TRUE AND is_available = TRUE
		`, item.ProductID, vendorID).Scan(&price, &minQty, &maxQty)
		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("%w: product %d", ErrProductNotFound, item.ProductID)
		}
		if err != nil {
			return nil, err
		}
		if item.Quantity < minQty {
			return nil, fmt.Errorf("%w: product %d minimum order quantity is %d", ErrInvalidQuantity, item.ProductID, minQty)
		}
		if maxQty.Int64 > 0 && item.Quantity > int(maxQty.Int64) {
			return nil, fmt.Errorf("%w: product %d maximum order quantity is %d", ErrInvalidQuantity, item.ProductID, maxQty.Int64)
		}
		lines = append(lines, orderLine{ProductID: item.ProductID, Quantity: item.Quantity, UnitPrice: price})
	}
	return lines, nil
}

// placeOrder is the single write path for new orders. In one transaction
// it allocates the order number, inserts the order and its lines, deducts
// stock with conditional UPDATEs (so concurrent buyers cannot oversell),
// reserves BNPL credit for the gross total and writes the invoice.
func (s *OrderService) placeOrder(ctx context.Context, userID int, req CheckoutRequest, lines []orderLine, opts placeOrderOpts) (*Order, error) {
	var vendor Vendor
	err := s.db.QueryRowContext(ctx, `
SELECT id, name, COALESCE(commission_rate, 0), COALESCE(min_order_value, 0),
       COALESCE(allow_pickup, false), COALESCE(allow_delivery, false), COALESCE(delivery_fee, 0)
FROM vendors WHERE id = $1 AND status = 'active'
`, req.VendorID).Scan(&vendor.ID, &vendor.Name, &vendor.CommissionRate, &vendor.MinOrderValue, &vendor.AllowPickup, &vendor.AllowDelivery, &vendor.DeliveryFee)
	if err == sql.ErrNoRows {
		return nil, ErrVendorUnavailable
	}
	if err != nil {
		return nil, fmt.Errorf("failed to load vendor: %w", err)
	}

	if (req.DeliveryMethod == "pickup" && !vendor.AllowPickup) || (req.DeliveryMethod == "delivery" && !vendor.AllowDelivery) {
		return nil, ErrDeliveryUnavailable
	}

	// Fee waiver: buyers referred by this vendor pay no platform commission.
	commissionRate := vendor.CommissionRate
	var referredByVendorID sql.NullInt64
	if err := s.db.QueryRowContext(ctx, "SELECT referred_by_vendor_id FROM users WHERE id = $1", userID).Scan(&referredByVendorID); err != nil {
		return nil, fmt.Errorf("failed to check referral status: %w", err)
	}
	if referredByVendorID.Valid && int(referredByVendorID.Int64) == req.VendorID {
		commissionRate = 0
	}

	vatRates, err := s.vatRates(ctx, lines)
	if err != nil {
		return nil, err
	}

	// All totals are computed in integer pence and converted back to
	// pounds only at the boundary, so no float accumulation can drift.
	var subtotalP, vatP int64
	lineVATP := make([]int64, len(lines))
	for i, l := range lines {
		lineP := ToMinorUnits(l.UnitPrice) * int64(l.Quantity)
		lineVATP[i] = MulRatePence(lineP, vatRates[l.ProductID])
		subtotalP += lineP
		vatP += lineVATP[i]
	}
	if subtotalP < ToMinorUnits(vendor.MinOrderValue) {
		return nil, fmt.Errorf("%w: £%.2f for %s", ErrMinimumNotMet, vendor.MinOrderValue, vendor.Name)
	}
	deliveryP := int64(0)
	if req.DeliveryMethod == "delivery" {
		deliveryP = ToMinorUnits(vendor.DeliveryFee)
	}
	platformFeeP := MulRatePence(subtotalP, commissionRate)
	totalP := subtotalP + vatP + deliveryP

	subtotal := FromMinorUnits(subtotalP)
	deliveryFee := FromMinorUnits(deliveryP)
	vatTotal := FromMinorUnits(vatP)
	totalAmount := FromMinorUnits(totalP)

	// Friendly early answer for BNPL ("not approved", "£x available").
	// The authoritative check is the conditional UPDATE in ReserveCredit.
	if req.PaymentMethod == "credit_line" {
		authResult, err := s.creditService.AuthorizeCredit(ctx, userID, totalAmount)
		if err != nil {
			return nil, err
		}
		if !authResult.Authorized {
			return nil, fmt.Errorf("%w: %s", ErrInsufficientCredit, authResult.Message)
		}
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	orderNumber, err := nextOrderNumber(ctx, tx)
	if err != nil {
		return nil, err
	}

	var order Order
	err = tx.QueryRowContext(ctx, `
INSERT INTO orders (
order_number, user_id, vendor_id, status,
subtotal, delivery_fee, vat_amount, total_amount, platform_fee, vendor_payout,
payment_method, payment_status, delivery_method, delivery_address, delivery_notes, delivery_otp,
client_order_id, created_at, updated_at
) VALUES ($1, $2, $3, 'pending', $4, $5, $6, $7, $8, $9, $10, 'pending', $11, $12, $13, $14, NULLIF($15, ''), NOW(), NOW())
RETURNING id, order_number, user_id, vendor_id, status, subtotal, delivery_fee, total_amount,
          platform_fee, vendor_payout, payment_method, payment_status, delivery_method,
          delivery_address, delivery_notes, delivery_otp, created_at, updated_at
`, orderNumber, userID, req.VendorID, subtotal, deliveryFee, vatTotal, totalAmount,
		FromMinorUnits(platformFeeP), FromMinorUnits(subtotalP-platformFeeP),
		req.PaymentMethod, req.DeliveryMethod, req.DeliveryAddress, req.DeliveryNotes, generateDeliveryOTP(),
		opts.ClientOrderID,
	).Scan(
		&order.ID, &order.OrderNumber, &order.UserID, &order.VendorID, &order.Status,
		&order.Subtotal, &order.DeliveryFee, &order.TotalAmount, &order.PlatformFee, &order.VendorPayout,
		&order.PaymentMethod, &order.PaymentStatus, &order.DeliveryMethod,
		&order.DeliveryAddress, &order.DeliveryNotes, &order.DeliveryOTP,
		&order.CreatedAt, &order.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to create order: %w", err)
	}
	order.VATAmount = vatTotal

	for i, l := range lines {
		lineP := ToMinorUnits(l.UnitPrice) * int64(l.Quantity)
		if _, err := tx.ExecContext(ctx, `
INSERT INTO order_items (order_id, product_id, variant_id, quantity, unit_price, total_price, vat_rate, vat_amount, created_at)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
`, order.ID, l.ProductID, l.VariantID, l.Quantity, l.UnitPrice, FromMinorUnits(lineP),
			vatRates[l.ProductID], FromMinorUnits(lineVATP[i])); err != nil {
			return nil, fmt.Errorf("failed to create order item: %w", err)
		}
		if err := deductStockTx(ctx, tx, l); err != nil {
			return nil, err
		}
	}

	var invoice *Invoice
	if req.PaymentMethod == "credit_line" {
		if err := s.creditService.ReserveCredit(ctx, tx, userID, totalAmount, order.ID); err != nil {
			return nil, err
		}
		// Invoice mirrors the order: net = goods + delivery, VAT per item.
		if invoice, err = s.creditService.CreateInvoice(ctx, tx, userID, order.ID, subtotal+deliveryFee, vatTotal); err != nil {
			return nil, err
		}
	}

	if opts.ClearCart {
		if err := s.clearVendorCartTx(ctx, tx, userID, req.VendorID); err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}

	// Side effects run only after the order is committed.
	if invoice != nil {
		inv, ord := invoice, order
		s.bg.Go("xero-invoice-sync", func(ctx context.Context) error {
			return s.integrationService.SyncInvoiceToXero(userID, inv, &ord)
		})
	}
	ord := order
	s.bg.Go("order-confirmation-email", func(ctx context.Context) error {
		var userEmail string
		if err := s.db.QueryRowContext(ctx, "SELECT email FROM users WHERE id = $1", userID).Scan(&userEmail); err != nil {
			return fmt.Errorf("load buyer email: %w", err)
		}
		return s.emailService.SendOrderConfirmation(&ord, userEmail)
	})

	return &order, nil
}

// vatRates loads the VAT rate (percent) of every product in lines with one
// query. Products without a rate are charged the UK standard 20%.
func (s *OrderService) vatRates(ctx context.Context, lines []orderLine) (map[int]float64, error) {
	ids := make([]int32, 0, len(lines))
	rates := make(map[int]float64, len(lines))
	for _, l := range lines {
		ids = append(ids, int32(l.ProductID))
		rates[l.ProductID] = 20
	}
	rows, err := s.db.QueryContext(ctx, `SELECT id, vat_rate FROM products WHERE id = ANY($1) AND vat_rate IS NOT NULL`, pq.Array(ids))
	if err != nil {
		return nil, fmt.Errorf("failed to load VAT rates: %w", err)
	}
	defer rows.Close()
	for rows.Next() {
		var id int
		var rate float64
		if err := rows.Scan(&id, &rate); err != nil {
			return nil, err
		}
		rates[id] = rate
	}
	return rates, rows.Err()
}

// deductStockTx claims stock for one line with a conditional UPDATE: the
// row only changes if enough stock remains, so of N concurrent buyers
// racing for the last unit exactly one succeeds.
func deductStockTx(ctx context.Context, tx *sql.Tx, l orderLine) error {
	query := `UPDATE products SET stock_qty = stock_qty - $1, updated_at = NOW() WHERE id = $2 AND stock_qty >= $1`
	id := l.ProductID
	if l.VariantID != nil && *l.VariantID > 0 {
		query = `UPDATE product_variants SET stock_qty = stock_qty - $1, updated_at = NOW() WHERE id = $2 AND stock_qty >= $1`
		id = *l.VariantID
	}
	res, err := tx.ExecContext(ctx, query, l.Quantity, id)
	if err != nil {
		return fmt.Errorf("failed to deduct stock: %w", err)
	}
	if n, err := res.RowsAffected(); err != nil {
		return err
	} else if n == 0 {
		return fmt.Errorf("%w for product %d", ErrInsufficientStock, l.ProductID)
	}
	return nil
}

func (s *OrderService) findByClientOrderID(ctx context.Context, userID int, clientOrderID string) (*Order, error) {
	var id int
	err := s.db.QueryRowContext(ctx, `SELECT id FROM orders WHERE user_id = $1 AND client_order_id = $2`, userID, clientOrderID).Scan(&id)
	if err == sql.ErrNoRows {
		return nil, ErrOrderNotFound
	}
	if err != nil {
		return nil, err
	}
	return s.getOrderByID(ctx, id)
}

// isUniqueViolation reports whether err is a Postgres unique violation on
// a constraint whose name contains constraintPart.
func isUniqueViolation(err error, constraintPart string) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23505" && strings.Contains(pgErr.ConstraintName, constraintPart)
}

type SimpleItem struct {
	ProductID int
	VariantID *int
	Quantity  int
}

// CreateOrderFromItemList handles one-tap ordering: it orders the items with the
// buyer's saved preferences and leaves the cart alone.
func (s *OrderService) CreateOrderFromItemList(ctx context.Context, userID int, vendorID int, items []SimpleItem) (*Order, error) {
	req, err := s.savedCheckout(ctx, userID)
	if err != nil {
		return nil, err
	}
	req.VendorID = vendorID
	lines, err := s.priceItems(ctx, vendorID, items)
	if err != nil {
		return nil, err
	}
	for i := range lines {
		if lines[i].UnitPrice, err = s.cartService.tierPrice(ctx, lines[i].ProductID, lines[i].Quantity, lines[i].UnitPrice); err != nil {
			return nil, err
		}
	}
	return s.placeOrder(ctx, userID, req, lines, placeOrderOpts{})
}

// savedCheckout reads how the buyer wants orders paid and delivered without
// being asked. Whatever cannot be used here counts as not set: an order must
// never get a payment method that the checkout does not know, because then
// nobody would check or charge the credit line.
func (s *OrderService) savedCheckout(ctx context.Context, userID int) (CheckoutRequest, error) {
	var req CheckoutRequest
	err := s.db.QueryRowContext(ctx, `
		SELECT COALESCE(concat_ws(', ', a.line1, NULLIF(a.line2, ''), a.city, a.postcode), ''),
		       COALESCE(p.default_payment_method, ''), COALESCE(p.default_delivery_method, 'delivery')
		FROM user_preferences p
		LEFT JOIN user_addresses a ON a.id = p.default_delivery_address_id AND a.user_id = p.user_id
		WHERE p.user_id = $1 AND p.save_preferences
	`, userID).Scan(&req.DeliveryAddress, &req.PaymentMethod, &req.DeliveryMethod)
	if err == sql.ErrNoRows {
		return req, ErrPreferencesNotSet
	}
	if err != nil {
		return req, err
	}
	switch req.PaymentMethod {
	case "credit": // the name in the preferences
		req.PaymentMethod = "credit_line"
	case "credit_line", "card":
	default:
		return req, fmt.Errorf("%w: payment by %q is not possible here", ErrPreferencesNotSet, req.PaymentMethod)
	}
	switch req.DeliveryMethod {
	case "delivery":
		if req.DeliveryAddress == "" {
			return req, fmt.Errorf("%w: no delivery address is saved", ErrPreferencesNotSet)
		}
	case "collection", "pickup": // the first is the name in the preferences
		req.DeliveryMethod, req.DeliveryAddress = "pickup", "Pickup" // as the checkout page sends it
	default:
		return req, fmt.Errorf("%w: delivery by %q is not possible here", ErrPreferencesNotSet, req.DeliveryMethod)
	}
	return req, nil
}

// GetOrder returns an order by ID (with ownership check)
func (s *OrderService) GetOrder(ctx context.Context, userID int, orderID int) (*Order, error) {
	order, err := s.getOrderByID(ctx, orderID)
	if err != nil {
		return nil, err
	}

	if order.UserID != userID {
		return nil, ErrUnauthorized
	}

	return order, nil
}

// GetVendorOrder returns an order for a vendor (ownership check on vendor_id)
func (s *OrderService) GetVendorOrder(ctx context.Context, vendorID int, orderID int) (*Order, error) {
	order, err := s.getOrderByID(ctx, orderID)
	if err != nil {
		return nil, err
	}

	if order.VendorID != vendorID {
		return nil, ErrUnauthorized
	}

	return order, nil
}

// GetOrderAdmin returns an order by ID (no ownership check, for admin)
func (s *OrderService) GetOrderAdmin(ctx context.Context, orderID int) (*Order, error) {
	return s.getOrderByID(ctx, orderID)
}

// ListUserOrders returns orders for a user
func (s *OrderService) ListUserOrders(ctx context.Context, userID int, limit int) ([]Order, error) {
	rows, err := s.db.QueryContext(ctx, `
SELECT id, order_number, user_id, vendor_id, status, COALESCE(subtotal, 0), COALESCE(delivery_fee, 0), COALESCE(total_amount, 0),
       COALESCE(payment_method, ''), COALESCE(payment_status, 'pending'), COALESCE(delivery_method, 'delivery'), created_at
FROM orders
WHERE user_id = $1
ORDER BY created_at DESC
LIMIT $2
`, userID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	orders, err := s.scanOrders(rows)
	if err != nil {
		return nil, err
	}

	return s.enrichOrdersWithItems(ctx, orders)
}

// ListVendorOrders returns orders for a vendor
func (s *OrderService) ListVendorOrders(ctx context.Context, vendorID int, status string, limit int) ([]Order, error) {
	query := `
SELECT id, order_number, user_id, vendor_id, status, COALESCE(subtotal, 0), COALESCE(delivery_fee, 0), COALESCE(total_amount, 0),
       COALESCE(payment_method, ''), COALESCE(payment_status, 'pending'), COALESCE(delivery_method, 'delivery'), created_at
FROM orders
WHERE vendor_id = $1
`
	args := []interface{}{vendorID}

	if status != "" {
		query += " AND status = $2"
		args = append(args, status)
	}

	query += " ORDER BY created_at DESC LIMIT $" + fmt.Sprint(len(args)+1)
	args = append(args, limit)

	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	orders, err := s.scanOrders(rows)
	if err != nil {
		return nil, err
	}

	// Enrich with items
	orders, err = s.enrichOrdersWithItems(ctx, orders)
	if err != nil {
		return nil, err
	}

	// Enrich with customer data
	return s.enrichOrdersWithCustomers(ctx, orders)
}

// ListAllOrders returns all orders (for admin)
func (s *OrderService) ListAllOrders(ctx context.Context, status string, limit int) ([]Order, error) {
	query := `
SELECT id, order_number, user_id, vendor_id, status, COALESCE(subtotal, 0), COALESCE(delivery_fee, 0), COALESCE(total_amount, 0),
       COALESCE(payment_method, ''), COALESCE(payment_status, 'pending'), COALESCE(delivery_method, 'delivery'), created_at
FROM orders
`
	args := []interface{}{}

	if status != "" {
		query += " WHERE status = $1"
		args = append(args, status)
	}

	query += " ORDER BY created_at DESC LIMIT $" + fmt.Sprint(len(args)+1)
	args = append(args, limit)

	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	orders, err := s.scanOrders(rows)
	if err != nil {
		return nil, err
	}

	// Enrich with items
	orders, err = s.enrichOrdersWithItems(ctx, orders)
	if err != nil {
		return nil, err
	}

	// Enrich with customer data
	return s.enrichOrdersWithCustomers(ctx, orders)
}

// Fulfilment flow. Vendors move an order up to out_for_delivery (which
// puts it on the drivers' job board). Only the driver, with the
// customer's OTP, can mark it delivered (CompleteDelivery), and
// cancelling always goes through cancelOrder so stock and credit are
// returned.
var fulfilmentTransitions = map[string][]string{
	"pending":    {"confirmed", "processing", "cancelled"},
	"confirmed":  {"preparing", "processing", "cancelled"},
	"preparing":  {"ready", "out_for_delivery", "cancelled"},
	"processing": {"ready", "out_for_delivery", "cancelled"},
	"ready":      {"out_for_delivery"},
}

var (
	ErrInvalidStatusTransition = errors.New("invalid order status transition")
	ErrUseDeliveryConfirmation = errors.New("orders are marked delivered by confirming the customer's OTP")
)

// IsValidStatusTransition reports whether a vendor may move an order
// from -> to.
func IsValidStatusTransition(from, to string) bool {
	for _, s := range fulfilmentTransitions[from] {
		if s == to {
			return true
		}
	}
	return false
}

// UpdateOrderStatus moves one of the vendor's orders along the fulfilment
// flow.
func (s *OrderService) UpdateOrderStatus(ctx context.Context, vendorID int, orderID int, newStatus string) error {
	return s.updateStatus(ctx, orderID, newStatus, vendorID)
}

// updateStatus applies a fulfilment transition. vendorID > 0 restricts it
// to that vendor's orders. The UPDATE is conditional on the status that
// was validated, so a concurrent change makes it fail instead of being
// overwritten.
func (s *OrderService) updateStatus(ctx context.Context, orderID int, newStatus string, vendorID int) error {
	if newStatus == "delivered" {
		return ErrUseDeliveryConfirmation
	}
	if newStatus == "cancelled" {
		return s.cancelOrder(ctx, orderID, "Order cancelled by vendor", "", func(o lockedOrder) error {
			switch {
			case vendorID > 0 && o.VendorID != vendorID:
				return ErrOrderNotFound
			case !IsValidStatusTransition(o.Status, "cancelled"):
				return fmt.Errorf("%w: %s -> cancelled", ErrInvalidStatusTransition, o.Status)
			case o.PaymentMethod == "card" && o.PaymentStatus == "paid":
				return ErrOrderAlreadyPaid
			}
			return nil
		})
	}

	var current string
	var owner int
	var unpaidCard bool
	err := s.db.QueryRowContext(ctx, `
		SELECT status, vendor_id, COALESCE(payment_method, '') = 'card' AND COALESCE(payment_status, 'pending') <> 'paid'
		FROM orders WHERE id = $1
	`, orderID).Scan(&current, &owner, &unpaidCard)
	if err == sql.ErrNoRows || (err == nil && vendorID > 0 && owner != vendorID) {
		return ErrOrderNotFound
	}
	if err != nil {
		return err
	}
	if !IsValidStatusTransition(current, newStatus) {
		return fmt.Errorf("%w: %s -> %s", ErrInvalidStatusTransition, current, newStatus)
	}
	if unpaidCard {
		return ErrOrderNotPaid
	}

	res, err := s.db.ExecContext(ctx, `
		UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 AND status = $3
	`, newStatus, orderID, current)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return fmt.Errorf("%w: order changed concurrently, reload and retry", ErrInvalidStatusTransition)
	}
	return nil
}

// DeliveryCompletion is a request to mark an order delivered.
type DeliveryCompletion struct {
	OrderID      int
	OTP          string // code the customer reads out to the driver
	ActorID      int    // driver (or admin) confirming the drop-off
	IsAdmin      bool
	ProofURL     string
	SignatureURL string
}

// CompleteDelivery verifies the customer's OTP, marks the order delivered
// and credits the vendor's payout. Drivers (the assigned one only) and
// admins both come through here.
//
// The order row is locked with SELECT ... FOR UPDATE and the UPDATE is
// guarded by status = 'out_for_delivery', so a double-tap or two devices
// confirming at once credit the vendor exactly once.
func (s *OrderService) CompleteDelivery(ctx context.Context, in DeliveryCompletion) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var storedOTP, status string
	var unpaidCard bool
	var vendorID, userID int
	var vendorPayout float64
	var assignedDriverID sql.NullInt64
	err = tx.QueryRowContext(ctx, `
		SELECT COALESCE(delivery_otp, ''), status, vendor_id, user_id, COALESCE(vendor_payout, 0), assigned_driver_id,
		       COALESCE(payment_method, '') = 'card' AND COALESCE(payment_status, 'pending') <> 'paid'
		FROM orders WHERE id = $1
		FOR UPDATE
	`, in.OrderID).Scan(&storedOTP, &status, &vendorID, &userID, &vendorPayout, &assignedDriverID, &unpaidCard)
	if err == sql.ErrNoRows {
		return ErrOrderNotFound
	}
	if err != nil {
		return err
	}

	if !in.IsAdmin && (in.ActorID == 0 || !assignedDriverID.Valid || int(assignedDriverID.Int64) != in.ActorID) {
		return ErrUnauthorized
	}
	if status != "out_for_delivery" {
		return ErrOrderNotDeliverable
	}
	if storedOTP == "" || subtle.ConstantTimeCompare([]byte(storedOTP), []byte(in.OTP)) != 1 {
		return ErrInvalidOTP
	}
	if unpaidCard { // else the vendor would be credited with money nobody paid
		return ErrOrderNotPaid
	}

	res, err := tx.ExecContext(ctx, `
		UPDATE orders
		SET status = 'delivered', payment_status = 'paid',
		    delivery_otp_verified_at = NOW(), actual_delivery_date = NOW(), updated_at = NOW(),
		    delivery_proof_url = COALESCE(NULLIF($2, ''), delivery_proof_url),
		    signature_url = COALESCE(NULLIF($3, ''), signature_url)
		WHERE id = $1 AND status = 'out_for_delivery'
	`, in.OrderID, in.ProofURL, in.SignatureURL)
	if err != nil {
		return err
	}
	if n, err := res.RowsAffected(); err != nil {
		return err
	} else if n == 0 {
		return ErrOrderNotDeliverable
	}

	if _, err := tx.ExecContext(ctx, `
		UPDATE vendors
		SET balance = balance + $1, total_orders = total_orders + 1, updated_at = NOW()
		WHERE id = $2
	`, vendorPayout, vendorID); err != nil {
		return err
	}

	if err := tx.Commit(); err != nil {
		return err
	}

	s.afterDelivery(in.OrderID, userID, vendorPayout)
	return nil
}

// afterDelivery queues the delivery email and the loyalty points award.
// They run after commit; failures are logged and do not undo the delivery.
func (s *OrderService) afterDelivery(orderID, userID int, vendorPayout float64) {
	s.bg.Go("delivery-email", func(ctx context.Context) error {
		var userEmail, orderNum string
		if err := s.db.QueryRowContext(ctx, `SELECT u.email, o.order_number FROM orders o JOIN users u ON o.user_id = u.id WHERE o.id = $1`, orderID).Scan(&userEmail, &orderNum); err != nil {
			return fmt.Errorf("load order %d for delivery email: %w", orderID, err)
		}
		return s.emailService.SendDeliveryUpdate(&Order{ID: orderID, OrderNumber: orderNum, Status: "delivered"}, userEmail)
	})

	// Points are earned on the vendor's net (excludes VAT and fees).
	if points := s.loyaltyService.CalculatePointsForOrder(vendorPayout); points > 0 {
		s.bg.Go("loyalty-points", func(ctx context.Context) error {
			return s.loyaltyService.AddPoints(userID, points, "EARNED", &orderID, fmt.Sprintf("Order #%d Delivered", orderID))
		})
	}
}

// restoreStockTx returns reserved inventory to products/variants for an order.
// Must be called inside the caller's transaction.
func (s *OrderService) restoreStockTx(ctx context.Context, tx *sql.Tx, orderID int) error {
	rows, err := tx.QueryContext(ctx, `
SELECT product_id, variant_id, quantity FROM order_items WHERE order_id = $1
`, orderID)
	if err != nil {
		return err
	}
	defer rows.Close()

	type line struct {
		productID int
		variantID *int
		qty       int
	}
	var lines []line
	for rows.Next() {
		var l line
		if err := rows.Scan(&l.productID, &l.variantID, &l.qty); err != nil {
			return err
		}
		lines = append(lines, l)
	}
	if err := rows.Err(); err != nil {
		return err
	}

	for _, l := range lines {
		if l.variantID != nil && *l.variantID > 0 {
			if _, err := tx.ExecContext(ctx, `
UPDATE product_variants SET stock_qty = stock_qty + $1, updated_at = NOW() WHERE id = $2
`, l.qty, *l.variantID); err != nil {
				return err
			}
		} else {
			if _, err := tx.ExecContext(ctx, `
UPDATE products SET stock_qty = stock_qty + $1, updated_at = NOW() WHERE id = $2
`, l.qty, l.productID); err != nil {
				return err
			}
		}
	}
	return nil
}

// clearVendorCartTx removes a vendor's items from the user's cart inside a tx.
func (s *OrderService) clearVendorCartTx(ctx context.Context, tx *sql.Tx, userID, vendorID int) error {
	_, err := tx.ExecContext(ctx, `
DELETE FROM cart_items
WHERE cart_id IN (SELECT id FROM carts WHERE user_id = $1 LIMIT 1)
  AND vendor_id = $2
`, userID, vendorID)
	return err
}

// UpdateOrderStatusAdmin is UpdateOrderStatus for any vendor's order.
func (s *OrderService) UpdateOrderStatusAdmin(ctx context.Context, orderID int, newStatus string) error {
	return s.updateStatus(ctx, orderID, newStatus, 0)
}

// AssignDriver assigns a driver to an order (admin action)
func (s *OrderService) AssignDriver(ctx context.Context, orderID int, driverID int) error {
	// 1. Verify the user is a driver
	var userRole string
	err := s.db.QueryRowContext(ctx, "SELECT role FROM users WHERE id = $1", driverID).Scan(&userRole)
	if err == sql.ErrNoRows {
		return errors.New("driver not found")
	} else if err != nil {
		return err
	}
	if userRole != "driver" {
		return errors.New("user is not a driver")
	}

	// 2. Assign driver to order
	_, err = s.db.ExecContext(ctx, `
		UPDATE orders SET assigned_driver_id = $1, updated_at = NOW() WHERE id = $2
	`, driverID, orderID)

	if err != nil {
		return err
	}

	// 3. Log and notify
	s.logger.Info("Driver assigned to order", "order_id", orderID, "driver_id", driverID)

	return nil
}

// Helper: Get order by ID
func (s *OrderService) getOrderByID(ctx context.Context, orderID int) (*Order, error) {
	var order Order
	err := s.db.QueryRowContext(ctx, `
SELECT id, order_number, user_id, vendor_id, status, COALESCE(subtotal, 0), COALESCE(delivery_fee, 0), COALESCE(total_amount, 0),
       COALESCE(platform_fee, 0), COALESCE(vendor_payout, 0), COALESCE(payment_method, ''), COALESCE(payment_status, 'pending'), 
       COALESCE(delivery_method, 'delivery'), COALESCE(delivery_address, ''), COALESCE(delivery_notes, ''), COALESCE(delivery_otp, ''),
       scheduled_delivery_date, actual_delivery_date, created_at, updated_at
FROM orders WHERE id = $1
`, orderID).Scan(
		&order.ID, &order.OrderNumber, &order.UserID, &order.VendorID, &order.Status,
		&order.Subtotal, &order.DeliveryFee, &order.TotalAmount, &order.PlatformFee, &order.VendorPayout,
		&order.PaymentMethod, &order.PaymentStatus, &order.DeliveryMethod,
		&order.DeliveryAddress, &order.DeliveryNotes, &order.DeliveryOTP,
		&order.ScheduledDeliveryDate, &order.ActualDeliveryDate, &order.CreatedAt, &order.UpdatedAt,
	)

	if err == sql.ErrNoRows {
		return nil, ErrOrderNotFound
	}
	if err != nil {
		return nil, err
	}

	// Load items (variant_id column added in migration 028)
	rows, err := s.db.QueryContext(ctx, `
SELECT oi.id, oi.order_id, oi.product_id, oi.variant_id, oi.quantity, oi.unit_price, oi.total_price,
       p.name, COALESCE(p.sku, ''), COALESCE(p.image_url, '')
FROM order_items oi
JOIN products p ON oi.product_id = p.id
WHERE oi.order_id = $1
`, orderID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var item OrderItem
		var pName, pSKU, pImage string
		err := rows.Scan(&item.ID, &item.OrderID, &item.ProductID, &item.VariantID, &item.Quantity, &item.UnitPrice, &item.TotalPrice, &pName, &pSKU, &pImage)
		if err != nil {
			return nil, err
		}
		item.Product = &Product{ID: item.ProductID, Name: pName, SKU: pSKU, ImageURL: pImage}
		order.Items = append(order.Items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return &order, nil
}

// Helper: Scan orders from rows
func (s *OrderService) scanOrders(rows *sql.Rows) ([]Order, error) {
	var orders []Order
	for rows.Next() {
		var o Order
		err := rows.Scan(&o.ID, &o.OrderNumber, &o.UserID, &o.VendorID, &o.Status,
			&o.Subtotal, &o.DeliveryFee, &o.TotalAmount, &o.PaymentMethod, &o.PaymentStatus,
			&o.DeliveryMethod, &o.CreatedAt)
		if err != nil {
			return nil, err
		}
		orders = append(orders, o)
	}
	return orders, rows.Err()
}

// rowQueryer is satisfied by both *sql.DB and *sql.Tx.
type rowQueryer interface {
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

// nextOrderNumber returns a human-readable order number backed by a
// Postgres sequence: unique by construction and safe across replicas.
func nextOrderNumber(ctx context.Context, q rowQueryer) (string, error) {
	var n int64
	if err := q.QueryRowContext(ctx, `SELECT nextval('order_number_seq')`).Scan(&n); err != nil {
		return "", fmt.Errorf("failed to allocate order number: %w", err)
	}
	return fmt.Sprintf("ORD-%d-%06d", time.Now().Year(), n), nil
}

// Generate 6-digit delivery OTP
func generateDeliveryOTP() string {
	n, _ := rand.Int(rand.Reader, big.NewInt(1000000))
	return fmt.Sprintf("%06d", n.Int64())
}

// Helper: Enrich orders with items (bulk load to prevent N+1)
func (s *OrderService) enrichOrdersWithItems(ctx context.Context, orders []Order) ([]Order, error) {
	if len(orders) == 0 {
		return orders, nil
	}

	orderIDs := make([]int32, len(orders))
	orderMap := make(map[int]*Order)
	for i := range orders {
		orderIDs[i] = int32(orders[i].ID)
		orderMap[orders[i].ID] = &orders[i]
		orders[i].Items = make([]OrderItem, 0)
	}

	rows, err := s.db.QueryContext(ctx, `
SELECT oi.id, oi.order_id, oi.product_id, oi.variant_id, oi.quantity, oi.unit_price, oi.total_price,
       p.name, COALESCE(p.sku, ''), COALESCE(p.image_url, '')
FROM order_items oi
JOIN products p ON oi.product_id = p.id
WHERE oi.order_id = ANY($1)
ORDER BY oi.order_id, oi.id
`, pq.Array(orderIDs))
	if err != nil {
		return nil, fmt.Errorf("failed to fetch order items: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var item OrderItem
		var pName, pSKU, pImage string
		err := rows.Scan(&item.ID, &item.OrderID, &item.ProductID, &item.VariantID, &item.Quantity, &item.UnitPrice, &item.TotalPrice, &pName, &pSKU, &pImage)
		if err != nil {
			return nil, err
		}
		item.Product = &Product{ID: item.ProductID, Name: pName, SKU: pSKU, ImageURL: pImage}

		if order, ok := orderMap[item.OrderID]; ok {
			order.Items = append(order.Items, item)
		}
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return orders, nil
}

// Helper: Enrich orders with customer data (bulk load to prevent N+1)
func (s *OrderService) enrichOrdersWithCustomers(ctx context.Context, orders []Order) ([]Order, error) {
	if len(orders) == 0 {
		return orders, nil
	}

	// Collect unique user IDs
	userIDMap := make(map[int]bool)
	for _, order := range orders {
		userIDMap[order.UserID] = true
	}

	userIDs := make([]int32, 0, len(userIDMap))
	for userID := range userIDMap {
		userIDs = append(userIDs, int32(userID))
	}

	// Query users
	rows, err := s.db.QueryContext(ctx, `
SELECT id, COALESCE(business_name, ''), COALESCE(owner_name, ''), COALESCE(email, ''), COALESCE(phone, ''), COALESCE(address, '')
FROM users
WHERE id = ANY($1)
`, pq.Array(userIDs))
	if err != nil {
		return nil, fmt.Errorf("failed to fetch customer data: %w", err)
	}
	defer rows.Close()

	// Build user map
	userDataMap := make(map[int]*User)
	for rows.Next() {
		var user User
		var businessName, ownerName, email, phone, address string
		err := rows.Scan(&user.ID, &businessName, &ownerName, &email, &phone, &address)
		if err != nil {
			return nil, err
		}
		// Use business_name if available, otherwise owner_name
		if businessName != "" {
			user.BusinessName = businessName
		} else {
			user.BusinessName = ownerName
		}
		user.Email = email
		user.Phone = phone
		user.Address = address
		userDataMap[user.ID] = &user
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// Assign to orders
	for i := range orders {
		if user, ok := userDataMap[orders[i].UserID]; ok {
			orders[i].User = user
		}
	}

	return orders, nil
}
