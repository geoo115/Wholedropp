package core

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
)

// Card payment lifecycle.
//
// A card order reserves stock when it is created and keeps the buyer's
// cart until Stripe confirms the payment. From there it can only end in
// one of three ways, each applied at most once:
//
//	paid       checkout.session.completed / payment_intent.succeeded
//	expired    checkout.session.expired, or the abandoned-order sweep
//	cancelled  the buyer or an admin cancels before paying
//
// payment_intent.payment_failed is NOT terminal: Checkout lets the buyer
// retry another card on the same session, so a failed attempt only
// records payment_status = 'failed' and keeps the stock reserved.

const (
	// CheckoutSessionTTL is how long a Stripe Checkout page stays payable
	// (30 minutes is Stripe's minimum).
	CheckoutSessionTTL = 30 * time.Minute
	// cardPaymentWindow: no new Checkout Session is opened for an order
	// older than this, so no session can outlive abandonedCardOrderAge.
	cardPaymentWindow = 90 * time.Minute
	// abandonedCardOrderAge: unpaid card orders older than this are
	// cancelled and their stock released by ExpireAbandonedCardOrders.
	abandonedCardOrderAge = 2 * time.Hour
)

var (
	ErrOrderAlreadyPaid    = errors.New("order is already paid; request a refund instead")
	ErrOrderCancelled      = errors.New("order was cancelled")
	ErrOrderNotCancellable = errors.New("order cannot be cancelled in its current status")
	ErrNotCardOrder        = errors.New("order is not paid by card")
	ErrCheckoutExpired     = errors.New("payment window for this order has closed; please place the order again")
	// ErrPaidAfterCancel: Stripe captured money for an order that had
	// already been cancelled. The payment is recorded; it needs a refund.
	ErrPaidAfterCancel = errors.New("payment captured for a cancelled order")
)

// CheckoutSessions opens and looks up hosted payment pages (Stripe Checkout).
type CheckoutSessions interface {
	// Create opens a payment page for order and returns its ID and URL.
	Create(ctx context.Context, order *Order, expiresAt time.Time) (id, url string, err error)
	// Lookup returns the page's URL and whether the buyer can still pay on it.
	Lookup(ctx context.Context, id string) (url string, open bool, err error)
}

// StartCardCheckout returns a payment URL for the buyer's unpaid card
// order. Repeated clicks get the same open session instead of a second
// payable one: the order row is locked while the session is created, so
// concurrent requests for the same order queue behind each other.
func (s *OrderService) StartCardCheckout(ctx context.Context, userID, orderID int, sessions CheckoutSessions) (string, error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return "", err
	}
	defer tx.Rollback()

	var order Order
	var sessionID sql.NullString
	err = tx.QueryRowContext(ctx, `
		SELECT id, order_number, user_id, total_amount, COALESCE(payment_method, ''), COALESCE(payment_status, 'pending'),
		       status, created_at, stripe_checkout_session_id
		FROM orders WHERE id = $1 AND user_id = $2
		FOR UPDATE
	`, orderID, userID).Scan(&order.ID, &order.OrderNumber, &order.UserID, &order.TotalAmount, &order.PaymentMethod,
		&order.PaymentStatus, &order.Status, &order.CreatedAt, &sessionID)
	if err == sql.ErrNoRows {
		return "", ErrOrderNotFound
	}
	if err != nil {
		return "", err
	}

	switch {
	case order.PaymentMethod != "card":
		return "", ErrNotCardOrder
	case order.PaymentStatus == "paid":
		return "", ErrOrderAlreadyPaid
	case order.Status == "cancelled":
		return "", ErrOrderCancelled
	}

	if sessionID.Valid {
		url, open, err := sessions.Lookup(ctx, sessionID.String)
		if err != nil {
			return "", err
		}
		if open {
			return url, tx.Commit()
		}
	}
	if time.Since(order.CreatedAt) > cardPaymentWindow {
		return "", ErrCheckoutExpired
	}

	id, url, err := sessions.Create(ctx, &order, time.Now().Add(CheckoutSessionTTL))
	if err != nil {
		return "", err
	}
	if _, err := tx.ExecContext(ctx, `UPDATE orders SET stripe_checkout_session_id = $1, updated_at = NOW() WHERE id = $2`, id, orderID); err != nil {
		return "", err
	}
	return url, tx.Commit()
}

