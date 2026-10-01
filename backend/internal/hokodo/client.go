package hokodo

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"

	"github.com/sony/gobreaker"
)

// Client handles all Hokodo API interactions
type Client struct {
	APIKey     string
	BaseURL    string
	HTTPClient *http.Client
	cb         *gobreaker.CircuitBreaker
}

// NewClient creates a new Hokodo API client
func NewClient(apiKey string, sandbox bool) *Client {
	baseURL := "https://api.hokodo.co"
	if sandbox {
		baseURL = "https://api-sandbox.hokodo.co"
	}

	st := gobreaker.Settings{
		Name:        "Hokodo",
		MaxRequests: 5,
		Interval:    60 * time.Second,
		Timeout:     30 * time.Second,
		ReadyToTrip: func(counts gobreaker.Counts) bool {
			return counts.ConsecutiveFailures > 5 || (counts.Requests >= 5 && float64(counts.TotalFailures)/float64(counts.Requests) > 0.5)
		},
	}

	return &Client{
		APIKey:  apiKey,
		BaseURL: baseURL,
		HTTPClient: &http.Client{
			Timeout: 30 * time.Second,
		},
		cb: gobreaker.NewCircuitBreaker(st),
	}
}

// Company represents a company to check for credit
type Company struct {
	Country            string `json:"country"`
	Name               string `json:"name"`
	RegistrationNumber string `json:"reg_number,omitempty"`
	Email              string `json:"email,omitempty"`
	Phone              string `json:"phone,omitempty"`
	Address            string `json:"address,omitempty"`
}

// CreditCheckRequest for checking credit eligibility
type CreditCheckRequest struct {
	Company Company `json:"company"`
}

// CreditCheckResponse from Hokodo
type CreditCheckResponse struct {
	ID           string  `json:"id"`
	Status       string  `json:"status"` // "accepted", "declined", "pending"
	CreditLimit  float64 `json:"credit_limit"`
	Currency     string  `json:"currency"`
	PaymentTerms int     `json:"payment_terms"` // days (e.g., 30, 60)
}

// DeferredPaymentRequest for creating a payment at checkout
type DeferredPaymentRequest struct {
	OrderID      string  `json:"order_id"`
	Amount       float64 `json:"amount"`
	Currency     string  `json:"currency"`
	CompanyID    string  `json:"company_id"`
	BuyerEmail   string  `json:"buyer_email"`
	PaymentTerms int     `json:"payment_terms"`
}

// DeferredPaymentResponse from Hokodo
type DeferredPaymentResponse struct {
	ID              string    `json:"id"`
	Status          string    `json:"status"` // "accepted", "declined", "pending"
	Amount          float64   `json:"amount"`
	DueDate         time.Time `json:"due_date"`
	PaymentURL      string    `json:"payment_url"`
	ProtectedAmount float64   `json:"protected_amount"` // What Hokodo pays you
}

// PaymentStatusResponse for checking payment status
type PaymentStatusResponse struct {
	ID      string     `json:"id"`
	Status  string     `json:"status"` // "pending", "paid", "overdue", "defaulted"
	Amount  float64    `json:"amount"`
	PaidAt  *time.Time `json:"paid_at"`
	DueDate time.Time  `json:"due_date"`
}

// CheckCreditEligibility checks if a company is eligible for credit
func (c *Client) CheckCreditEligibility(company Company) (*CreditCheckResponse, error) {
	reqBody := CreditCheckRequest{
		Company: company,
	}

	resp, err := c.makeRequest("POST", "/v1/companies/credit-check", reqBody)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK && resp.StatusCode != http.StatusCreated {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("hokodo API error: %d - %s", resp.StatusCode, string(body))
	}

	var result CreditCheckResponse
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, fmt.Errorf("failed to decode response: %w", err)
	}

	return &result, nil
}

// makeRequest handles HTTP requests to Hokodo API
func (c *Client) makeRequest(method, path string, body interface{}) (*http.Response, error) {
	result, err := c.cb.Execute(func() (interface{}, error) {
		var reqBody io.Reader
		if body != nil {
			jsonData, err := json.Marshal(body)
			if err != nil {
				return nil, fmt.Errorf("failed to marshal request: %w", err)
			}
			reqBody = bytes.NewBuffer(jsonData)
		}

		req, err := http.NewRequest(method, c.BaseURL+path, reqBody)
		if err != nil {
			return nil, fmt.Errorf("failed to create request: %w", err)
		}

		// Set headers
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Authorization", fmt.Sprintf("Token %s", c.APIKey))

		resp, err := c.HTTPClient.Do(req)
		if err != nil {
			return nil, err
		}

		// Treat 5xx errors as failures for circuit breaker
		if resp.StatusCode >= 500 {
			resp.Body.Close()
			return nil, fmt.Errorf("server error: %d", resp.StatusCode)
		}

		return resp, nil
	})

	if err != nil {
		return nil, err
	}

	return result.(*http.Response), nil
}
