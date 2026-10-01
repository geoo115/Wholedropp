package core

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"fmt"
	"time"
)

type Referral struct {
	ID             int        `json:"id"`
	ReferrerID     int        `json:"referrer_id"`
	ReferredEmail  string     `json:"referred_email"`
	ReferredUserID *int       `json:"referred_user_id,omitempty"`
	Code           string     `json:"code"`
	Status         string     `json:"status"` // pending, completed, expired
	RewardAmount   float64    `json:"reward_amount"`
	CreatedAt      time.Time  `json:"created_at"`
	CompletedAt    *time.Time `json:"completed_at,omitempty"`
}

type ReferralStats struct {
	TotalReferrals int     `json:"total_referrals"`
	Completed      int     `json:"completed"`
	TotalEarned    float64 `json:"total_earned"`
}

type ReferralService struct {
	db           *sql.DB
	emailService EmailService
	bg           Background
}

func NewReferralService(db *sql.DB, emailService EmailService, bg Background) *ReferralService {
	return &ReferralService{db: db, emailService: emailService, bg: bg}
}

// GenerateCode creates a random referral code
func (s *ReferralService) GenerateCode() (string, error) {
	bytes := make([]byte, 4)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return hex.EncodeToString(bytes), nil
}

// CreateReferral creats a new referral invite
func (s *ReferralService) CreateReferral(referrerID int, email string) (*Referral, error) {
	// Check if email already referred
	var exists bool
	err := s.db.QueryRow("SELECT EXISTS(SELECT 1 FROM referrals WHERE referred_email = $1)", email).Scan(&exists)
	if err != nil {
		return nil, err
	}
	if exists {
		return nil, fmt.Errorf("email already invited")
	}

	code, err := s.GenerateCode()
	if err != nil {
		return nil, err
	}

	var referral Referral
	err = s.db.QueryRow(`
		INSERT INTO referrals (referrer_id, referred_email, referral_code, status, created_at)
		VALUES ($1, $2, $3, 'pending', NOW())
		RETURNING id, referrer_id, referred_email, referral_code, status, created_at
	`, referrerID, email, code).Scan(
		&referral.ID, &referral.ReferrerID, &referral.ReferredEmail, &referral.Code, &referral.Status, &referral.CreatedAt,
	)
	if err != nil {
		return nil, err
	}

	// Send the invite after the referral is stored.
	s.bg.Go("referral-invite-email", func(ctx context.Context) error {
		var referrerName string
		if err := s.db.QueryRowContext(ctx, "SELECT COALESCE(owner_name, business_name, 'A business partner') FROM users WHERE id = $1", referrerID).Scan(&referrerName); err != nil {
			referrerName = "A business partner"
		}
		return s.emailService.SendReferralInvite(email, referrerName, referral.Code)
	})

	return &referral, nil
}

// GetReferrals returns all referrals for a referrer
func (s *ReferralService) GetReferrals(referrerID int) ([]Referral, error) {
	rows, err := s.db.Query(`
		SELECT id, referrer_id, COALESCE(referred_email, '') as referred_email, referred_id, referral_code, status, reward_amount, created_at, converted_at
		FROM referrals
		WHERE referrer_id = $1
		ORDER BY created_at DESC
	`, referrerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var referrals []Referral
	for rows.Next() {
		var r Referral
		var referredUserID sql.NullInt64
		var completedAt sql.NullTime

		if err := rows.Scan(&r.ID, &r.ReferrerID, &r.ReferredEmail, &referredUserID, &r.Code, &r.Status, &r.RewardAmount, &r.CreatedAt, &completedAt); err != nil {
			return nil, err
		}
		if referredUserID.Valid {
			id := int(referredUserID.Int64)
			r.ReferredUserID = &id
		}
		if completedAt.Valid {
			r.CompletedAt = &completedAt.Time
		}
		referrals = append(referrals, r)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return referrals, nil
}

// GetStats returns referral statistics
func (s *ReferralService) GetStats(referrerID int) (*ReferralStats, error) {
	stats := &ReferralStats{}
	err := s.db.QueryRow(`
		SELECT 
			COUNT(*),
			COUNT(*) FILTER (WHERE status = 'completed'),
			COALESCE(SUM(reward_amount), 0)
		FROM referrals
		WHERE referrer_id = $1
	`, referrerID).Scan(&stats.TotalReferrals, &stats.Completed, &stats.TotalEarned)
	if err != nil {
		return nil, err
	}
	return stats, nil
}