// ConfirmCardPayment marks a card order paid after Stripe capture and
// clears the vendor's items from the buyer's cart (kept until now so an
// abandoned payment did not lose the cart). Safe to call repeatedly.
func (s *OrderService) ConfirmCardPayment(ctx context.Context, orderID int, paymentIntent string) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var userID, vendorID int
	var status, paymentStatus string
	err = tx.QueryRowContext(ctx, `
		SELECT user_id, vendor_id, status, COALESCE(payment_status, 'pending') FROM orders WHERE id = $1 FOR UPDATE
	`, orderID).Scan(&userID, &vendorID, &status, &paymentStatus)
	if err == sql.ErrNoRows {
		return ErrOrderNotFound
	}
	if err != nil {
		return err
	}
	if paymentStatus == "paid" {
		return nil // replay
	}

	if _, err := tx.ExecContext(ctx, `
		UPDATE orders SET payment_status = 'paid', stripe_payment_intent = $1, updated_at = NOW() WHERE id = $2
	`, paymentIntent, orderID); err != nil {
		return err
	}
	if status == "cancelled" {
		// Record the truth (money was taken) and surface it for a refund.
		if err := tx.Commit(); err != nil {
			return err
		}
		return fmt.Errorf("%w: order %d, payment intent %s", ErrPaidAfterCancel, orderID, paymentIntent)
	}
	// Only the lines that were ordered: a quick order did not come from the cart.
	if _, err := tx.ExecContext(ctx, `
		DELETE FROM cart_items ci USING order_items oi
		WHERE ci.cart_id IN (SELECT id FROM carts WHERE user_id = $1) AND ci.vendor_id = $2
		  AND oi.order_id = $3 AND oi.product_id = ci.product_id AND oi.quantity = ci.quantity
		  AND oi.variant_id IS NOT DISTINCT FROM ci.variant_id
	`, userID, vendorID, orderID); err != nil {
		return err
	}
	return tx.Commit()
}

// MarkCardPaymentAttemptFailed records a declined attempt. The order stays
// open (and its stock reserved): the buyer can retry on the same session.
func (s *OrderService) MarkCardPaymentAttemptFailed(ctx context.Context, orderID int) error {
	_, err := s.db.ExecContext(ctx, `
		UPDATE orders SET payment_status = 'failed', updated_at = NOW()
		WHERE id = $1 AND payment_method = 'card' AND payment_status IN ('pending', 'failed') AND status <> 'cancelled'
	`, orderID)
	return err
}

// ExpireCardCheckout releases an unpaid card order whose Checkout Session
// expired. Paid or already-cancelled orders are left untouched, and so is one
// whose buyer has opened a newer session since. An empty sessionID stands for
// whatever session the order has.
func (s *OrderService) ExpireCardCheckout(ctx context.Context, orderID int, sessionID string) error {
	err := s.cancelOrder(ctx, orderID, "Card checkout expired", "expired", func(o lockedOrder) error {
		if o.PaymentMethod != "card" || o.PaymentStatus == "paid" {
			return errNothingToDo
		}
		if sessionID != "" && o.SessionID != "" && sessionID != o.SessionID {
			return errNothingToDo // the buyer can still pay on the newer one
		}
		return nil
	})
	if errors.Is(err, errNothingToDo) || errors.Is(err, ErrOrderCancelled) {
		return nil
	}
	return err
}

// ExpireAbandonedCardOrders cancels unpaid card orders older than
// abandonedCardOrderAge, e.g. when the buyer closed the tab before
// reaching Stripe. Each order is re-checked under a row lock, so running
// it on several replicas at once is safe.
func (s *OrderService) ExpireAbandonedCardOrders(ctx context.Context) (int, error) {
	ids, err := queryIDs(ctx, s.db, `
		SELECT id FROM orders
		WHERE payment_method = 'card' AND status = 'pending'
		  AND COALESCE(payment_status, 'pending') IN ('pending', 'failed')
		  AND created_at < NOW() - make_interval(secs => $1)
		ORDER BY id LIMIT 200
	`, abandonedCardOrderAge.Seconds())
	if err != nil {
		return 0, err
	}

	expired := 0
	for _, id := range ids {
		if err := s.ExpireCardCheckout(ctx, id, ""); err != nil {
			return expired, fmt.Errorf("expire order %d: %w", id, err)
		}
		expired++
	}
	return expired, nil
}

