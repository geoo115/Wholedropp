package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/buyinggroup/platform/internal/core"
	"github.com/go-chi/chi/v5"
)

// fakeOrders implements orderUseCases; methods a test does not set panic
// via the nil embedded interface, which flags unexpected calls.
type fakeOrders struct {
	orderUseCases
	create   func(core.CheckoutRequest) (*core.Order, error)
	get      func(userID, orderID int) (*core.Order, error)
	complete func(core.DeliveryCompletion) error
}

func (f *fakeOrders) CreateOrderFromCart(_ context.Context, _ int, req core.CheckoutRequest) (*core.Order, error) {
	return f.create(req)
}
func (f *fakeOrders) GetOrder(_ context.Context, userID, orderID int) (*core.Order, error) {
	return f.get(userID, orderID)
}
func (f *fakeOrders) CompleteDelivery(_ context.Context, in core.DeliveryCompletion) error {
	return f.complete(in)
}

type nopNotifier struct{}

func (nopNotifier) NotifyAdmins(string, string, string, string) error { return nil }

type nopBroadcaster struct{}

func (nopBroadcaster) BroadcastToAdmins(interface{}) {}

func asUser(req *http.Request, id int, admin bool) *http.Request {
	return req.WithContext(context.WithValue(req.Context(), UserContextKey, &core.User{ID: id, IsAdmin: admin}))
}

func withURLParam(req *http.Request, key, value string) *http.Request {
	rctx := chi.NewRouteContext()
	rctx.URLParams.Add(key, value)
	return req.WithContext(context.WithValue(req.Context(), chi.RouteCtxKey, rctx))
}

func decodeError(t *testing.T, rec *httptest.ResponseRecorder) string {
	t.Helper()
	var resp Response
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil || resp.Error == nil {
		t.Fatalf("not an error response: %v", err)
	}
	return resp.Error.Message
}

func TestCreateOrder_ErrorMapping(t *testing.T) {
	cases := []struct {
		name       string
		err        error
		wantStatus int
		wantInBody string
		notInBody  string
	}{
		{"business rejection is shown to the buyer", fmt.Errorf("%w for product 9", core.ErrInsufficientStock), http.StatusUnprocessableEntity, "insufficient stock", ""},
		{"credit refusal", fmt.Errorf("%w: limit reached", core.ErrInsufficientCredit), http.StatusUnprocessableEntity, "insufficient credit", ""},
		{"internal error is hidden", errors.New(`pq: duplicate key value violates unique constraint "orders_pkey"`), http.StatusInternalServerError, "Failed to create order", "pq:"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			h := NewOrderHandler(&fakeOrders{create: func(core.CheckoutRequest) (*core.Order, error) { return nil, c.err }}, nopNotifier{}, nil, nopBroadcaster{})
			req := asUser(httptest.NewRequest(http.MethodPost, "/orders", strings.NewReader(`{"vendor_id":3,"payment_method":"credit_line"}`)), 7, false)
			rec := httptest.NewRecorder()
			h.CreateOrder(rec, req)

			if rec.Code != c.wantStatus {
				t.Fatalf("status = %d, want %d", rec.Code, c.wantStatus)
			}
			msg := decodeError(t, rec)
			if !strings.Contains(msg, c.wantInBody) || (c.notInBody != "" && strings.Contains(msg, c.notInBody)) {
				t.Fatalf("message %q: want to contain %q and not %q", msg, c.wantInBody, c.notInBody)
			}
		})
	}
}

func TestCreateOrder_RejectsUnsupportedPaymentMethod(t *testing.T) {
	called := false
	h := NewOrderHandler(&fakeOrders{create: func(core.CheckoutRequest) (*core.Order, error) { called = true; return nil, nil }}, nopNotifier{}, nil, nopBroadcaster{})
	req := asUser(httptest.NewRequest(http.MethodPost, "/orders", strings.NewReader(`{"vendor_id":3,"payment_method":"mpesa"}`)), 7, false)
	rec := httptest.NewRecorder()
	h.CreateOrder(rec, req)
	if rec.Code != http.StatusBadRequest || called {
		t.Fatalf("status = %d, service called = %v; want 400 and not called", rec.Code, called)
	}
}

// Another buyer's order must look exactly like a missing one.
func TestGetOrder_OtherUsersOrderIsNotFound(t *testing.T) {
	h := NewOrderHandler(&fakeOrders{get: func(int, int) (*core.Order, error) { return nil, core.ErrUnauthorized }}, nopNotifier{}, nil, nopBroadcaster{})
	req := withURLParam(asUser(httptest.NewRequest(http.MethodGet, "/orders/5", nil), 7, false), "id", "5")
	rec := httptest.NewRecorder()
	h.GetOrder(rec, req)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", rec.Code)
	}
}

func TestVerifyDelivery_ErrorMapping(t *testing.T) {
	for err, want := range map[error]int{
		core.ErrOrderNotDeliverable: http.StatusConflict,
		core.ErrInvalidOTP:          http.StatusBadRequest,
		core.ErrUnauthorized:        http.StatusForbidden,
		core.ErrOrderNotFound:       http.StatusNotFound,
		errors.New("db down"):       http.StatusInternalServerError,
	} {
		var got core.DeliveryCompletion
		h := NewOrderHandler(&fakeOrders{complete: func(in core.DeliveryCompletion) error { got = in; return err }}, nopNotifier{}, nil, nopBroadcaster{})
		req := withURLParam(asUser(httptest.NewRequest(http.MethodPost, "/orders/5/verify-delivery", strings.NewReader(`{"otp":"123456"}`)), 7, false), "id", "5")
		rec := httptest.NewRecorder()
		h.VerifyDelivery(rec, req)
		if rec.Code != want {
			t.Errorf("%v: status = %d, want %d", err, rec.Code, want)
		}
		if got.OrderID != 5 || got.OTP != "123456" || got.ActorID != 7 || got.IsAdmin {
			t.Errorf("service got %+v, want order 5, OTP, actor 7, not admin", got)
		}
	}
}
