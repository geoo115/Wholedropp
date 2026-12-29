package core

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	apperrors "github.com/buyinggroup/platform/internal/errors"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/lib/pq"
)

// RefundStatus represents the status of a refund
type RefundStatus string

const (
	RefundStatusPending    RefundStatus = "pending"
	RefundStatusApproved   RefundStatus = "approved"
	RefundStatusRejected   RefundStatus = "rejected"
	RefundStatusProcessing RefundStatus = "processing"
	RefundStatusCompleted  RefundStatus = "completed"
	RefundStatusFailed     RefundStatus = "failed"
)

// RefundReason represents the reason for a refund
type RefundReason string

const (
	RefundReasonDamaged        RefundReason = "damaged"
	RefundReasonWrongItem      RefundReason = "wrong_item"
	RefundReasonNotAsDescribed RefundReason = "not_as_described"
	RefundReasonQuality        RefundReason = "quality"
	RefundReasonNotReceived    RefundReason = "not_received"
	RefundReasonOther          RefundReason = "other"
)

// Refund represents a refund request
type Refund struct {
	ID             int          `json:"id"`
	RefundNumber   string       `json:"refund_number"`
	OrderID        int          `json:"order_id"`
	Order          *Order       `json:"order,omitempty"`
	UserID         int          `json:"user_id"`
	User           *User        `json:"user,omitempty"`
	VendorID       int          `json:"vendor_id"`
	Vendor         *Vendor      `json:"vendor,omitempty"`
	Status         RefundStatus `json:"status"`
	Reason         RefundReason `json:"reason"`
	Description    string       `json:"description,omitempty"`
	Amount         float64      `json:"amount"`
	Items          []RefundItem `json:"items,omitempty"`
	StripeRefundID string       `json:"stripe_refund_id,omitempty"`
	AdminNotes     string       `json:"admin_notes,omitempty"`
	ProcessedBy    *int         `json:"processed_by,omitempty"`
	ProcessedAt    *time.Time   `json:"processed_at,omitempty"`
	CreatedAt      time.Time    `json:"created_at"`
	UpdatedAt      time.Time    `json:"updated_at"`
}

// RefundItem represents an item in a refund request
type RefundItem struct {
	ID         int      `json:"id"`
	RefundID   int      `json:"refund_id"`
	ProductID  int      `json:"product_id"`
	Product    *Product `json:"product,omitempty"`
	Quantity   int      `json:"quantity"`
	UnitPrice  float64  `json:"unit_price"`
	TotalPrice float64  `json:"total_price"`
}

// RefundRequest represents a request to create a refund
type RefundRequest struct {
	OrderID     int                 `json:"order_id"`
	Items       []RefundItemRequest `json:"items"`
	Reason      RefundReason        `json:"reason"`
	Description string              `json:"description"`
}

// RefundItemRequest represents an item in a refund request
type RefundItemRequest struct {
	ProductID int `json:"product_id"`
	Quantity  int `json:"quantity"`
}

// StripeRefundFunc executes a card refund against the payment provider and
// returns the provider-side refund ID. Wired by the handler layer so core
// stays decoupled from the payments package.
//
// idempotencyKey is derived from the refund ID, so retrying a refund whose
// outcome was unknown (timeout, crash before commit) returns the original
// Stripe refund instead of sending the money twice.
type StripeRefundFunc func(ctx context.Context, paymentIntentID string, amount float64, idempotencyKey string) (string, error)

// RefundService handles refund operations
type RefundService struct {
	db            *sql.DB
	creditService *CreditService
	logger        *logger.Logger
	stripeRefund  StripeRefundFunc
}

// NewRefundService creates a new RefundService
func NewRefundService(db *sql.DB, creditService *CreditService, log *logger.Logger) *RefundService {
	return &RefundService{
		db:            db,
		creditService: creditService,
		logger:        log,
	}
}

// SetStripeRefundFunc wires card-refund execution (approvals must
// move real money, not just flip a status column).
func (s *RefundService) SetStripeRefundFunc(fn StripeRefundFunc) {
	s.stripeRefund = fn
}

