package core

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/buyinggroup/platform/internal/config"
	"github.com/buyinggroup/platform/internal/logger"
)

// EmailService defines the interface for sending emails
type EmailService interface {
	SendOrderConfirmation(order *Order, userEmail string) error
	SendDeliveryUpdate(order *Order, userEmail string) error
	SendWelcomeEmail(userEmail, name string) error
	SendReferralInvite(toEmail, referrerName, code string) error
}

// NewEmailService creates a new email service based on config
func NewEmailService(cfg *config.EmailConfig) EmailService {
	switch cfg.Provider {
	case "sendgrid":
		return &SendGridEmailService{Config: cfg}
	case "smtp":
		return &SMTPEmailService{Config: cfg}
	default:
		return &ConsoleEmailService{}
	}
}

// ConsoleEmailService logs emails instead of sending them (local dev).
type ConsoleEmailService struct{}

func logConsoleEmail(to, subject string) {
	logger.Get().Info("email (console provider, not sent)", "to", to, "subject", subject)
}

func (s *ConsoleEmailService) SendOrderConfirmation(order *Order, userEmail string) error {
	logConsoleEmail(userEmail, "Order Confirmation #"+order.OrderNumber)
	return nil
}

func (s *ConsoleEmailService) SendDeliveryUpdate(order *Order, userEmail string) error {
	logConsoleEmail(userEmail, "Order Update #"+order.OrderNumber)
	return nil
}

func (s *ConsoleEmailService) SendWelcomeEmail(userEmail, name string) error {
	logConsoleEmail(userEmail, "Welcome to Wholedropp")
	return nil
}

func (s *ConsoleEmailService) SendReferralInvite(toEmail, referrerName, code string) error {
	logConsoleEmail(toEmail, "Invitation from "+referrerName)
	return nil
}

// SendGridEmailService implements EmailService using SendGrid API
type SendGridEmailService struct {
	Config *config.EmailConfig
}

func (s *SendGridEmailService) SendOrderConfirmation(order *Order, userEmail string) error {
	subject := fmt.Sprintf("Order Confirmation #%s", order.OrderNumber)
	content := fmt.Sprintf("<h1>Thank you for your order!</h1><p>Your order #%s for £%.2f has been received and is being processed.</p>", order.OrderNumber, order.TotalAmount)
	return s.sendEmail(userEmail, subject, content)
}

func (s *SendGridEmailService) SendDeliveryUpdate(order *Order, userEmail string) error {
	subject := fmt.Sprintf("Order Update #%s", order.OrderNumber)
	content := fmt.Sprintf("<h1>Delivery Update</h1><p>Your order #%s is now <strong>%s</strong>.</p>", order.OrderNumber, order.Status)

	if order.Status == "out_for_delivery" {
		content += fmt.Sprintf("<p>Your Delivery PIN is: <strong>%s</strong>. Please provide this to the driver.</p>", order.DeliveryOTP)
	}

	return s.sendEmail(userEmail, subject, content)
}

func (s *SendGridEmailService) SendWelcomeEmail(userEmail, name string) error {
	subject := "Welcome to Wholedropp"
	content := fmt.Sprintf("<h1>Welcome %s!</h1><p>Thank you for joining Wholedropp. We're excited to have you on board.</p>", name)
	return s.sendEmail(userEmail, subject, content)
}

func (s *SendGridEmailService) SendReferralInvite(toEmail, referrerName, code string) error {
	subject := fmt.Sprintf("%s invited you to join Wholedropp", referrerName)
	content := fmt.Sprintf("<h1>Join Wholedropp</h1><p>%s invited you. Use code <strong>%s</strong> to get £50 credit.</p>", referrerName, code)
	return s.sendEmail(toEmail, subject, content)
}

func (s *SendGridEmailService) sendEmail(toEmail, subject, htmlContent string) error {
	url := "https://api.sendgrid.com/v3/mail/send"

	payload := map[string]interface{}{
		"personalizations": []map[string]interface{}{
			{
				"to": []map[string]string{
					{"email": toEmail},
				},
				"subject": subject,
			},
		},
		"from": map[string]string{
			"email": s.Config.FromEmail,
			"name":  s.Config.FromName,
		},
		"content": []map[string]string{
			{
				"type":  "text/html",
				"value": htmlContent,
			},
		},
	}

	jsonData, err := json.Marshal(payload)
	if err != nil {
		return err
	}

	req, err := http.NewRequest("POST", url, bytes.NewBuffer(jsonData))
	if err != nil {
		return err
	}

	req.Header.Set("Authorization", "Bearer "+s.Config.APIKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return fmt.Errorf("sendgrid api error: %s", resp.Status)
	}

	return nil
}

// SMTPEmailService (Placeholder for real implementation)
type SMTPEmailService struct {
	Config *config.EmailConfig
}

func (s *SMTPEmailService) SendOrderConfirmation(order *Order, userEmail string) error {
	// TODO: Implement actual SMTP call
	return nil
}

func (s *SMTPEmailService) SendDeliveryUpdate(order *Order, userEmail string) error {
	return nil
}

func (s *SMTPEmailService) SendWelcomeEmail(userEmail, name string) error {
	return nil
}

func (s *SMTPEmailService) SendReferralInvite(toEmail, referrerName, code string) error {
	return nil
}
