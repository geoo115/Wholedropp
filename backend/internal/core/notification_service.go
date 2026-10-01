package core

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"time"

	"github.com/SherClockHolmes/webpush-go"
	"github.com/buyinggroup/platform/internal/logger"
)

type Notification struct {
	ID        int       `json:"id"`
	UserID    int       `json:"user_id"`
	Type      string    `json:"type"`
	Title     string    `json:"title"`
	Message   string    `json:"message"`
	IsRead    bool      `json:"is_read"`
	Link      string    `json:"link,omitempty"`
	CreatedAt time.Time `json:"created_at"`
}

type NotificationPreferences struct {
	UserID          int  `json:"user_id"`
	EmailUpdates    bool `json:"email_updates"`
	OrderUpdates    bool `json:"order_updates"`
	SecurityAlerts  bool `json:"security_alerts"`
	MarketingEmails bool `json:"marketing_emails"`
	PushOrders      bool `json:"push_orders"`
	PushDeals       bool `json:"push_deals"`
}

type Broadcaster interface {
	SendToUser(userID int, message interface{})
	BroadcastToAdmins(message interface{})
}

type PushSubscription struct {
	Endpoint string `json:"endpoint"`
	Keys     struct {
		P256dh string `json:"p256dh"`
		Auth   string `json:"auth"`
	} `json:"keys"`
	UserID    int       `json:"user_id"`
	UserAgent string    `json:"user_agent"`
	CreatedAt time.Time `json:"created_at"`
}

type NotificationService struct {
	db           *sql.DB
	broadcaster  Broadcaster
	vapidPublic  string
	vapidPrivate string
}

func NewNotificationService(db *sql.DB, broadcaster Broadcaster, vapidPublic, vapidPrivate string) *NotificationService {
	return &NotificationService{
		db:           db,
		broadcaster:  broadcaster,
		vapidPublic:  vapidPublic,
		vapidPrivate: vapidPrivate,
	}
}

// SavePushSubscription saves a push subscription for a user
func (s *NotificationService) SavePushSubscription(sub *PushSubscription) error {
	_, err := s.db.Exec(`
		INSERT INTO push_subscriptions (endpoint, p256dh, auth, user_id, user_agent, created_at)
		VALUES ($1, $2, $3, $4, $5, NOW())
		ON CONFLICT (endpoint) DO UPDATE SET
			user_id = EXCLUDED.user_id,
			updated_at = NOW()
	`, sub.Endpoint, sub.Keys.P256dh, sub.Keys.Auth, sub.UserID, sub.UserAgent)
	return err
}

// RemovePushSubscription removes a push subscription
func (s *NotificationService) RemovePushSubscription(endpoint string) error {
	_, err := s.db.Exec("DELETE FROM push_subscriptions WHERE endpoint = $1", endpoint)
	return err
}

// CreateNotification adds a new notification for a user
func (s *NotificationService) CreateNotification(userID int, notifType, title, message, link string) error {
	var id int
	var createdAt time.Time
	// Store link in the data JSONB field
	data := "{}"
	if link != "" {
		data = `{"link": "` + link + `"}`
	}
	err := s.db.QueryRow(`
		INSERT INTO notifications (user_id, type, title, message, data, created_at)
		VALUES ($1, $2, $3, $4, $5::jsonb, NOW())
		RETURNING id, created_at
	`, userID, notifType, title, message, data).Scan(&id, &createdAt)

	if err != nil {
		return err
	}

	// Broadcast via WebSocket
	if s.broadcaster != nil {
		s.broadcaster.SendToUser(userID, map[string]interface{}{
			"type": "notification",
			"payload": Notification{
				ID:        id,
				UserID:    userID,
				Type:      notifType,
				Title:     title,
				Message:   message,
				IsRead:    false,
				Link:      link,
				CreatedAt: createdAt,
			},
		})
	}

	return nil
}

// NotifyAdmins sends a notification to all admin users
func (s *NotificationService) NotifyAdmins(notifType, title, message, link string) error {
	rows, err := s.db.Query("SELECT id FROM users WHERE is_admin = TRUE")
	if err != nil {
		return err
	}
	defer rows.Close()

	for rows.Next() {
		var adminID int
		if err := rows.Scan(&adminID); err == nil {
			s.CreateNotification(adminID, notifType, title, message, link)
		}
	}
	if err := rows.Err(); err != nil {
		return err
	}
	return nil
}