// CancelOrder lets a buyer cancel their own order before it is prepared.
// Paid card orders go through the refund flow instead.
func (s *OrderService) CancelOrder(ctx context.Context, userID int, orderID int) error {
	return s.cancelOrder(ctx, orderID, "Order cancelled", "", func(o lockedOrder) error {
		switch {
		case o.UserID != userID:
			return ErrOrderNotFound
		case o.Status != "pending" && o.Status != "confirmed":
			return ErrOrderNotCancellable
		case o.PaymentMethod == "card" && o.PaymentStatus == "paid":
			return ErrOrderAlreadyPaid
		}
		return nil
	})
}

// CancelOrderAdmin cancels any undelivered order. Money already captured
// by card is returned through the refund/dispute flow, not here.
func (s *OrderService) CancelOrderAdmin(ctx context.Context, orderID int) error {
	return s.cancelOrder(ctx, orderID, "Order cancelled by admin", "", func(o lockedOrder) error {
		switch {
		case o.Status == "delivered" || o.Status == "completed" || o.Status == "refunded":
			return ErrOrderNotCancellable
		case o.PaymentMethod == "card" && o.PaymentStatus == "paid":
			return ErrOrderAlreadyPaid
		}
		return nil
	})
}

type lockedOrder struct {
	UserID        int
	VendorID      int
	Status        string
	PaymentMethod string
	PaymentStatus string
	TotalAmount   float64
	SessionID     string // the newest Stripe Checkout Session
}

var errNothingToDo = errors.New("nothing to do")

// cancelOrder is the single cancellation path. Under a row lock it lets
// check veto the cancellation, then returns the order's reservations
// (stock, BNPL credit and its invoice) and marks it cancelled. Because a
// cancelled order is rejected up front, reservations are returned at
// most once however many cancellations race.
func (s *OrderService) cancelOrder(ctx context.Context, orderID int, reason, newPaymentStatus string, check func(lockedOrder) error) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var o lockedOrder
	err = tx.QueryRowContext(ctx, `
		SELECT user_id, vendor_id, status, COALESCE(payment_method, ''), COALESCE(payment_status, 'pending'), COALESCE(total_amount, 0),
		       COALESCE(stripe_checkout_session_id, '')
		FROM orders WHERE id = $1
		FOR UPDATE
	`, orderID).Scan(&o.UserID, &o.VendorID, &o.Status, &o.PaymentMethod, &o.PaymentStatus, &o.TotalAmount, &o.SessionID)
	if err == sql.ErrNoRows {
		return ErrOrderNotFound
	}
	if err != nil {
		return err
	}
	if o.Status == "cancelled" {
		return ErrOrderCancelled
	}
	if err := check(o); err != nil {
		return err
	}

	if o.PaymentMethod == "credit_line" {
		if err := s.creditService.ReleaseCredit(ctx, tx, o.UserID, o.TotalAmount, orderID, reason); err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx, `
			UPDATE invoices SET status = 'cancelled' WHERE order_id = $1 AND status IN ('pending', 'issued', 'overdue')
		`, orderID); err != nil {
			return err
		}
	}
	if err := s.restoreStockTx(ctx, tx, orderID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `
		UPDATE orders SET status = 'cancelled', payment_status = COALESCE(NULLIF($2, ''), payment_status), updated_at = NOW()
		WHERE id = $1
	`, orderID, newPaymentStatus); err != nil {
		return err
	}
	return tx.Commit()
}

// queryIDs runs a query returning one integer column and collects it.
// The rows are closed before returning, so callers can run further
// queries per ID without holding a second pooled connection.
func queryIDs(ctx context.Context, db *sql.DB, query string, args ...any) ([]int, error) {
	rows, err := db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var ids []int
	for rows.Next() {
		var id int
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, rows.Err()
}
