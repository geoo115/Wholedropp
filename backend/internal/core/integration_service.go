package core

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"time"
)

// IntegrationService handles accounting software integrations (Xero, QuickBooks)
type IntegrationService struct {
	db              *sql.DB
	xeroClientID    string
	xeroSecret      string
	xeroRedirectURI string
	httpClient      *http.Client
}

// NewIntegrationService creates a new IntegrationService
func NewIntegrationService(db *sql.DB, xeroClientID, xeroSecret, xeroRedirectURI string) *IntegrationService {
	return &IntegrationService{
		db:              db,
		xeroClientID:    xeroClientID,
		xeroSecret:      xeroSecret,
		xeroRedirectURI: xeroRedirectURI,
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
		},
	}
}

// Xero OAuth URLs
const (
	XeroAuthURL  = "https://login.xero.com/identity/connect/authorize"
	XeroTokenURL = "https://identity.xero.com/connect/token"
	XeroAPIBase  = "https://api.xero.com/api.xro/2.0"
)

// GetXeroAuthURL generates the OAuth authorization URL for Xero
func (s *IntegrationService) GetXeroAuthURL(userID int, state string) string {
	params := url.Values{}
	params.Set("response_type", "code")
	params.Set("client_id", s.xeroClientID)
	params.Set("redirect_uri", s.xeroRedirectURI)
	params.Set("scope", "openid offline_access accounting.transactions accounting.contacts")
	params.Set("state", state)

	return XeroAuthURL + "?" + params.Encode()
}

// XeroTokenResponse represents the OAuth token response from Xero
type XeroTokenResponse struct {
	AccessToken  string `json:"access_token"`
	TokenType    string `json:"token_type"`
	ExpiresIn    int    `json:"expires_in"`
	RefreshToken string `json:"refresh_token"`
	Scope        string `json:"scope"`
}

// ExchangeXeroCode exchanges an authorization code for access tokens
func (s *IntegrationService) ExchangeXeroCode(userID int, code string) (*IntegrationToken, error) {
	data := url.Values{}
	data.Set("grant_type", "authorization_code")
	data.Set("code", code)
	data.Set("redirect_uri", s.xeroRedirectURI)

	req, err := http.NewRequest("POST", XeroTokenURL, bytes.NewBufferString(data.Encode()))
	if err != nil {
		return nil, fmt.Errorf("failed to create token request: %w", err)
	}

	req.SetBasicAuth(s.xeroClientID, s.xeroSecret)
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to exchange code: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("token exchange failed: %s", string(body))
	}

	var tokenResp XeroTokenResponse
	if err := json.NewDecoder(resp.Body).Decode(&tokenResp); err != nil {
		return nil, fmt.Errorf("failed to decode token response: %w", err)
	}

	// Calculate expiry time
	expiry := time.Now().Add(time.Duration(tokenResp.ExpiresIn) * time.Second)

	// Save tokens to database
	token, err := s.saveToken(userID, "XERO", tokenResp.AccessToken, tokenResp.RefreshToken, expiry)
	if err != nil {
		return nil, err
	}

	return token, nil
}

// RefreshXeroToken refreshes an expired Xero access token
func (s *IntegrationService) RefreshXeroToken(userID int) (*IntegrationToken, error) {
	// Get current token
	token, err := s.GetToken(userID, "XERO")
	if err != nil {
		return nil, err
	}
	if token == nil {
		return nil, fmt.Errorf("no Xero token found for user")
	}

	data := url.Values{}
	data.Set("grant_type", "refresh_token")
	data.Set("refresh_token", token.RefreshToken)

	req, err := http.NewRequest("POST", XeroTokenURL, bytes.NewBufferString(data.Encode()))
	if err != nil {
		return nil, fmt.Errorf("failed to create refresh request: %w", err)
	}

	req.SetBasicAuth(s.xeroClientID, s.xeroSecret)
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to refresh token: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("token refresh failed: %s", string(body))
	}

	var tokenResp XeroTokenResponse
	if err := json.NewDecoder(resp.Body).Decode(&tokenResp); err != nil {
		return nil, fmt.Errorf("failed to decode token response: %w", err)
	}

	expiry := time.Now().Add(time.Duration(tokenResp.ExpiresIn) * time.Second)
	return s.saveToken(userID, "XERO", tokenResp.AccessToken, tokenResp.RefreshToken, expiry)
}

