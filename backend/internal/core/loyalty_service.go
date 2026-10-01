package core

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
)

// LoyaltyService handles points and tier logic
type LoyaltyService struct {
	db *sql.DB
}

func NewLoyaltyService(db *sql.DB) *LoyaltyService {
	return &LoyaltyService{db: db}
}

// Constants for Tiers
const (
	LoyaltyTierBronze = "Bronze"
	LoyaltyTierSilver = "Silver"
	LoyaltyTierGold   = "Gold"

	// Thresholds (Annual Spend or Points Accrued) - simple points based for now
	ThresholdSilver = 10000
	ThresholdGold   = 50000
)

// AddPoints adds points to a user account and checks for tier upgrade
func (s *LoyaltyService) AddPoints(userID int, amount int, pointType string, orderID *int, description string) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// 1. Insert transaction
	query := `
		INSERT INTO loyalty_points (user_id, amount, type, order_id, description)
		VALUES ($1, $2, $3, $4, $5)
	`
	_, err = tx.Exec(query, userID, amount, pointType, orderID, description)
	if err != nil {
		return fmt.Errorf("failed to log points: %w", err)
	}

	// 2. Update user balance
	udpateQuery := `
		UPDATE users 
		SET loyalty_points_balance = loyalty_points_balance + $1 
		WHERE id = $2
		RETURNING loyalty_points_balance, loyalty_tier
	`
	var newBalance int
	var currentTier string
	err = tx.QueryRow(udpateQuery, amount, userID).Scan(&newBalance, &currentTier)
	if err != nil {
		return fmt.Errorf("failed to update user balance: %w", err)
	}

	// 3. Check for Tier Upgrade
	newTier := s.calculateTier(newBalance)
	if newTier != currentTier {
		// Only upgrade, never downgrade automatically in this flow (usually periodic)
		if s.isHigherTier(newTier, currentTier) {
			_, err = tx.Exec("UPDATE users SET loyalty_tier = $1 WHERE id = $2", newTier, userID)
			if err != nil {
				return fmt.Errorf("failed to upgrade tier: %w", err)
			}
			// Log the upgrade? Optional
		}
	}

	return tx.Commit()
}

// GetUserLoyaltySummary returns balance and history
func (s *LoyaltyService) GetUserLoyaltySummary(userID int) (int, string, []LoyaltyPoint, error) {
	// Get User Balance & Tier
	var balance int
	var tier string
	err := s.db.QueryRow("SELECT loyalty_points_balance, loyalty_tier FROM users WHERE id = $1", userID).Scan(&balance, &tier)
	if err != nil {
		return 0, "", nil, err
	}

	// Get History
	rows, err := s.db.Query(`
		SELECT id, user_id, order_id, amount, type, description, created_at 
		FROM loyalty_points 
		WHERE user_id = $1 
		ORDER BY created_at DESC 
		LIMIT 20`, userID)
	if err != nil {
		return 0, "", nil, err
	}
	defer rows.Close()

	var history []LoyaltyPoint
	for rows.Next() {
		var p LoyaltyPoint
		if err := rows.Scan(&p.ID, &p.UserID, &p.OrderID, &p.Amount, &p.Type, &p.Description, &p.CreatedAt); err != nil {
			return 0, "", nil, err
		}
		history = append(history, p)
	}
	if err := rows.Err(); err != nil {
		return 0, "", nil, err
	}

	return balance, tier, history, nil
}

// --- Handler Compatibility Methods ---

// GetBalance returns just the balance struct for the handler
func (s *LoyaltyService) GetBalance(userID int) (map[string]interface{}, error) {
	var balance int
	var tier string
	err := s.db.QueryRow("SELECT loyalty_points_balance, loyalty_tier FROM users WHERE id = $1", userID).Scan(&balance, &tier)
	if err != nil {
		return nil, err
	}

	// Determine next tier progress
	nextTier := ""
	pointsNeeded := 0
	progress := 0.0

	if tier == LoyaltyTierBronze {
		nextTier = LoyaltyTierSilver
		pointsNeeded = ThresholdSilver - balance
		progress = float64(balance) / float64(ThresholdSilver) * 100
	} else if tier == LoyaltyTierSilver {
		nextTier = LoyaltyTierGold
		pointsNeeded = ThresholdGold - balance
		progress = float64(balance-ThresholdSilver) / float64(ThresholdGold-ThresholdSilver) * 100
	}

	if pointsNeeded < 0 {
		pointsNeeded = 0
	}
	if progress > 100 {
		progress = 100
	}
	if progress < 0 {
		progress = 0
	}

	return map[string]interface{}{
		"points":              balance,
		"tier":                tier,
		"next_tier":           nextTier,
		"points_to_next_tier": pointsNeeded,
		"progress":            progress,
	}, nil
}

