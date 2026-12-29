package core

import (
	"context"
	"database/sql"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/stretchr/testify/assert"
)

func TestCreditService_AuthorizeCredit(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("an error '%s' was not expected when opening a stub database connection", err)
	}
	defer db.Close()

	service := NewCreditService(db)

	tests := []struct {
		name           string
		userID         int
		amount         float64
		mockRows       *sqlmock.Rows
		mockErr        error
		expectedAuth   bool
		expectedErrMsg string
	}{
		{
			name:   "Sufficient Credit",
			userID: 1,
			amount: 100.0,
			mockRows: sqlmock.NewRows([]string{"credit_limit", "credit_used", "credit_status"}).
				AddRow(1000.0, 0.0, "approved"),
			expectedAuth: true,
		},
		{
			name:   "Insufficient Credit",
			userID: 1,
			amount: 1100.0,
			mockRows: sqlmock.NewRows([]string{"credit_limit", "credit_used", "credit_status"}).
				AddRow(1000.0, 0.0, "approved"),
			expectedAuth:   false,
			expectedErrMsg: "Insufficient credit",
		},
		{
			name:   "Not Approved",
			userID: 1,
			amount: 100.0,
			mockRows: sqlmock.NewRows([]string{"credit_limit", "credit_used", "credit_status"}).
				AddRow(1000.0, 0.0, "pending"),
			expectedAuth:   false,
			expectedErrMsg: "Credit line not approved",
		},
		{
			name:           "User Not Found",
			userID:         99,
			amount:         100.0,
			mockErr:        sql.ErrNoRows,
			expectedAuth:   false,
			expectedErrMsg: "user not found",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Using backticks for raw string to handle regex characters for sqlmock
			query := `SELECT COALESCE\(credit_limit, 0\), COALESCE\(credit_used, 0\), COALESCE\(credit_status, 'pending'\) FROM users WHERE id = \$1`

			if tt.mockErr != nil {
				mock.ExpectQuery(query).WithArgs(tt.userID).WillReturnError(tt.mockErr)
			} else {
				mock.ExpectQuery(query).WithArgs(tt.userID).WillReturnRows(tt.mockRows)
			}

			result, err := service.AuthorizeCredit(context.Background(), tt.userID, tt.amount)

			if tt.mockErr != nil {
				// Expect an error
				assert.Error(t, err)
				if tt.expectedErrMsg != "" {
					assert.Contains(t, err.Error(), tt.expectedErrMsg)
				}
			} else {
				assert.NoError(t, err)
				if result != nil {
					assert.Equal(t, tt.expectedAuth, result.Authorized)
					if !tt.expectedAuth && tt.expectedErrMsg != "" {
						assert.Contains(t, result.Message, tt.expectedErrMsg)
					}
				}
			}
		})
	}
}

func TestCreditService_CreateInvoice(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("an error '%s' was not expected when opening a stub database connection", err)
	}
	defer db.Close()

	service := NewCreditService(db)

	mock.ExpectBegin()
	tx, err := db.Begin()
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = tx.Rollback() }() // an open transaction leaks a goroutine

	userID := 1
	orderID := 101
	amount := 100.0
	vat := 20.0
	expectedTotal := 120.0

	rows := sqlmock.NewRows([]string{
		"id", "invoice_number", "user_id", "order_id", "amount", "tax_amount", "total_amount", "status", "due_date", "created_at",
	}).AddRow(1, "INV-123", userID, orderID, amount, 20.0, expectedTotal, "pending", time.Now().AddDate(0, 0, 30), time.Now())

	mock.ExpectQuery("INSERT INTO invoices").
		WithArgs(sqlmock.AnyArg(), userID, orderID, amount, 20.0, expectedTotal, sqlmock.AnyArg()).
		WillReturnRows(rows)
	mock.ExpectRollback()

	invoice, err := service.CreateInvoice(context.Background(), tx, userID, orderID, amount, vat)

	assert.NoError(t, err)
	assert.Equal(t, expectedTotal, invoice.TotalAmount)
	assert.Equal(t, 20.0, invoice.TaxAmount)
}