// GetToken retrieves an integration token for a user and provider
func (s *IntegrationService) GetToken(userID int, provider string) (*IntegrationToken, error) {
	var token IntegrationToken
	err := s.db.QueryRow(`
		SELECT id, user_id, provider, access_token, refresh_token, token_expiry, 
		       tenant_id, connection_id, last_sync_at, sync_enabled, created_at, updated_at
		FROM integration_tokens
		WHERE user_id = $1 AND provider = $2
	`, userID, provider).Scan(
		&token.ID, &token.UserID, &token.Provider, &token.AccessToken, &token.RefreshToken,
		&token.TokenExpiry, &token.TenantID, &token.ConnectionID, &token.LastSyncAt,
		&token.SyncEnabled, &token.CreatedAt, &token.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &token, nil
}

// saveToken saves or updates an integration token
func (s *IntegrationService) saveToken(userID int, provider, accessToken, refreshToken string, expiry time.Time) (*IntegrationToken, error) {
	var token IntegrationToken
	err := s.db.QueryRow(`
		INSERT INTO integration_tokens (user_id, provider, access_token, refresh_token, token_expiry, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
		ON CONFLICT (user_id, provider) DO UPDATE SET
			access_token = EXCLUDED.access_token,
			refresh_token = EXCLUDED.refresh_token,
			token_expiry = EXCLUDED.token_expiry,
			updated_at = NOW()
		RETURNING id, user_id, provider, token_expiry, sync_enabled, created_at, updated_at
	`, userID, provider, accessToken, refreshToken, expiry).Scan(
		&token.ID, &token.UserID, &token.Provider, &token.TokenExpiry,
		&token.SyncEnabled, &token.CreatedAt, &token.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to save token: %w", err)
	}
	token.AccessToken = accessToken
	token.RefreshToken = refreshToken
	return &token, nil
}

// DeleteToken removes an integration token (disconnects from provider)
func (s *IntegrationService) DeleteToken(userID int, provider string) error {
	_, err := s.db.Exec(`
		DELETE FROM integration_tokens WHERE user_id = $1 AND provider = $2
	`, userID, provider)
	return err
}

// XeroInvoice represents an invoice in Xero format
type XeroInvoice struct {
	Type         string         `json:"Type"`
	Contact      XeroContact    `json:"Contact"`
	LineItems    []XeroLineItem `json:"LineItems"`
	Date         string         `json:"Date"`
	DueDate      string         `json:"DueDate"`
	Reference    string         `json:"Reference"`
	Status       string         `json:"Status"`
	CurrencyCode string         `json:"CurrencyCode"`
}

type XeroContact struct {
	Name         string `json:"Name"`
	EmailAddress string `json:"EmailAddress,omitempty"`
}

type XeroLineItem struct {
	Description string  `json:"Description"`
	Quantity    float64 `json:"Quantity"`
	UnitAmount  float64 `json:"UnitAmount"`
	TaxType     string  `json:"TaxType"`
	AccountCode string  `json:"AccountCode"`
}

// SyncInvoiceToXero pushes an invoice to Xero
func (s *IntegrationService) SyncInvoiceToXero(userID int, invoice *Invoice, order *Order) error {
	token, err := s.GetToken(userID, "XERO")
	if err != nil {
		return err
	}
	if token == nil {
		return errors.New("xero not connected")
	}

	// Check if token needs refresh
	if token.TokenExpiry != nil && token.TokenExpiry.Before(time.Now()) {
		token, err = s.RefreshXeroToken(userID)
		if err != nil {
			return fmt.Errorf("failed to refresh token: %w", err)
		}
	}

	// Build Xero invoice
	xeroInv := XeroInvoice{
		Type: "ACCREC", // Accounts Receivable (Sales Invoice)
		Contact: XeroContact{
			Name:         order.User.BusinessName,
			EmailAddress: order.User.Email,
		},
		Date:         invoice.CreatedAt.Format("2006-01-02"),
		DueDate:      invoice.DueDate.Format("2006-01-02"),
		Reference:    invoice.InvoiceNumber,
		Status:       "AUTHORISED",
		CurrencyCode: "GBP",
		LineItems:    make([]XeroLineItem, 0),
	}

	// Add line items from order
	for _, item := range order.Items {
		xeroInv.LineItems = append(xeroInv.LineItems, XeroLineItem{
			Description: item.Product.Name,
			Quantity:    float64(item.Quantity),
			UnitAmount:  item.UnitPrice,
			TaxType:     s.mapVATToXeroTaxType(item.Product.VATRate),
			AccountCode: "200", // Default sales account
		})
	}

	// Send to Xero API
	payload, _ := json.Marshal(map[string]interface{}{"Invoices": []XeroInvoice{xeroInv}})

	req, err := http.NewRequest("POST", XeroAPIBase+"/Invoices", bytes.NewBuffer(payload))
	if err != nil {
		return err
	}

	req.Header.Set("Authorization", "Bearer "+token.AccessToken)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Xero-tenant-id", token.TenantID)

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("failed to sync invoice: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK && resp.StatusCode != http.StatusCreated {
		body, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("xero api error: %s", string(body))
	}

	// Update last sync time
	s.db.Exec(`
		UPDATE integration_tokens SET last_sync_at = NOW() WHERE user_id = $1 AND provider = 'XERO'
	`, userID)

	return nil
}

// mapVATToXeroTaxType maps UK VAT rate to Xero tax type
func (s *IntegrationService) mapVATToXeroTaxType(vatRate float64) string {
	switch vatRate {
	case 0:
		return "ZERORATEDOUTPUT"
	case 5:
		return "REDUCEDOUTPUT"
	case 20:
		return "OUTPUT2" // Standard UK VAT
	default:
		return "OUTPUT2"
	}
}

// IsConnected checks if a user has a valid connection to a provider
func (s *IntegrationService) IsConnected(userID int, provider string) (bool, error) {
	token, err := s.GetToken(userID, provider)
	if err != nil {
		return false, err
	}
	return token != nil && token.SyncEnabled, nil
}