// CreateRefund creates a new refund request
func (s *RefundService) CreateRefund(ctx context.Context, userID int, req RefundRequest) (*Refund, error) {
	// Validate order belongs to user and is refundable
	var order Order
	err := s.db.QueryRowContext(ctx, `
		SELECT id, order_number, user_id, vendor_id, status, payment_method, 
		       payment_status, total_amount, created_at
		FROM orders 
		WHERE id = $1 AND user_id = $2
	`, req.OrderID, userID).Scan(
		&order.ID, &order.OrderNumber, &order.UserID, &order.VendorID,
		&order.Status, &order.PaymentMethod, &order.PaymentStatus,
		&order.TotalAmount, &order.CreatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, apperrors.NotFoundf("Order", req.OrderID)
	}
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}

	// Check if order is refundable
	if order.Status != "delivered" && order.Status != "completed" {
		return nil, apperrors.ErrRefundNotAllowed.WithDetails(
			fmt.Sprintf("Order status '%s' is not eligible for refund", order.Status),
		)
	}

	// One open refund per order. This read gives a friendly error; the
	// partial unique index (migration 043) is what holds under concurrency.
	var existingCount int
	if err := s.db.QueryRowContext(ctx, `
		SELECT COUNT(*) FROM refunds
		WHERE order_id = $1 AND status IN ('pending', 'approved', 'processing')
	`, req.OrderID).Scan(&existingCount); err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	if existingCount > 0 {
		return nil, errOpenRefundExists
	}

	// Validate items and calculate the refund. Amounts include the VAT the
	// buyer paid on those units, computed in pence.
	var totalP int64
	items, err := mergeRefundItems(req.Items)
	if err != nil {
		return nil, err
	}
	validatedItems := make([]RefundItem, 0, len(items))

	for _, item := range items {
		var orderItem struct {
			ProductID  int
			Quantity   int
			UnitPrice  float64
			TotalPrice float64
			Name       string
		}

		var vatRate float64
		var alreadyRefunded int
		err := s.db.QueryRowContext(ctx, `
			SELECT oi.product_id, oi.quantity, oi.unit_price, oi.total_price, p.name, COALESCE(oi.vat_rate, 20),
			       COALESCE((SELECT SUM(ri.quantity) FROM refund_items ri JOIN refunds r ON r.id = ri.refund_id
			                 WHERE r.order_id = oi.order_id AND ri.product_id = oi.product_id
			                   AND r.status IN ('pending', 'approved', 'processing', 'completed')), 0)
			FROM order_items oi
			JOIN products p ON oi.product_id = p.id
			WHERE oi.order_id = $1 AND oi.product_id = $2
		`, req.OrderID, item.ProductID).Scan(
			&orderItem.ProductID, &orderItem.Quantity, &orderItem.UnitPrice,
			&orderItem.TotalPrice, &orderItem.Name, &vatRate, &alreadyRefunded,
		)
		if err == sql.ErrNoRows {
			return nil, apperrors.BadRequestf("Product %d not found in order", item.ProductID)
		}
		if err != nil {
			return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
		}

		// Units already refunded (or being refunded) cannot be refunded again.
		refundable := orderItem.Quantity - alreadyRefunded
		if item.Quantity > refundable {
			return nil, apperrors.BadRequestf(
				"Invalid quantity for product %s: requested %d, refundable %d",
				orderItem.Name, item.Quantity, refundable,
			)
		}

		// What this refund adds to those before it: rounding the VAT of each
		// one alone could give back more than was paid.
		grossP := func(units int) int64 {
			netP := ToMinorUnits(orderItem.UnitPrice) * int64(units)
			return netP + MulRatePence(netP, vatRate)
		}
		lineP := grossP(alreadyRefunded+item.Quantity) - grossP(alreadyRefunded)
		totalP += lineP
		itemTotal := FromMinorUnits(lineP)

		validatedItems = append(validatedItems, RefundItem{
			ProductID:  item.ProductID,
			Quantity:   item.Quantity,
			UnitPrice:  orderItem.UnitPrice,
			TotalPrice: itemTotal,
		})
	}

	// Begin transaction
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	defer tx.Rollback()

	var seq int64
	if err := tx.QueryRowContext(ctx, `SELECT nextval('refund_number_seq')`).Scan(&seq); err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	refundNumber := fmt.Sprintf("REF-%d-%06d", time.Now().Year(), seq)
	totalAmount := FromMinorUnits(totalP)

	// Create refund
	var refund Refund
	err = tx.QueryRowContext(ctx, `
		INSERT INTO refunds (
			refund_number, order_id, user_id, vendor_id, status, reason, 
			description, amount, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
		RETURNING id, refund_number, order_id, user_id, vendor_id, status, 
		          reason, description, amount, created_at, updated_at
	`, refundNumber, req.OrderID, userID, order.VendorID, RefundStatusPending,
		req.Reason, req.Description, totalAmount,
	).Scan(
		&refund.ID, &refund.RefundNumber, &refund.OrderID, &refund.UserID,
		&refund.VendorID, &refund.Status, &refund.Reason, &refund.Description,
		&refund.Amount, &refund.CreatedAt, &refund.UpdatedAt,
	)
	if isUniqueViolation(err, "one_open_per_order") {
		return nil, errOpenRefundExists
	}
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}

	// Create refund items
	for _, item := range validatedItems {
		_, err = tx.ExecContext(ctx, `
			INSERT INTO refund_items (refund_id, product_id, quantity, unit_price, total_price)
			VALUES ($1, $2, $3, $4, $5)
		`, refund.ID, item.ProductID, item.Quantity, item.UnitPrice, item.TotalPrice)
		if err != nil {
			return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
		}
		item.RefundID = refund.ID
		refund.Items = append(refund.Items, item)
	}

	if err = tx.Commit(); err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}

	s.logger.LogRefund("created", refund.ID, refund.OrderID, refund.Amount, string(refund.Reason))

	return &refund, nil
}

