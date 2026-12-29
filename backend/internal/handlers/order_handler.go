package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/buyinggroup/platform/internal/payments"
	"github.com/go-chi/chi/v5"
)

// orderUseCases is the part of core.OrderService the order endpoints use.
// Declared here, at the consumer, so handler tests can use a fake.
type orderUseCases interface {
	CreateOrderFromCart(ctx context.Context, userID int, req core.CheckoutRequest) (*core.Order, error)
	CreateOrderFromItemList(ctx context.Context, userID, vendorID int, items []core.SimpleItem) (*core.Order, error)
	GetOrder(ctx context.Context, userID, orderID int) (*core.Order, error)
	GetOrderAdmin(ctx context.Context, orderID int) (*core.Order, error)
	ListUserOrders(ctx context.Context, userID, limit int) ([]core.Order, error)
	ListAllOrders(ctx context.Context, status string, limit int) ([]core.Order, error)
	CancelOrder(ctx context.Context, userID, orderID int) error
	CancelOrderAdmin(ctx context.Context, orderID int) error
	CompleteDelivery(ctx context.Context, in core.DeliveryCompletion) error
	StartCardCheckout(ctx context.Context, userID, orderID int, sessions core.CheckoutSessions) (string, error)
	UpdateOrderStatusAdmin(ctx context.Context, orderID int, newStatus string) error
	AssignDriver(ctx context.Context, orderID, driverID int) error
}

type OrderHandler struct {
	orderService        orderUseCases
	notificationService adminNotifier
	stripeService       *payments.StripeService
	hub                 adminBroadcaster
}

func NewOrderHandler(orderService orderUseCases, notificationService adminNotifier, stripeService *payments.StripeService, hub adminBroadcaster) *OrderHandler {
	return &OrderHandler{
		orderService:        orderService,
		notificationService: notificationService,
		stripeService:       stripeService,
		hub:                 hub,
	}
}

// CreateOrder creates a new order from cart for a specific vendor
func (h *OrderHandler) CreateOrder(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)

	var req core.CheckoutRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if req.VendorID == 0 {
		respondError(w, http.StatusBadRequest, "vendor_id is required")
		return
	}

	validPaymentMethods := map[string]bool{"credit_line": true, "card": true}
	if req.PaymentMethod == "" {
		req.PaymentMethod = "credit_line"
	} else if !validPaymentMethods[req.PaymentMethod] {
		respondError(w, http.StatusBadRequest, "Invalid payment method. Allowed: credit_line, card")
		return
	}

	if req.DeliveryMethod == "" {
		req.DeliveryMethod = "delivery"
	}

	order, err := h.orderService.CreateOrderFromCart(r.Context(), userID, req)
	if err != nil {
		respondCheckoutError(w, r, err)
		return
	}

	// Broadcast to admins

	if h.hub != nil {

		h.hub.BroadcastToAdmins(map[string]interface{}{

			"type": "admin_event",

			"event": "new_order",

			"data": map[string]interface{}{

				"order_id": order.ID,

				"order_number": order.OrderNumber,

				"amount": order.TotalAmount,

				"vendor_id": order.VendorID,

				"timestamp": time.Now(),
			},
		})

	}

	// High-value order notification

	if order.TotalAmount >= 5000 {

		h.notificationService.NotifyAdmins(

			"high_value_order",

			"🚨 High-Value Order Placed",

			fmt.Sprintf("Order %s for £%.2f requires attention.", order.OrderNumber, order.TotalAmount),

			fmt.Sprintf("/admin/orders/%d", order.ID),
		)

	}

	respondJSON(w, http.StatusCreated, order)
}

