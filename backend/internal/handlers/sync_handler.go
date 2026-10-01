package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/logger"
)

// orderSyncer places offline-queued orders.
type orderSyncer interface {
	CreateOrderFromSync(ctx context.Context, userID int, in core.OfflineOrder) (*core.Order, bool, error)
}

// SyncHandler handles offline order synchronization
type SyncHandler struct {
	orders orderSyncer
}

// NewSyncHandler creates a new sync handler
func NewSyncHandler(orders orderSyncer) *SyncHandler {
	return &SyncHandler{orders: orders}
}

// OfflineOrderPayload represents an order queued offline
type OfflineOrderPayload struct {
	ClientOrderID   string                 `json:"clientOrderId"`
	VendorID        int                    `json:"vendorId"`
	Items           []OfflineOrderItem     `json:"items"`
	DeliveryAddress OfflineDeliveryAddress `json:"deliveryAddress"`
	PaymentMethod   string                 `json:"paymentMethod"`
	DeliveryMethod  string                 `json:"deliveryMethod"`
	Notes           string                 `json:"notes"`
}

// OfflineOrderItem represents an item in an offline order
type OfflineOrderItem struct {
	ProductID int     `json:"productId"`
	Quantity  int     `json:"quantity"`
	UnitPrice float64 `json:"unitPrice"`
}

// OfflineDeliveryAddress represents delivery address from offline order
type OfflineDeliveryAddress struct {
	ID           *int   `json:"id,omitempty"`
	AddressLine1 string `json:"addressLine1"`
	AddressLine2 string `json:"addressLine2"`
	City         string `json:"city"`
	Postcode     string `json:"postcode"`
	Phone        string `json:"phone"`
}

// SyncRequest represents the batch sync request
type SyncRequest struct {
	Orders []OfflineOrderPayload `json:"orders"`
}

// SyncResult represents the result of syncing a single order
type SyncResult struct {
	ClientOrderID string `json:"clientOrderId"`
	OrderID       *int   `json:"orderId,omitempty"`
	Status        string `json:"status"` // "created", "duplicate", "failed"
	Error         string `json:"error,omitempty"`
}

// SyncResponse represents the batch sync response
type SyncResponse struct {
	Synced []SyncResult `json:"synced"`
	Failed []SyncResult `json:"failed"`
}

// SyncOrders handles POST /api/orders/sync
func (h *SyncHandler) SyncOrders(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	userID := GetUserID(r)
	if userID == 0 {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	var req SyncRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	response := SyncResponse{
		Synced: []SyncResult{},
		Failed: []SyncResult{},
	}

	for _, orderPayload := range req.Orders {
		result := h.syncSingleOrder(r.Context(), userID, orderPayload)
		if result.Status == "created" {
			response.Synced = append(response.Synced, result)
		} else {
			response.Failed = append(response.Failed, result)
		}
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *SyncHandler) syncSingleOrder(ctx context.Context, userID int, payload OfflineOrderPayload) SyncResult {
	result := SyncResult{ClientOrderID: payload.ClientOrderID}
	fail := func(msg string) SyncResult {
		result.Status = "failed"
		result.Error = msg
		return result
	}

	if strings.TrimSpace(payload.ClientOrderID) == "" {
		return fail("clientOrderId is required")
	}
	if payload.VendorID == 0 || len(payload.Items) == 0 {
		return fail("vendorId and at least one item are required")
	}

	address := joinNonEmpty(", ",
		payload.DeliveryAddress.AddressLine1, payload.DeliveryAddress.AddressLine2,
		payload.DeliveryAddress.City, payload.DeliveryAddress.Postcode)
	if address == "" {
		return fail("delivery address is required")
	}

	in := core.OfflineOrder{
		ClientOrderID: payload.ClientOrderID,
		AddressID:     payload.DeliveryAddress.ID,
		Checkout: core.CheckoutRequest{
			VendorID:        payload.VendorID,
			PaymentMethod:   defaultString(payload.PaymentMethod, "credit_line"),
			DeliveryMethod:  defaultString(payload.DeliveryMethod, "delivery"),
			DeliveryAddress: address,
			DeliveryNotes:   payload.Notes,
		},
	}
	for _, item := range payload.Items {
		// Client prices are ignored: the service prices from the catalogue.
		in.Items = append(in.Items, core.SimpleItem{ProductID: item.ProductID, Quantity: item.Quantity})
	}

	order, duplicate, err := h.orders.CreateOrderFromSync(ctx, userID, in)
	switch {
	case err != nil && core.IsCheckoutRejection(err):
		return fail(err.Error())
	case err != nil:
		logger.FromContext(ctx).Error("offline order sync failed", "client_order_id", payload.ClientOrderID, "error", err)
		return fail("internal error, will retry")
	case duplicate:
		result.Status = "duplicate"
		result.Error = "Order already synced"
	default:
		result.Status = "created"
	}
	result.OrderID = &order.ID
	return result
}

func joinNonEmpty(sep string, parts ...string) string {
	kept := parts[:0]
	for _, p := range parts {
		if p = strings.TrimSpace(p); p != "" {
			kept = append(kept, p)
		}
	}
	return strings.Join(kept, sep)
}

func defaultString(v, def string) string {
	if v == "" {
		return def
	}
	return v
}