// GetNotifications returns a list of notifications for a user
func (s *NotificationService) GetNotifications(userID int, limit int) ([]Notification, error) {
	query := `
		SELECT id, user_id, type, title, COALESCE(message, ''), is_read, COALESCE(data->>'link', '') as link, created_at
		FROM notifications
		WHERE user_id = $1
		ORDER BY created_at DESC
	`
	if limit > 0 {
		query += " LIMIT $2"
	}

	var rows *sql.Rows
	var err error
	if limit > 0 {
		rows, err = s.db.Query(query, userID, limit)
	} else {
		rows, err = s.db.Query(query, userID)
	}

	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var notifications []Notification
	for rows.Next() {
		var n Notification
		if err := rows.Scan(&n.ID, &n.UserID, &n.Type, &n.Title, &n.Message, &n.IsRead, &n.Link, &n.CreatedAt); err != nil {
			return nil, err
		}
		notifications = append(notifications, n)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if notifications == nil {
		notifications = []Notification{}
	}
	return notifications, nil
}

// MarkAsRead marks a single notification as read
func (s *NotificationService) MarkAsRead(notificationID, userID int) error {
	_, err := s.db.Exec("UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2", notificationID, userID)
	return err
}

// MarkAllAsRead marks all notifications for a user as read
func (s *NotificationService) MarkAllAsRead(userID int) error {
	_, err := s.db.Exec("UPDATE notifications SET is_read = TRUE WHERE user_id = $1", userID)
	return err
}

// GetPreferences returns notification preferences for a user
func (s *NotificationService) GetPreferences(userID int) (*NotificationPreferences, error) {
	var p NotificationPreferences
	err := s.db.QueryRow(`
		SELECT user_id, email_updates, order_updates, security_alerts, marketing_emails, push_orders, push_deals
		FROM notification_preferences
		WHERE user_id = $1
	`, userID).Scan(&p.UserID, &p.EmailUpdates, &p.OrderUpdates, &p.SecurityAlerts, &p.MarketingEmails, &p.PushOrders, &p.PushDeals)

	if err == sql.ErrNoRows {
		// Return defaults if no preferences exist
		return &NotificationPreferences{
			UserID:          userID,
			EmailUpdates:    true,
			OrderUpdates:    true,
			SecurityAlerts:  true,
			MarketingEmails: false,
			PushOrders:      true,
			PushDeals:       false,
		}, nil
	}
	return &p, err
}

// UpdatePreferences updates notification preferences for a user
func (s *NotificationService) UpdatePreferences(p *NotificationPreferences) error {
	_, err := s.db.Exec(`
		INSERT INTO notification_preferences (user_id, email_updates, order_updates, security_alerts, marketing_emails, push_orders, push_deals, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
		ON CONFLICT (user_id) DO UPDATE SET
			email_updates = EXCLUDED.email_updates,
			order_updates = EXCLUDED.order_updates,
			security_alerts = EXCLUDED.security_alerts,
			marketing_emails = EXCLUDED.marketing_emails,
			push_orders = EXCLUDED.push_orders,
			push_deals = EXCLUDED.push_deals,
			updated_at = NOW()
	`, p.UserID, p.EmailUpdates, p.OrderUpdates, p.SecurityAlerts, p.MarketingEmails, p.PushOrders, p.PushDeals)
	return err
}

// SendPushNotification sends a web push notification to a user
func (s *NotificationService) SendPushNotification(userID int, title, body, url string) error {
	// 1. Fetch active subscriptions
	rows, err := s.db.Query(`
		SELECT endpoint, p256dh, auth FROM push_subscriptions
		WHERE user_id = $1
	`, userID)
	if err != nil {
		return err
	}
	defer rows.Close()

	payload, _ := json.Marshal(map[string]string{
		"title": title,
		"body":  body,
		"url":   url,
	})

	for rows.Next() {
		var endpoint, p256dh, auth string
		if err := rows.Scan(&endpoint, &p256dh, &auth); err != nil {
			continue
		}

		sub := &webpush.Subscription{
			Endpoint: endpoint,
			Keys:     webpush.Keys{P256dh: p256dh, Auth: auth},
		}

		// Skip if VAPID keys are missing
		if s.vapidPublic == "" || s.vapidPrivate == "" {
			continue
		}

		resp, err := webpush.SendNotification(payload, sub, &webpush.Options{
			Subscriber:      "mailto:support@wholedropp.com",
			VAPIDPublicKey:  s.vapidPublic,
			VAPIDPrivateKey: s.vapidPrivate,
			TTL:             86400,
		})

		if err != nil {
			// Log error but continue
			logger.Get().Warn("web push failed", "error", err)
			continue
		}
		defer resp.Body.Close()

		if resp.StatusCode == http.StatusGone || resp.StatusCode == http.StatusNotFound {
			s.RemovePushSubscription(endpoint)
		}
	}
	if err := rows.Err(); err != nil {
		return err
	}

	return nil
}