// GetHistory returns transaction history
func (s *LoyaltyService) GetHistory(userID int, limit int) ([]LoyaltyPoint, error) {
	if limit <= 0 {
		limit = 20
	}

	rows, err := s.db.Query(`
		SELECT id, user_id, order_id, amount, type, description, created_at 
		FROM loyalty_points 
		WHERE user_id = $1 
		ORDER BY created_at DESC 
		LIMIT $2`, userID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var history []LoyaltyPoint
	for rows.Next() {
		var p LoyaltyPoint
		if err := rows.Scan(&p.ID, &p.UserID, &p.OrderID, &p.Amount, &p.Type, &p.Description, &p.CreatedAt); err != nil {
			return nil, err
		}
		history = append(history, p)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return history, nil
}

func (s *LoyaltyService) GetRewards() ([]LoyaltyReward, error) {
	// Rewards are a fixed catalogue for now (no rewards table yet).
	return []LoyaltyReward{
		{
			ID: 1, Name: "£5 Credit", Description: "Redeem 500 points for £5 account credit",
			PointsCost: 500, Type: "CREDIT", Value: 500, IsActive: true,
		},
		{
			ID: 2, Name: "£10 Credit", Description: "Redeem 1000 points for £10 account credit",
			PointsCost: 1000, Type: "CREDIT", Value: 1000, IsActive: true,
		},
		{
			ID: 3, Name: "£20 Credit", Description: "Redeem 2000 points for £20 account credit",
			PointsCost: 2000, Type: "CREDIT", Value: 2000, IsActive: true,
		},
	}, nil
}

// ErrInsufficientPoints: the balance does not cover the reward.
var ErrInsufficientPoints = errors.New("insufficient points")

// RedeemReward spends points on a reward. The balance check and the
// deduction are one conditional UPDATE, so parallel redemptions cannot
// take the balance below zero; the ledger row is written in the same
// transaction.
func (s *LoyaltyService) RedeemReward(ctx context.Context, userID int, rewardID int) error {
	rewards, err := s.GetRewards()
	if err != nil {
		return err
	}
	var reward *LoyaltyReward
	for i := range rewards {
		if rewards[i].ID == rewardID {
			reward = &rewards[i]
			break
		}
	}
	if reward == nil {
		return fmt.Errorf("reward not found")
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	res, err := tx.ExecContext(ctx, `
		UPDATE users SET loyalty_points_balance = loyalty_points_balance - $1
		WHERE id = $2 AND loyalty_points_balance >= $1
	`, reward.PointsCost, userID)
	if err != nil {
		return fmt.Errorf("failed to redeem points: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrInsufficientPoints
	}
	if _, err := tx.ExecContext(ctx, `
		INSERT INTO loyalty_points (user_id, amount, type, description) VALUES ($1, $2, 'REDEEMED', $3)
	`, userID, -reward.PointsCost, "Redeemed: "+reward.Name); err != nil {
		return fmt.Errorf("failed to log redemption: %w", err)
	}
	return tx.Commit()
}

// CalculatePointsForOrder returns points earned for an order amount (excluding VAT usually, but simplified here)
func (s *LoyaltyService) CalculatePointsForOrder(netAmount float64) int {
	// 1 point per £1
	return int(netAmount)
}

func (s *LoyaltyService) calculateTier(balance int) string {
	if balance >= ThresholdGold {
		return LoyaltyTierGold
	}
	if balance >= ThresholdSilver {
		return LoyaltyTierSilver
	}
	return LoyaltyTierBronze
}

func (s *LoyaltyService) isHigherTier(newTier, currentTier string) bool {
	tiers := map[string]int{
		LoyaltyTierBronze: 1,
		LoyaltyTierSilver: 2,
		LoyaltyTierGold:   3,
	}
	return tiers[newTier] > tiers[currentTier]
}