// mergeRefundItems puts the lines of one product together, so that the check
// against what was ordered sees all of its units at once.
func mergeRefundItems(items []RefundItemRequest) ([]RefundItemRequest, error) {
	var merged []RefundItemRequest
	at := map[int]int{}
	for _, item := range items {
		if item.Quantity <= 0 {
			return nil, apperrors.BadRequestf("Invalid quantity for product %d: %d", item.ProductID, item.Quantity)
		}
		i, ok := at[item.ProductID]
		if !ok {
			at[item.ProductID] = len(merged)
			merged = append(merged, item)
			continue
		}
		merged[i].Quantity += item.Quantity
	}
	return merged, nil
}

// GetRefund returns a refund by ID
func (s *RefundService) GetRefund(ctx context.Context, userID, refundID int) (*Refund, error) {
	refund, err := s.getRefundByID(ctx, refundID)
	if err != nil {
		return nil, err
	}

	// Check ownership
	if refund.UserID != userID {
		return nil, apperrors.ErrForbidden
	}

	return refund, nil
}

// ListUserRefunds returns refunds for a user
func (s *RefundService) ListUserRefunds(ctx context.Context, userID int, status string, limit int) ([]Refund, error) {
	query := `
		SELECT r.id, r.refund_number, r.order_id, r.user_id, r.vendor_id, 
		       r.status, r.reason, COALESCE(r.description, ''), r.amount, r.created_at, r.updated_at,
		       o.order_number, v.name as vendor_name
		FROM refunds r
		JOIN orders o ON r.order_id = o.id
		JOIN vendors v ON r.vendor_id = v.id
		WHERE r.user_id = $1
	`
	args := []interface{}{userID}

	if status != "" {
		query += " AND r.status = $2"
		args = append(args, status)
	}

	query += " ORDER BY r.created_at DESC LIMIT $" + fmt.Sprint(len(args)+1)
	args = append(args, limit)

	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	defer rows.Close()

	var refunds []Refund
	for rows.Next() {
		var r Refund
		var orderNumber, vendorName string
		err := rows.Scan(
			&r.ID, &r.RefundNumber, &r.OrderID, &r.UserID, &r.VendorID,
			&r.Status, &r.Reason, &r.Description, &r.Amount, &r.CreatedAt, &r.UpdatedAt,
			&orderNumber, &vendorName,
		)
		if err != nil {
			return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
		}
		r.Order = &Order{ID: r.OrderID, OrderNumber: orderNumber}
		r.Vendor = &Vendor{ID: r.VendorID, Name: vendorName}
		refunds = append(refunds, r)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return refunds, nil
}

// AdminGetRefund returns a refund by ID (admin action)
func (s *RefundService) AdminGetRefund(ctx context.Context, refundID int) (*Refund, error) {
	refund, err := s.getRefundByID(ctx, refundID)
	if err != nil {
		return nil, err
	}
	// Add the order number and party names for the admin view.
	var orderNumber, businessName, vendorName string
	err = s.db.QueryRowContext(ctx, `
		SELECT o.order_number, u.business_name, v.name
		FROM orders o
		JOIN users u ON u.id = $2
		JOIN vendors v ON v.id = $3
		WHERE o.id = $1
	`, refund.OrderID, refund.UserID, refund.VendorID).Scan(&orderNumber, &businessName, &vendorName)

	if err == nil {
		refund.Order = &Order{ID: refund.OrderID, OrderNumber: orderNumber}
		refund.User = &User{ID: refund.UserID, BusinessName: businessName}
		refund.Vendor = &Vendor{ID: refund.VendorID, Name: vendorName}
	}

	return refund, nil
}

// ListVendorRefunds returns refunds for a vendor
func (s *RefundService) ListVendorRefunds(ctx context.Context, vendorID int, status string, limit int) ([]Refund, error) {
	query := `
		SELECT r.id, r.refund_number, r.order_id, r.user_id, r.vendor_id, 
		       r.status, r.reason, COALESCE(r.description, ''), r.amount, r.created_at, r.updated_at,
		       o.order_number, u.business_name
		FROM refunds r
		JOIN orders o ON r.order_id = o.id
		JOIN users u ON r.user_id = u.id
		WHERE r.vendor_id = $1
	`
	args := []interface{}{vendorID}

	if status != "" {
		query += " AND r.status = $2"
		args = append(args, status)
	}

	query += " ORDER BY r.created_at DESC LIMIT $" + fmt.Sprint(len(args)+1)
	args = append(args, limit)

	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	defer rows.Close()

	var refunds []Refund
	for rows.Next() {
		var r Refund
		var orderNumber, businessName string
		err := rows.Scan(
			&r.ID, &r.RefundNumber, &r.OrderID, &r.UserID, &r.VendorID,
			&r.Status, &r.Reason, &r.Description, &r.Amount, &r.CreatedAt, &r.UpdatedAt,
			&orderNumber, &businessName,
		)
		if err != nil {
			return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
		}
		r.Order = &Order{ID: r.OrderID, OrderNumber: orderNumber}
		r.User = &User{ID: r.UserID, BusinessName: businessName}
		refunds = append(refunds, r)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return refunds, nil
}

// ListAllRefunds returns all refunds (admin)
func (s *RefundService) ListAllRefunds(ctx context.Context, status string, limit int) ([]Refund, error) {
	query := `
		SELECT r.id, r.refund_number, r.order_id, r.user_id, r.vendor_id, 
		       r.status, r.reason, COALESCE(r.description, ''), r.amount, r.created_at, r.updated_at,
		       o.order_number, u.business_name, v.name as vendor_name
		FROM refunds r
		JOIN orders o ON r.order_id = o.id
		JOIN users u ON r.user_id = u.id
		JOIN vendors v ON r.vendor_id = v.id
	`
	args := []interface{}{}

	if status != "" {
		query += " WHERE r.status = $1"
		args = append(args, status)
	}

	query += " ORDER BY r.created_at DESC LIMIT $" + fmt.Sprint(len(args)+1)
	args = append(args, limit)

	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	defer rows.Close()

	var refunds []Refund
	for rows.Next() {
		var r Refund
		var orderNumber, businessName, vendorName string
		err := rows.Scan(
			&r.ID, &r.RefundNumber, &r.OrderID, &r.UserID, &r.VendorID,
			&r.Status, &r.Reason, &r.Description, &r.Amount, &r.CreatedAt, &r.UpdatedAt,
			&orderNumber, &businessName, &vendorName,
		)
		if err != nil {
			return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
		}
		r.Order = &Order{ID: r.OrderID, OrderNumber: orderNumber}
		r.User = &User{ID: r.UserID, BusinessName: businessName}
		r.Vendor = &Vendor{ID: r.VendorID, Name: vendorName}
		refunds = append(refunds, r)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return refunds, nil
}

// Refund state machine
//
//	pending ──approve──▶ processing ──▶ completed
//	   │                     │
//	   └──reject──▶ rejected └──▶ approved   (card refund not executed yet:
//	                                         Stripe off or the call failed;
//	                                         ProcessRefund retries it)
//
// Every transition is one conditional UPDATE on the expected current
// status, so two approvals racing (or an approval racing a rejection)
// cannot both win, and money is only moved by the request that claimed
// the refund.

var errOpenRefundExists = apperrors.ErrConflict.WithDetails("A refund request already exists for this order")

// transitionRefund moves refund refundID from one of the from states to
// to. vendorID > 0 restricts it to that vendor's refunds.
func (s *RefundService) transitionRefund(ctx context.Context, refundID, vendorID int, from []RefundStatus, to RefundStatus, notes string, processedBy *int) (*Refund, error) {
	states := make([]string, len(from))
	for i, f := range from {
		states[i] = string(f)
	}
	res, err := s.db.ExecContext(ctx, `
		UPDATE refunds
		SET status = $2, admin_notes = COALESCE(NULLIF($3, ''), admin_notes),
		    processed_by = COALESCE($4, processed_by), updated_at = NOW()
		WHERE id = $1 AND status = ANY($5) AND ($6 = 0 OR vendor_id = $6)
	`, refundID, to, notes, processedBy, pq.Array(states), vendorID)
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		current, err := s.getRefundByID(ctx, refundID)
		if err != nil {
			return nil, err
		}
		if vendorID > 0 && current.VendorID != vendorID {
			return nil, apperrors.ErrForbidden
		}
		return nil, apperrors.ErrConflict.WithDetails(fmt.Sprintf("Refund is already %s", current.Status))
	}
	return s.getRefundByID(ctx, refundID)
}

// settle moves the money for a refund this caller has put in
// 'processing'. BNPL refunds release credit in the same transaction that
// completes the refund. Card refunds call Stripe outside any transaction
// (never hold row locks across a network call) with an idempotency key,
// then complete the refund; if Stripe is off or fails the refund goes to
// 'approved' for ProcessRefund to retry.
func (s *RefundService) settle(ctx context.Context, refund *Refund) (*Refund, error) {
	var paymentMethod string
	var paymentIntent sql.NullString
	if err := s.db.QueryRowContext(ctx, `
		SELECT COALESCE(payment_method, ''), stripe_payment_intent FROM orders WHERE id = $1
	`, refund.OrderID).Scan(&paymentMethod, &paymentIntent); err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}

	if paymentMethod == "credit_line" {
		return s.complete(ctx, refund, "", func(tx *sql.Tx) error {
			return s.creditService.ReleaseCredit(ctx, tx, refund.UserID, refund.Amount, refund.OrderID,
				fmt.Sprintf("Refund %s", refund.RefundNumber))
		})
	}

	if s.stripeRefund == nil || !paymentIntent.Valid || paymentIntent.String == "" {
		return s.transitionRefund(ctx, refund.ID, 0, []RefundStatus{RefundStatusProcessing}, RefundStatusApproved, "", nil)
	}
	stripeID, err := s.stripeRefund(ctx, paymentIntent.String, refund.Amount, fmt.Sprintf("refund-%d", refund.ID))
	if err != nil {
		if _, tErr := s.transitionRefund(ctx, refund.ID, 0, []RefundStatus{RefundStatusProcessing}, RefundStatusApproved, "", nil); tErr != nil {
			s.logger.Error("failed to park refund after Stripe error", "refund_id", refund.ID, "error", tErr)
		}
		return nil, apperrors.Wrap(err, apperrors.ErrRefundFailed)
	}
	return s.complete(ctx, refund, stripeID, nil)
}

// complete marks a processing refund completed (running moveMoney in the
// same transaction) and flags the order refunded once every unit is.
func (s *RefundService) complete(ctx context.Context, refund *Refund, stripeRefundID string, moveMoney func(*sql.Tx) error) (*Refund, error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	defer tx.Rollback()

	res, err := tx.ExecContext(ctx, `
		UPDATE refunds
		SET status = 'completed', stripe_refund_id = COALESCE(NULLIF($2, ''), stripe_refund_id),
		    processed_at = NOW(), updated_at = NOW()
		WHERE id = $1 AND status = 'processing'
	`, refund.ID, stripeRefundID)
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return nil, apperrors.ErrConflict.WithDetails("Refund was completed by another request")
	}
	if moveMoney != nil {
		if err := moveMoney(tx); err != nil {
			return nil, err
		}
	}
	if err := s.markOrderRefundedIfFullTx(ctx, tx, refund.OrderID); err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	return s.getRefundByID(ctx, refund.ID)
}

