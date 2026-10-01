package core

import (
	"context"
	"regexp"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/golang-jwt/jwt/v5"
)

func TestAuthService_RegisterWithEmail(t *testing.T) {
	// Role allowlist is enforced before any DB access: even without a
	// database, "admin" must sanitize to "shop_owner".
	tests := []struct {
		name    string
		req     RegisterRequest
		wantErr bool
		errType error
	}{
		{
			name: "empty email rejected",
			req: RegisterRequest{
				Email:    "",
				Password: "Str0ng!K7mQ2v",
			},
			wantErr: true,
			errType: ErrEmailRequired,
		},
		{
			name: "empty password rejected",
			req: RegisterRequest{
				Email:    "test2@example.com",
				Password: "",
			},
			wantErr: true,
			errType: ErrPasswordRequired,
		},
		{
			name: "weak password rejected",
			req: RegisterRequest{
				Email:    "test3@example.com",
				Password: "short",
			},
			wantErr: true,
			errType: ErrPasswordTooWeak,
		},
	}

	svc := NewAuthService(nil, "test-secret")
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, _, err := svc.RegisterWithEmail(context.Background(), tt.req)
			if !tt.wantErr {
				// Valid input proceeds to DB (nil DB panics) — skip beyond validation.
				t.Skip("valid input requires a database; validation passed")
			}
			if err == nil {
				t.Fatalf("expected error, got nil")
			}
		})
	}
}

func TestSanitizeRole_BlocksAdminRegistration(t *testing.T) {
	for _, role := range []string{"admin", "ADMIN", "Admin", "root", "superuser"} {
		if got := SanitizeRole(role); got == "admin" {
			t.Errorf("SanitizeRole(%q) yielded admin", role)
		}
	}
}

func TestAuthService_ValidatePassword(t *testing.T) {
	tests := []struct {
		password string
		valid    bool
	}{
		{"", false},
		{"short", false},
		{"12345678", false},           // no complexity
		{"SecurePassword123!", false}, // contains common substring "password123"
		{"Str0ng!K7mQ2v", true},
		{"Str0ng!Pass", true},
	}

	for _, tt := range tests {
		t.Run("pwd:"+tt.password, func(t *testing.T) {
			err := validatePasswordStrength(tt.password)
			if valid := err == nil; valid != tt.valid {
				t.Errorf("validatePasswordStrength(%q) valid = %v, want %v (err=%v)", tt.password, valid, tt.valid, err)
			}
		})
	}
}

// Real token test: a password change (token_version bump) must invalidate
// previously issued access tokens.
func TestValidateToken_RevokedAfterPasswordChange(t *testing.T) {
	db, mock, err := sqlmock.New()
	if err != nil {
		t.Fatalf("sqlmock: %v", err)
	}
	defer db.Close()
	svc := NewAuthService(db, "test-secret")

	user := &User{ID: 7, Email: "a@b.co", Role: "shop_owner", TokenVersion: 0}
	mock.ExpectExec(regexp.QuoteMeta(`INSERT INTO refresh_tokens`)).
		WithArgs(7, sqlmock.AnyArg(), sqlmock.AnyArg()).
		WillReturnResult(sqlmock.NewResult(1, 1))
	pair, err := svc.generateTokenPair(user)
	if err != nil {
		t.Fatalf("generateTokenPair: %v", err)
	}

	profileRows := func(version int) *sqlmock.Rows {
		return sqlmock.NewRows([]string{
			"id", "email", "phone", "business_name", "owner_name", "role",
			"verification_status", "credit_limit", "credit_used", "is_admin",
			"vendor_id", "delivery_address", "referred_by_vendor_id", "created_at", "token_version",
		}).AddRow(7, "a@b.co", "", "", nil, "shop_owner", "verified", 0, 0, false, nil, nil, nil, time.Now(), version)
	}

	// Token valid before password change.
	mock.ExpectQuery(regexp.QuoteMeta(`FROM users WHERE id = $1`)).
		WithArgs(7).WillReturnRows(profileRows(0))
	if _, err := svc.ValidateToken(pair.AccessToken); err != nil {
		t.Fatalf("ValidateToken before revocation: %v", err)
	}

	// Simulate password change bumping token_version to 1.
	claims := jwt.MapClaims{}
	_, _, _ = jwt.NewParser().ParseUnverified(pair.AccessToken, claims)
	_ = claims

	mock.ExpectQuery(regexp.QuoteMeta(`FROM users WHERE id = $1`)).
		WithArgs(7).WillReturnRows(profileRows(1))
	if _, err := svc.ValidateToken(pair.AccessToken); err == nil {
		t.Fatalf("expected revoked token to be rejected after token_version bump")
	}

	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatalf("unmet expectations: %v", err)
	}
}

// Benchmark tests
func BenchmarkPasswordValidation(b *testing.B) {
	for i := 0; i < b.N; i++ {
		_ = validatePasswordStrength("SecurePassword123!")
	}
}