// QuickOrder handles one-tap ordering
func (h *OrderHandler) QuickOrder(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)

	var req struct {
		VendorID int `json:"vendor_id"`
		Items    []struct {
			ProductID int `json:"product_id"`
			Quantity  int `json:"quantity"`
		} `json:"items"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if req.VendorID == 0 {
		respondError(w, http.StatusBadRequest, "vendor_id is required")
		return
	}
	if len(req.Items) == 0 {
		respondError(w, http.StatusBadRequest, "items are required")
		return
	}

	// Map items
	var simpleItems []core.SimpleItem
	for _, item := range req.Items {
		simpleItems = append(simpleItems, core.SimpleItem{
			ProductID: item.ProductID,
			Quantity:  item.Quantity,
		})
	}

	order, err := h.orderService.CreateOrderFromItemList(r.Context(), userID, req.VendorID, simpleItems)
	if err != nil {
		respondCheckoutError(w, r, err)
		return
	}

	respondJSON(w, http.StatusCreated, order)
}

// CreateCheckoutSession returns the Stripe Checkout URL for one of the
// buyer's unpaid card orders, reusing the open session if there is one.
func (h *OrderHandler) CreateCheckoutSession(w http.ResponseWriter, r *http.Request) {
	if h.stripeService == nil || !h.stripeService.IsEnabled() {
		respondError(w, http.StatusServiceUnavailable, "Online payments are not enabled")
		return
	}

	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}

	url, err := h.orderService.StartCardCheckout(r.Context(), GetUserID(r), orderID, stripeCheckoutSessions{h.stripeService})
	switch {
	case errors.Is(err, core.ErrOrderNotFound):
		respondError(w, http.StatusNotFound, "Order not found")
		return
	case errors.Is(err, core.ErrOrderAlreadyPaid), errors.Is(err, core.ErrOrderCancelled),
		errors.Is(err, core.ErrNotCardOrder), errors.Is(err, core.ErrCheckoutExpired):
		respondError(w, http.StatusConflict, err.Error())
		return
	case err != nil:
		logger.FromContext(r.Context()).Error("start card checkout failed", "order_id", orderID, "error", err)
		respondError(w, http.StatusBadGateway, "Payment initialization failed, please try again")
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"checkout_url": url})
}

// ListMyOrders returns the current user's orders
func (h *OrderHandler) ListMyOrders(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit <= 0 {
		limit = 50
	}

	orders, err := h.orderService.ListUserOrders(r.Context(), userID, limit)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list orders")
		return
	}

	respondJSON(w, http.StatusOK, orders)
}

// GetOrder returns a specific order
func (h *OrderHandler) GetOrder(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}

	// Check if user is admin
	isAdmin := GetIsAdmin(r)

	var order *core.Order

	if isAdmin {
		order, err = h.orderService.GetOrderAdmin(r.Context(), orderID)
	} else {
		order, err = h.orderService.GetOrder(r.Context(), userID, orderID)
	}

	if err != nil {
		// Someone else's order is reported as not found, not forbidden, so
		// the endpoint cannot be used to probe which order IDs exist.
		if errors.Is(err, core.ErrOrderNotFound) || errors.Is(err, core.ErrUnauthorized) {
			respondError(w, http.StatusNotFound, "Order not found")
		} else {
			logger.FromContext(r.Context()).Error("get order failed", "order_id", orderID, "error", err)
			respondError(w, http.StatusInternalServerError, "Failed to get order")
		}
		return
	}

	respondJSON(w, http.StatusOK, order)
}

// CancelOrder cancels an order
func (h *OrderHandler) CancelOrder(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}

	if err := h.orderService.CancelOrder(r.Context(), userID, orderID); err != nil {
		respondCancelError(w, r, err)
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Order cancelled"})
}

// VerifyDelivery verifies delivery OTP
func (h *OrderHandler) VerifyDelivery(w http.ResponseWriter, r *http.Request) {
	user := GetUserFromContext(r.Context())
	if user == nil {
		respondError(w, http.StatusUnauthorized, "Unauthorized")
		return
	}

	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}

	var req struct {
		OTP string `json:"otp"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if err := h.orderService.CompleteDelivery(r.Context(), core.DeliveryCompletion{
		OrderID: orderID, OTP: req.OTP, ActorID: user.ID, IsAdmin: user.IsAdmin,
	}); err != nil {
		respondDeliveryError(w, r, err)
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"status": "success"})
}

// AdminListOrders returns all orders (admin only)
func (h *OrderHandler) AdminListOrders(w http.ResponseWriter, r *http.Request) {
	status := r.URL.Query().Get("status")
	limit, _ := GetPaginationParams(r)

	orders, err := h.orderService.ListAllOrders(r.Context(), status, limit)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to list orders")
		return
	}

	respondJSON(w, http.StatusOK, orders)
}

// AssignDriver assigns a driver to an order (admin action)
func (h *OrderHandler) AssignDriver(w http.ResponseWriter, r *http.Request) {
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}

	var req struct {
		DriverID int `json:"driver_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if req.DriverID == 0 {
		respondError(w, http.StatusBadRequest, "driver_id is required")
		return
	}

	err = h.orderService.AssignDriver(r.Context(), orderID, req.DriverID)
	if err != nil {
		respondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Driver assigned successfully"})
}

// AdminCancelOrder cancels an order (admin action)
func (h *OrderHandler) AdminCancelOrder(w http.ResponseWriter, r *http.Request) {
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}

	if err := h.orderService.CancelOrderAdmin(r.Context(), orderID); err != nil {
		respondCancelError(w, r, err)
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Order cancelled successfully"})
}

// AdminUpdateOrderStatus updates order status (admin action)
func (h *OrderHandler) AdminUpdateOrderStatus(w http.ResponseWriter, r *http.Request) {
	orderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid order ID")
		return
	}

	var req struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if err := h.orderService.UpdateOrderStatusAdmin(r.Context(), orderID, req.Status); err != nil {
		respondStatusUpdateError(w, r, err)
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"message": "Order status updated successfully"})
}

// respondCheckoutError shows the buyer why an order was refused (stock,
// credit, minimum value...) and hides internal failures behind a 500.
func respondCheckoutError(w http.ResponseWriter, r *http.Request, err error) {
	if core.IsCheckoutRejection(err) {
		respondError(w, http.StatusUnprocessableEntity, err.Error())
		return
	}
	logger.FromContext(r.Context()).Error("order creation failed", "error", err)
	respondError(w, http.StatusInternalServerError, "Failed to create order")
}

func respondCancelError(w http.ResponseWriter, r *http.Request, err error) {
	switch {
	case errors.Is(err, core.ErrOrderNotFound):
		respondError(w, http.StatusNotFound, "Order not found")
	case errors.Is(err, core.ErrOrderCancelled), errors.Is(err, core.ErrOrderNotCancellable), errors.Is(err, core.ErrOrderAlreadyPaid):
		respondError(w, http.StatusConflict, err.Error())
	default:
		logger.FromContext(r.Context()).Error("cancel order failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to cancel order")
	}
}

func respondStatusUpdateError(w http.ResponseWriter, r *http.Request, err error) {
	switch {
	case errors.Is(err, core.ErrOrderNotFound):
		respondError(w, http.StatusNotFound, "Order not found")
	case errors.Is(err, core.ErrInvalidStatusTransition), errors.Is(err, core.ErrUseDeliveryConfirmation),
		errors.Is(err, core.ErrOrderAlreadyPaid), errors.Is(err, core.ErrOrderCancelled), errors.Is(err, core.ErrOrderNotPaid):
		respondError(w, http.StatusConflict, err.Error())
	default:
		logger.FromContext(r.Context()).Error("order status update failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to update order status")
	}
}