// markOrderRefundedIfFullTx flags the order refunded once every ordered
// unit has a completed refund (amount comparisons are unreliable because
// of delivery fees and rounding).
func (s *RefundService) markOrderRefundedIfFullTx(ctx context.Context, tx *sql.Tx, orderID int) error {
	_, err := tx.ExecContext(ctx, `
		UPDATE orders SET status = 'refunded', updated_at = NOW()
		WHERE id = $1 AND NOT EXISTS (
			SELECT 1 FROM order_items oi
			WHERE oi.order_id = $1 AND oi.quantity > COALESCE((
				SELECT SUM(ri.quantity) FROM refund_items ri JOIN refunds r ON r.id = ri.refund_id
				WHERE r.order_id = $1 AND r.status = 'completed' AND ri.product_id = oi.product_id), 0)
		)
	`, orderID)
	if err != nil {
		return apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	return nil
}

// ApproveRefund approves a pending refund on the vendor's order and
// settles it (see settle).
func (s *RefundService) ApproveRefund(ctx context.Context, vendorID, refundID int, notes string) (*Refund, error) {
	refund, err := s.transitionRefund(ctx, refundID, vendorID, []RefundStatus{RefundStatusPending}, RefundStatusProcessing, notes, nil)
	if err != nil {
		return nil, err
	}
	refund, err = s.settle(ctx, refund)
	if err != nil {
		return nil, err
	}
	s.logger.LogRefund("approved", refund.ID, refund.OrderID, refund.Amount, string(refund.Reason))
	return refund, nil
}

// RejectRefund rejects a pending refund on the vendor's order.
func (s *RefundService) RejectRefund(ctx context.Context, vendorID, refundID int, reason string) (*Refund, error) {
	refund, err := s.transitionRefund(ctx, refundID, vendorID, []RefundStatus{RefundStatusPending}, RefundStatusRejected, reason, nil)
	if err != nil {
		return nil, err
	}
	s.logger.LogRefund("rejected", refund.ID, refund.OrderID, refund.Amount, reason)
	return refund, nil
}

// AdminResolveRefund lets an admin decide a dispute: approve a pending
// refund or one the vendor rejected, or reject a pending one.
func (s *RefundService) AdminResolveRefund(ctx context.Context, refundID int, status RefundStatus, notes string, processedBy int) (*Refund, error) {
	var refund *Refund
	var err error
	switch status {
	case RefundStatusRejected:
		refund, err = s.transitionRefund(ctx, refundID, 0, []RefundStatus{RefundStatusPending}, RefundStatusRejected, notes, &processedBy)
	case RefundStatusApproved:
		if err := s.checkStillRefundable(ctx, refundID); err != nil {
			return nil, err
		}
		refund, err = s.transitionRefund(ctx, refundID, 0, []RefundStatus{RefundStatusPending, RefundStatusRejected}, RefundStatusProcessing, notes, &processedBy)
		if err == nil {
			refund, err = s.settle(ctx, refund)
		}
	default:
		return nil, apperrors.BadRequestf("Invalid status: %s", status)
	}
	if err != nil {
		return nil, err
	}
	s.logger.LogRefund("admin_resolved", refund.ID, refund.OrderID, refund.Amount, string(refund.Reason))
	return refund, nil
}

// checkStillRefundable refuses a refund whose units were refunded by another one
// in the meantime: a rejected refund does not hold its units.
func (s *RefundService) checkStillRefundable(ctx context.Context, refundID int) error {
	var tooMuch bool
	err := s.db.QueryRowContext(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM refund_items mine
			JOIN refunds r ON r.id = mine.refund_id
			JOIN order_items oi ON oi.order_id = r.order_id AND oi.product_id = mine.product_id
			CROSS JOIN LATERAL (
				SELECT COALESCE(SUM(ri.quantity), 0) AS units, COALESCE(SUM(ri.total_price), 0) AS amount
				FROM refund_items ri JOIN refunds o ON o.id = ri.refund_id
				WHERE o.order_id = r.order_id AND o.id <> r.id AND ri.product_id = mine.product_id
				  AND o.status IN ('pending', 'approved', 'processing', 'completed')
			) others
			WHERE r.id = $1
			  AND (others.units + mine.quantity > oi.quantity
			       OR others.amount + mine.total_price > ROUND(oi.unit_price * oi.quantity * (1 + COALESCE(oi.vat_rate, 20) / 100), 2))
		)
	`, refundID).Scan(&tooMuch)
	if err != nil {
		return apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	if tooMuch {
		return apperrors.ErrConflict.WithDetails("Other refunds of this order leave less than this one asks for; the buyer has to request a new one")
	}
	return nil
}

// ProcessRefund (admin) finishes an approved refund: it retries the Stripe
// refund, or, when stripeRefundID is given, records a refund an admin made
// in the Stripe dashboard. A refund left in 'processing' by a crash can be
// retried too; the idempotency key makes the Stripe call safe to repeat.
// Already-completed refunds are a no-op.
func (s *RefundService) ProcessRefund(ctx context.Context, refundID int, stripeRefundID string) error {
	refund, err := s.transitionRefund(ctx, refundID, 0, []RefundStatus{RefundStatusApproved, RefundStatusProcessing}, RefundStatusProcessing, "", nil)
	if err != nil {
		if current, getErr := s.getRefundByID(ctx, refundID); getErr == nil && current.Status == RefundStatusCompleted {
			return nil
		}
		return err
	}
	if stripeRefundID != "" {
		_, err = s.complete(ctx, refund, stripeRefundID, nil)
	} else {
		_, err = s.settle(ctx, refund)
	}
	if err != nil {
		return err
	}
	s.logger.LogRefund("processed", refund.ID, refund.OrderID, refund.Amount, string(refund.Reason))
	return nil
}

// Helper: Get refund by ID
func (s *RefundService) getRefundByID(ctx context.Context, refundID int) (*Refund, error) {
	var refund Refund
	err := s.db.QueryRowContext(ctx, `
		SELECT id, refund_number, order_id, user_id, vendor_id, status, reason,
		       COALESCE(description, ''), amount, COALESCE(stripe_refund_id, ''), COALESCE(admin_notes, ''),
		       processed_by, processed_at, created_at, updated_at
		FROM refunds WHERE id = $1
	`, refundID).Scan(
		&refund.ID, &refund.RefundNumber, &refund.OrderID, &refund.UserID,
		&refund.VendorID, &refund.Status, &refund.Reason, &refund.Description,
		&refund.Amount, &refund.StripeRefundID, &refund.AdminNotes,
		&refund.ProcessedBy, &refund.ProcessedAt, &refund.CreatedAt, &refund.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, apperrors.NotFoundf("Refund", refundID)
	}
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}

	// Load items
	rows, err := s.db.QueryContext(ctx, `
		SELECT ri.id, ri.refund_id, ri.product_id, ri.quantity, ri.unit_price, ri.total_price,
		       p.name, COALESCE(p.sku, ''), COALESCE(p.image_url, '')
		FROM refund_items ri
		JOIN products p ON ri.product_id = p.id
		WHERE ri.refund_id = $1
	`, refundID)
	if err != nil {
		return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
	}
	defer rows.Close()

	for rows.Next() {
		var item RefundItem
		var pName, pSKU, pImage string
		err := rows.Scan(
			&item.ID, &item.RefundID, &item.ProductID, &item.Quantity,
			&item.UnitPrice, &item.TotalPrice, &pName, &pSKU, &pImage,
		)
		if err != nil {
			return nil, apperrors.Wrap(err, apperrors.ErrDatabase)
		}
		item.Product = &Product{ID: item.ProductID, Name: pName, SKU: pSKU, ImageURL: pImage}
		refund.Items = append(refund.Items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return &refund, nil
}
