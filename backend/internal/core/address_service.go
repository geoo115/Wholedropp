package core

import (
	"context"
	"database/sql"
	"time"
)

type UserAddress struct {
	ID        int       `json:"id"`
	UserID    int       `json:"user_id"`
	Label     string    `json:"label"`
	Line1     string    `json:"line1"`
	Line2     string    `json:"line2,omitempty"`
	City      string    `json:"city"`
	Postcode  string    `json:"postcode"`
	IsDefault bool      `json:"is_default"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type AddressService struct {
	db *sql.DB
}

func NewAddressService(db *sql.DB) *AddressService {
	return &AddressService{db: db}
}

func (s *AddressService) GetUserAddresses(ctx context.Context, userID int) ([]UserAddress, error) {
	query := `
		SELECT id, user_id, label, line1, line2, city, postcode, is_default, created_at, updated_at
		FROM user_addresses
		WHERE user_id = $1
		ORDER BY is_default DESC, created_at DESC
	`
	rows, err := s.db.QueryContext(ctx, query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var addresses []UserAddress
	for rows.Next() {
		var addr UserAddress
		var label, line2 sql.NullString
		if err := rows.Scan(
			&addr.ID,
			&addr.UserID,
			&label,
			&addr.Line1,
			&line2,
			&addr.City,
			&addr.Postcode,
			&addr.IsDefault,
			&addr.CreatedAt,
			&addr.UpdatedAt,
		); err != nil {
			return nil, err
		}
		addr.Label = label.String
		addr.Line2 = line2.String
		addresses = append(addresses, addr)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return addresses, nil
}

func (s *AddressService) AddAddress(ctx context.Context, addr *UserAddress) (*UserAddress, error) {
	// If this is the first address, make it default
	// Or if explicitly set to default, unset others first

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	// Check if any addresses exist
	var count int
	err = tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM user_addresses WHERE user_id = $1", addr.UserID).Scan(&count)
	if err != nil {
		return nil, err
	}

	if count == 0 {
		addr.IsDefault = true
	}

	if addr.IsDefault {
		// Unset other defaults
		_, err = tx.ExecContext(ctx, "UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1", addr.UserID)
		if err != nil {
			return nil, err
		}
	}

	query := `
		INSERT INTO user_addresses (user_id, label, line1, line2, city, postcode, is_default)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING id, created_at, updated_at
	`
	err = tx.QueryRowContext(ctx, query,
		addr.UserID,
		sql.NullString{String: addr.Label, Valid: addr.Label != ""},
		addr.Line1,
		sql.NullString{String: addr.Line2, Valid: addr.Line2 != ""},
		addr.City,
		addr.Postcode,
		addr.IsDefault,
	).Scan(&addr.ID, &addr.CreatedAt, &addr.UpdatedAt)

	if err != nil {
		return nil, err
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}

	return addr, nil
}

func (s *AddressService) DeleteAddress(ctx context.Context, userID, addressID int) error {
	_, err := s.db.ExecContext(ctx, "DELETE FROM user_addresses WHERE id = $1 AND user_id = $2", addressID, userID)
	return err
}

func (s *AddressService) SetDefaultAddress(ctx context.Context, userID, addressID int) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// Unset all
	_, err = tx.ExecContext(ctx, "UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1", userID)
	if err != nil {
		return err
	}

	// Set new default
	res, err := tx.ExecContext(ctx, "UPDATE user_addresses SET is_default = TRUE WHERE id = $1 AND user_id = $2", addressID, userID)
	if err != nil {
		return err
	}

	rows, _ := res.RowsAffected()
	if rows == 0 {
		return sql.ErrNoRows
	}

	return tx.Commit()
}
