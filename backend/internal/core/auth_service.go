package core

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"strings"
	"time"

	"github.com/buyinggroup/platform/internal/logger"
	platformCache "github.com/buyinggroup/platform/internal/platform/cache"
	"github.com/golang-jwt/jwt/v5"
	"github.com/lib/pq"
	"golang.org/x/crypto/bcrypt"
)

var (
	ErrUserNotFound     = errors.New("user not found")
	ErrUserExists       = errors.New("user already exists")
	ErrInvalidToken     = errors.New("invalid token")
	ErrInvalidPassword  = errors.New("invalid password")
	ErrPasswordTooWeak  = errors.New("password must be at least 8 characters")
	ErrEmailRequired    = errors.New("email is required")
	ErrPasswordRequired = errors.New("password is required")
	ErrOTPRateLimited   = errors.New("an OTP was sent recently; wait a minute before requesting another")
	ErrAccountSuspended = errors.New("account suspended")
	ErrInvalidEmail     = errors.New("invalid email format")
	ErrInvalidPhone     = errors.New("invalid phone number")
)

// passwordBcryptCost is used for every password hash (signup and change).
const passwordBcryptCost = 12

// refreshReuseGrace: a refresh token presented again within this window
// after rotation is treated as a benign race (two tabs refreshing at once)
// rather than token theft.
const refreshReuseGrace = 10 * time.Second

// dummyPasswordHash is compared against when a login email does not exist,
// so unknown and known emails take the same time to reject.
var dummyPasswordHash = func() []byte {
	h, err := bcrypt.GenerateFromPassword([]byte("timing-equaliser"), passwordBcryptCost)
	if err != nil {
		panic(err)
	}
	return h
}()

// TokenType represents the type of JWT token
type TokenType string

const (
	TokenTypeAccess  TokenType = "access"
	TokenTypeRefresh TokenType = "refresh"
)

// TokenPair contains access and refresh tokens
type TokenPair struct {
	AccessToken  string    `json:"access_token"`
	RefreshToken string    `json:"refresh_token"`
	ExpiresAt    time.Time `json:"expires_at"`
	TokenType    string    `json:"token_type"`
}

// RegisterRequest represents registration data
type RegisterRequest struct {
	Email        string `json:"email"`
	Password     string `json:"password"`
	BusinessName string `json:"business_name"`
	OwnerName    string `json:"owner_name"`
	Phone        string `json:"phone"`
	Role         string `json:"role"` // buyer or seller; see SanitizeRole
	Address      string `json:"address"`
	RefVendorID  *int   `json:"ref_vendor_id,omitempty"`
}

// LoginRequest represents email/password login
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// AuthService handles authentication logic
type AuthService struct {
	db                   *sql.DB
	jwtSecret            string
	accessTokenDuration  time.Duration
	refreshTokenDuration time.Duration
	redis                *platformCache.RedisCache
}

// NewAuthService creates a new auth service.
// Optional trailing Redis cache enables session caching (5-min TTL) so every
// authenticated request does not hit Postgres.
// Lifetimes mirror the cookie MaxAge values in the auth handler.
func NewAuthService(db *sql.DB, jwtSecret string, redisCache ...*platformCache.RedisCache) *AuthService {
	s := &AuthService{
		db:                   db,
		jwtSecret:            jwtSecret,
		accessTokenDuration:  15 * time.Minute, // 15 minutes
		refreshTokenDuration: 7 * 24 * time.Hour,
	}
	if len(redisCache) > 0 {
		s.redis = redisCache[0]
	}
	return s
}

func (s *AuthService) sessionCacheKey(userID int) string {
	return fmt.Sprintf("session:v2:%d", userID)
}

// sessionEntry is a cached profile. User leaves its token version out of JSON,
// and without it every token of a user who once changed the password would be
// refused, and the tokens from before the change accepted.
type sessionEntry struct {
	User         User `json:"user"`
	TokenVersion int  `json:"token_version"`
}

func encodeSession(u *User) ([]byte, error) {
	return json.Marshal(sessionEntry{User: *u, TokenVersion: u.TokenVersion})
}

func decodeSession(raw []byte) (*User, error) {
	var e sessionEntry
	if err := json.Unmarshal(raw, &e); err != nil {
		return nil, err
	}
	e.User.TokenVersion = e.TokenVersion
	return &e.User, nil
}

func (s *AuthService) cacheSession(user *User) {
	if s.redis == nil || user == nil {
		return
	}
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	if data, err := encodeSession(user); err == nil {
		_ = s.redis.Set(ctx, s.sessionCacheKey(user.ID), data, 5*time.Minute)
	}
}

func (s *AuthService) cachedSession(userID int) (*User, bool) {
	if s.redis == nil {
		return nil, false
	}
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	raw, err := s.redis.Get(ctx, s.sessionCacheKey(userID))
	if err != nil || raw == "" {
		return nil, false
	}
	u, err := decodeSession([]byte(raw))
	return u, err == nil
}

// InvalidateSession drops the cached profile so the next request reads
// role and status from the database. Call it after an admin changes a user.
func (s *AuthService) InvalidateSession(userID int) {
	s.invalidateSession(userID)
}

func (s *AuthService) invalidateSession(userID int) {
	if s.redis == nil {
		return
	}
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	_ = s.redis.Del(ctx, s.sessionCacheKey(userID))
}

// RegisterWithEmail creates a new user with email/password
func (s *AuthService) RegisterWithEmail(ctx context.Context, req RegisterRequest) (*TokenPair, *User, error) {
	// Validate and sanitize inputs
	req.Email = strings.TrimSpace(strings.ToLower(req.Email))
	req.BusinessName = sanitizeInput(req.BusinessName)
	req.OwnerName = sanitizeInput(req.OwnerName)
	req.Phone = normalizePhone(sanitizeInput(req.Phone))
	req.Address = sanitizeInput(req.Address)

	if req.Email == "" {
		return nil, nil, ErrEmailRequired
	}

	// Validate email format
	if !isValidEmail(req.Email) {
		return nil, nil, ErrInvalidEmail
	}

	if req.Password == "" {
		return nil, nil, ErrPasswordRequired
	}

	// Min length plus upper/lower/digit/symbol; rejects common passwords.
	if err := validatePasswordStrength(req.Password); err != nil {
		return nil, nil, err
	}

	role := SanitizeRole(req.Role)

	// Check if email already exists
	var exists bool
	err := s.db.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM users WHERE LOWER(email) = $1)`, req.Email).Scan(&exists)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to check email: %w", err)
	}
	if exists {
		return nil, nil, ErrUserExists
	}

	// Check if referred vendor exists (optional validation)
	if req.RefVendorID != nil {
		var vendorExists bool
		if err := s.db.QueryRowContext(ctx, "SELECT EXISTS(SELECT 1 FROM vendors WHERE id = $1)", *req.RefVendorID).Scan(&vendorExists); err != nil {
			logger.Get().Warn("signup: referring vendor lookup failed", "vendor_id", *req.RefVendorID, "error", err)
			req.RefVendorID = nil // Fail safe: ignore referral if DB check fails
		} else if !vendorExists {
			req.RefVendorID = nil // Ignore invalid referral
		}
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), passwordBcryptCost)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to hash password: %w", err)
	}

	// Create user
	var user User
	err = s.db.QueryRowContext(ctx, `
		INSERT INTO users (email, password_hash, phone, business_name, owner_name, role, delivery_address,
		                   verification_status, credit_limit, credit_used, is_admin, referred_by_vendor_id, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', 0, 0, false, $8, NOW(), NOW())
		RETURNING id, email, phone, business_name, owner_name, role, verification_status, credit_limit,
		          credit_used, is_admin, vendor_id, delivery_address, referred_by_vendor_id, created_at
	`, req.Email, hashedPassword, req.Phone, req.BusinessName, req.OwnerName, role, req.Address, req.RefVendorID).Scan(
		&user.ID, &user.Email, &user.Phone, &user.BusinessName, &user.OwnerName, &user.Role,
		&user.VerificationStatus, &user.CreditLimit, &user.CreditUsed, &user.IsAdmin,
		&user.VendorID, &user.DeliveryAddress, &user.ReferredByVendorID, &user.CreatedAt)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to create user: %w", err)
	}

	// Generate tokens
	tokens, err := s.generateTokenPair(&user)
	if err != nil {
		return nil, nil, err
	}

	// Normalize role for frontend
	if user.Role == "shop_owner" {
		user.Role = "buyer"
	} else if user.Role == "vendor" {
		user.Role = "seller"
	} else if user.Role == "driver" {
		user.Role = "driver"
	}

	// Auto-create vendor profile if seller
	if role == "vendor" {
		commission := NewSettingsService(s.db).DefaultCommissionRate()
		var vendorID int
		err = s.db.QueryRowContext(ctx, `
			INSERT INTO vendors (user_id, name, contact_name, contact_email, contact_phone, address, status, commission_rate, created_at, updated_at)
			VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, NOW(), NOW())
			RETURNING id
		`, user.ID, user.BusinessName, user.OwnerName, user.Email, user.Phone, user.DeliveryAddress, commission).Scan(&vendorID)

		if err != nil {
			logger.Get().Error("signup: vendor profile not created", "user_id", user.ID, "error", err)
		} else {
			// Update user with vendor_id
			_, err = s.db.ExecContext(ctx, "UPDATE users SET vendor_id = $1 WHERE id = $2", vendorID, user.ID)
			if err != nil {
				logger.Get().Error("signup: vendor not linked to user", "vendor_id", vendorID, "user_id", user.ID, "error", err)
			} else {
				user.VendorID = &vendorID
				// Regenerate tokens with vendor_id claim
				tokens, err = s.generateTokenPair(&user)
				if err != nil {
					return nil, nil, err
				}
			}
		}
	}

	return tokens, &user, nil
}

// LoginWithEmail authenticates a user with email/password
func (s *AuthService) LoginWithEmail(ctx context.Context, req LoginRequest) (*TokenPair, *User, error) {
	if req.Email == "" {
		return nil, nil, ErrEmailRequired
	}
	if req.Password == "" {
		return nil, nil, ErrPasswordRequired
	}

	// Get user by email, in any spelling: registration stores it in lower case,
	// older accounts that an admin created have capitals.
	req.Email = strings.TrimSpace(req.Email)
	var user User
	var hashedPassword string
	var deliveryAddress sql.NullString // Handle nullable delivery_address

	err := s.db.QueryRowContext(ctx, `
			SELECT id, email, password_hash, COALESCE(phone, ''), COALESCE(business_name, ''), role, verification_status,
			       credit_limit, credit_used, is_admin, vendor_id, delivery_address, created_at, COALESCE(token_version, 0)
			FROM users WHERE LOWER(email) = LOWER($1)
			ORDER BY (email = $1) DESC, (email = LOWER($1)) DESC, id LIMIT 1
		`, req.Email).Scan(
		&user.ID, &user.Email, &hashedPassword, &user.Phone, &user.BusinessName, &user.Role,
		&user.VerificationStatus, &user.CreditLimit, &user.CreditUsed,
		&user.IsAdmin, &user.VendorID, &deliveryAddress, &user.CreatedAt, &user.TokenVersion)
	if err == sql.ErrNoRows {
		// Spend the same bcrypt time as a real check so response timing
		// does not reveal which emails have accounts.
		_ = bcrypt.CompareHashAndPassword(dummyPasswordHash, []byte(req.Password))
		return nil, nil, ErrUserNotFound
	}
	if err != nil {
		return nil, nil, fmt.Errorf("failed to get user: %w", err)
	}

	if deliveryAddress.Valid {
		user.DeliveryAddress = deliveryAddress.String
	}

	// Verify password
	if err := bcrypt.CompareHashAndPassword([]byte(hashedPassword), []byte(req.Password)); err != nil {
		return nil, nil, ErrInvalidPassword
	}
	if user.VerificationStatus == "suspended" {
		return nil, nil, ErrAccountSuspended
	}

	// Update last login
	s.db.ExecContext(ctx, `UPDATE users SET last_login_at = NOW() WHERE id = $1`, user.ID)

	// Generate tokens
	tokens, err := s.generateTokenPair(&user)
	if err != nil {
		return nil, nil, err
	}

	// Normalize role for frontend
	if user.Role == "shop_owner" {
		user.Role = "buyer"
	} else if user.Role == "vendor" {
		user.Role = "seller"
	} else if user.Role == "driver" {
		user.Role = "driver"
	}

	return tokens, &user, nil
}

// RefreshToken generates new tokens from a valid refresh token
func (s *AuthService) RefreshToken(ctx context.Context, refreshToken string) (*TokenPair, error) {
	// Parse and validate refresh token
	token, err := jwt.Parse(refreshToken, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return []byte(s.jwtSecret), nil
	})

	if err != nil || !token.Valid {
		return nil, ErrInvalidToken
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return nil, ErrInvalidToken
	}

	// Verify token type
	tokenType, _ := claims["type"].(string)
	if tokenType != string(TokenTypeRefresh) {
		return nil, ErrInvalidToken
	}

	userID, ok := claims["user_id"].(float64)
	if !ok {
		return nil, ErrInvalidToken
	}

	// Get fresh user data (bypass cache: revocation must read truth)
	s.invalidateSession(int(userID))
	user, err := s.GetProfile(int(userID))
	if err != nil {
		return nil, err
	}

	// A password change bumps token_version, revoking older tokens.
	if tv, ok := claims["tv"].(float64); ok {
		if int(tv) != user.TokenVersion {
			return nil, ErrInvalidToken
		}
	} else if user.TokenVersion != 0 {
		return nil, ErrInvalidToken
	}

	if user.VerificationStatus == "suspended" {
		return nil, ErrAccountSuspended
	}

	// Rotate: revoke the presented token with a conditional UPDATE. Only
	// one request can flip a live row, so concurrent refreshes with the
	// same token cannot both mint a new pair.
	hash := hashRefreshToken(refreshToken)
	res, err := s.db.ExecContext(ctx, `
		UPDATE refresh_tokens SET revoked_at = NOW()
		WHERE token_hash = $1 AND user_id = $2 AND revoked_at IS NULL
	`, hash, user.ID)
	if err != nil {
		return nil, fmt.Errorf("failed to rotate refresh token: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		// Unknown token, or one that was already rotated. A token reused
		// well after rotation means someone kept a copy: revoke every
		// session for the user. Inside the grace window it is most likely
		// two tabs refreshing at once, and the other tab got the new pair.
		var revokedAt sql.NullTime
		err := s.db.QueryRowContext(ctx, `
			SELECT revoked_at FROM refresh_tokens WHERE token_hash = $1 AND user_id = $2
		`, hash, user.ID).Scan(&revokedAt)
		if err == nil && revokedAt.Valid && time.Since(revokedAt.Time) > refreshReuseGrace {
			_, _ = s.db.ExecContext(ctx, `
				UPDATE users SET token_version = COALESCE(token_version, 0) + 1, updated_at = NOW() WHERE id = $1
			`, user.ID)
			s.invalidateSession(user.ID)
		}
		return nil, ErrInvalidToken
	}

	return s.generateTokenPair(user)
}

// RevokeRefreshToken revokes a single refresh token (logout path).
// Unknown tokens are a successful no-op: logout must always succeed.
func (s *AuthService) RevokeRefreshToken(ctx context.Context, refreshToken string) {
	if refreshToken == "" {
		return
	}
	_, _ = s.db.ExecContext(ctx, `
		UPDATE refresh_tokens SET revoked_at = NOW()
		WHERE token_hash = $1 AND revoked_at IS NULL
	`, hashRefreshToken(refreshToken))
}

// hashRefreshToken identifies a refresh token row. SHA-256 (not bcrypt:
// fast indexed lookup) over the high-entropy JWT is sufficient.
func hashRefreshToken(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

// storeRefreshToken records an issued refresh token for rotation tracking.
func (s *AuthService) storeRefreshToken(userID int, refreshToken string, expiresAt time.Time) error {
	_, err := s.db.Exec(`
		INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
		VALUES ($1, $2, $3)
		ON CONFLICT (token_hash) DO NOTHING
	`, userID, hashRefreshToken(refreshToken), expiresAt)
	return err
}

// ChangePassword changes a user's password and revokes all existing tokens
// by bumping token_version.
func (s *AuthService) ChangePassword(ctx context.Context, userID int, currentPassword, newPassword string) error {
	if err := validatePasswordStrength(newPassword); err != nil {
		return err
	}

	// Get current password hash
	var hashedPassword string
	err := s.db.QueryRowContext(ctx, `SELECT password_hash FROM users WHERE id = $1`, userID).Scan(&hashedPassword)
	if err != nil {
		return ErrUserNotFound
	}

	// Verify current password
	if err := bcrypt.CompareHashAndPassword([]byte(hashedPassword), []byte(currentPassword)); err != nil {
		return ErrInvalidPassword
	}

	// Hash new password
	newHashedPassword, err := bcrypt.GenerateFromPassword([]byte(newPassword), passwordBcryptCost)
	if err != nil {
		return fmt.Errorf("failed to hash password: %w", err)
	}

	// Update password + bump token version to revoke all sessions
	_, err = s.db.ExecContext(ctx, `UPDATE users SET password_hash = $1, token_version = COALESCE(token_version, 0) + 1, updated_at = NOW() WHERE id = $2`, newHashedPassword, userID)
	if err != nil {
		return fmt.Errorf("failed to update password: %w", err)
	}

	s.invalidateSession(userID)

	return nil
}

// OTP limits: a code can be guessed at most maxOTPAttempts times, and a
// phone can be issued a new code at most once per otpResendInterval. With
// 6 digits that bounds brute force to 5 guesses a minute per phone.
const (
	maxOTPAttempts    = 5
	otpResendInterval = 60 * time.Second
)

// RequestOTP generates, hashes and stores a one-time code for phone and
// returns the plaintext so the caller can deliver it.
func (s *AuthService) RequestOTP(phone string) (string, error) {
	phone = normalizePhone(phone)
	if phone == "" {
		return "", ErrInvalidPhone // accounts without a phone would match
	}
	otp, err := generateOTP()
	if err != nil {
		return "", err
	}
	expiresAt := time.Now().Add(5 * time.Minute)

	hashedOTP, err := bcrypt.GenerateFromPassword([]byte(otp), bcrypt.DefaultCost)
	if err != nil {
		return "", fmt.Errorf("failed to hash OTP: %w", err)
	}

	// Re-issuing resets the attempt counter, so it is throttled per phone:
	// the upsert only fires when the previous code is old enough.
	res, err := s.db.Exec(`
INSERT INTO otp_codes (phone, code, expires_at, attempts, created_at)
VALUES ($1, $2, $3, 0, NOW())
ON CONFLICT (phone) DO UPDATE SET code = EXCLUDED.code, expires_at = EXCLUDED.expires_at, attempts = 0, created_at = NOW()
WHERE otp_codes.created_at < NOW() - make_interval(secs => $4)
`, phone, string(hashedOTP), expiresAt, otpResendInterval.Seconds())
	if err != nil {
		return "", fmt.Errorf("failed to store OTP: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return "", ErrOTPRateLimited
	}

	return otp, nil
}

// VerifyOTP checks code for phone and, on success, logs the user in.
func (s *AuthService) VerifyOTP(phone, code string) (*TokenPair, *User, error) {
	phone = normalizePhone(phone)
	if phone == "" {
		return nil, nil, ErrInvalidPhone // accounts without a phone would match
	}
	// Spend one attempt and read the hash in a single statement, so
	// concurrent guesses cannot exceed maxOTPAttempts.
	var storedHashedCode string
	err := s.db.QueryRow(`
UPDATE otp_codes SET attempts = attempts + 1
WHERE phone = $1 AND expires_at > NOW() AND attempts < $2
RETURNING code
`, phone, maxOTPAttempts).Scan(&storedHashedCode)
	if err == sql.ErrNoRows {
		return nil, nil, ErrInvalidOTP // unknown, expired or locked: same answer
	}
	if err != nil {
		return nil, nil, fmt.Errorf("failed to check OTP: %w", err)
	}

	if err := bcrypt.CompareHashAndPassword([]byte(storedHashedCode), []byte(code)); err != nil {
		return nil, nil, ErrInvalidOTP
	}

	// Consume the code. If a concurrent request already did, this one loses.
	res, err := s.db.Exec(`DELETE FROM otp_codes WHERE phone = $1 AND code = $2`, phone, storedHashedCode)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to consume OTP: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return nil, nil, ErrInvalidOTP
	}

	// Get or create user
	var user User
	err = s.db.QueryRow(`
SELECT id, phone, COALESCE(business_name, ''), verification_status, credit_limit, credit_used, 
       is_admin, vendor_id, created_at, COALESCE(token_version, 0)
FROM users WHERE REPLACE(REPLACE(phone, ' ', ''), '-', '') = ANY($2)
ORDER BY (phone = $1) DESC, id LIMIT 1
`, phone, pq.Array(phoneSpellings(phone))).Scan(&user.ID, &user.Phone, &user.BusinessName, &user.VerificationStatus,
		&user.CreditLimit, &user.CreditUsed, &user.IsAdmin, &user.VendorID, &user.CreatedAt, &user.TokenVersion)

	if err == sql.ErrNoRows {
		// Create new user. The table wants an email and a password: the address
		// is one that can never exist (RFC 2606), and an empty hash matches no
		// password, so only the phone opens this account.
		unique, err := randomJTI()
		if err != nil {
			return nil, nil, fmt.Errorf("failed to create user: %w", err)
		}
		err = s.db.QueryRow(`
INSERT INTO users (phone, email, password_hash, role, business_name, verification_status, credit_limit, credit_used, is_admin, created_at, updated_at)
VALUES ($1, $2, '', 'shop_owner', '', 'pending', 0, 0, false, NOW(), NOW())
RETURNING id, phone, verification_status, credit_limit, credit_used, is_admin, created_at
`, phone, "phone-"+unique+"@no-email.invalid").Scan(&user.ID, &user.Phone, &user.VerificationStatus, &user.CreditLimit,
			&user.CreditUsed, &user.IsAdmin, &user.CreatedAt)
		if err != nil {
			return nil, nil, fmt.Errorf("failed to create user: %w", err)
		}
	} else if err != nil {
		return nil, nil, err
	}

	// Generate JWT Pair
	tokens, err := s.generateTokenPair(&user)
	if err != nil {
		return nil, nil, err
	}

	return tokens, &user, nil
}

// Register completes a phone-OTP signup with the business details.
// It deliberately does not touch verification_status or credit_limit:
// verifying a business and granting credit are admin decisions.
func (s *AuthService) Register(userID int, businessName, address string) (*User, error) {
	var user User
	err := s.db.QueryRow(`
UPDATE users
SET business_name = $1, delivery_address = $2, updated_at = NOW()
WHERE id = $3
RETURNING id, COALESCE(phone, ''), COALESCE(business_name, ''), COALESCE(verification_status, 'pending'),
          COALESCE(credit_limit, 0), COALESCE(credit_used, 0), COALESCE(is_admin, false), vendor_id, created_at
`, businessName, address, userID).Scan(
		&user.ID, &user.Phone, &user.BusinessName, &user.VerificationStatus,
		&user.CreditLimit, &user.CreditUsed, &user.IsAdmin, &user.VendorID, &user.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("failed to update user: %w", err)
	}
	s.invalidateSession(userID)
	return &user, nil
}

// GetProfile returns user profile (Redis-cached for 5 minutes)
func (s *AuthService) GetProfile(userID int) (*User, error) {
	if u, ok := s.cachedSession(userID); ok {
		return u, nil
	}

	var user User
	var deliveryAddress sql.NullString // Handle nullable delivery_address
	var ownerName sql.NullString       // Handle nullable owner_name

	err := s.db.QueryRow(`
			SELECT id, email, COALESCE(phone, ''), COALESCE(business_name, ''), owner_name, role, verification_status, credit_limit, credit_used,
			       is_admin, vendor_id, delivery_address, referred_by_vendor_id, created_at, COALESCE(token_version, 0)
			FROM users WHERE id = $1
		`, userID).Scan(&user.ID, &user.Email, &user.Phone, &user.BusinessName, &ownerName, &user.Role, &user.VerificationStatus,
		&user.CreditLimit, &user.CreditUsed, &user.IsAdmin, &user.VendorID,
		&deliveryAddress, &user.ReferredByVendorID, &user.CreatedAt, &user.TokenVersion)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, ErrUserNotFound
		}
		return nil, fmt.Errorf("failed to get user profile: %w", err)
	}

	if deliveryAddress.Valid {
		user.DeliveryAddress = deliveryAddress.String
	}
	if ownerName.Valid {
		user.OwnerName = ownerName.String
	}
	// Normalize role for frontend
	if user.Role == "shop_owner" {
		user.Role = "buyer"
	} else if user.Role == "vendor" {
		user.Role = "seller"
	} else if user.Role == "driver" {
		user.Role = "driver"
	}

	s.cacheSession(&user)

	return &user, nil
}

// UpdateProfile updates user profile
func (s *AuthService) UpdateProfile(userID int, businessName, ownerName, phone, address string) (*User, error) {
	var user User
	err := s.db.QueryRow(`
UPDATE users 
SET business_name = $1, owner_name = $2, phone = $3, delivery_address = $4, updated_at = NOW()
WHERE id = $5
RETURNING id, email, phone, business_name, owner_name, delivery_address, verification_status, credit_limit, credit_used, is_admin, vendor_id, created_at
`, businessName, ownerName, normalizePhone(phone), address, userID).Scan(
		&user.ID, &user.Email, &user.Phone, &user.BusinessName, &user.OwnerName, &user.DeliveryAddress, &user.VerificationStatus,
		&user.CreditLimit, &user.CreditUsed, &user.IsAdmin, &user.VendorID, &user.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("failed to update user: %w", err)
	}
	s.invalidateSession(userID)
	return &user, nil
}

// ValidateToken validates a JWT and returns the user
func (s *AuthService) ValidateToken(tokenString string) (*User, error) {
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return []byte(s.jwtSecret), nil
	})

	if err != nil {
		if errors.Is(err, jwt.ErrTokenExpired) {
			return nil, fmt.Errorf("token expired: %w", err)
		}
		return nil, ErrInvalidToken
	}

	if !token.Valid {
		return nil, ErrInvalidToken
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return nil, ErrInvalidToken
	}

	// Validate token type - should be access token
	tokenType, _ := claims["type"].(string)
	if tokenType != "" && tokenType != string(TokenTypeAccess) {
		return nil, ErrInvalidToken
	}

	userID, ok := claims["user_id"].(float64)
	if !ok {
		return nil, ErrInvalidToken
	}

	user, err := s.GetProfile(int(userID))
	if err != nil {
		return nil, err
	}

	// Token revocation check: password change bumps token_version.
	if tv, ok := claims["tv"].(float64); ok {
		if int(tv) != user.TokenVersion {
			return nil, ErrInvalidToken
		}
	} else {
		// Legacy tokens without tv claim are only accepted when version is 0
		if user.TokenVersion != 0 {
			return nil, ErrInvalidToken
		}
	}

	if user.VerificationStatus == "suspended" {
		return nil, ErrAccountSuspended
	}

	return user, nil
}

// AdminListDrivers returns all driver users
func (s *AuthService) AdminListDrivers(ctx context.Context) ([]User, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT id, email, COALESCE(phone, ''), COALESCE(business_name, ''), COALESCE(owner_name, ''), role, verification_status
		FROM users
		WHERE role = 'driver'
		ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var drivers []User
	for rows.Next() {
		var u User
		var email sql.NullString
		err := rows.Scan(&u.ID, &email, &u.Phone, &u.BusinessName, &u.OwnerName, &u.Role, &u.VerificationStatus)
		if err != nil {
			return nil, err
		}
		if email.Valid {
			u.Email = email.String
		}
		drivers = append(drivers, u)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return drivers, nil
}

// generateTokenPair creates access and refresh tokens for the user
func (s *AuthService) generateTokenPair(user *User) (*TokenPair, error) {
	now := time.Now()
	expiresAt := now.Add(s.accessTokenDuration)

	// Access token claims (tv = token version for revocation)
	accessClaims := jwt.MapClaims{
		"user_id": user.ID,
		"email":   user.Email,
		"phone":   user.Phone,
		"type":    string(TokenTypeAccess),
		"tv":      user.TokenVersion,
		"exp":     expiresAt.Unix(),
		"iat":     now.Unix(),
	}

	accessToken := jwt.NewWithClaims(jwt.SigningMethodHS256, accessClaims)
	accessTokenString, err := accessToken.SignedString([]byte(s.jwtSecret))
	if err != nil {
		return nil, fmt.Errorf("failed to sign access token: %w", err)
	}

	// Refresh token claims (tv = token version for revocation, jti = unique
	// nonce so every issuance differs even within the same second — required
	// for rotation to invalidate the presenting token).
	jti, err := randomJTI()
	if err != nil {
		return nil, fmt.Errorf("failed to generate token id: %w", err)
	}
	refreshClaims := jwt.MapClaims{
		"user_id": user.ID,
		"type":    string(TokenTypeRefresh),
		"tv":      user.TokenVersion,
		"jti":     jti,
		"exp":     now.Add(s.refreshTokenDuration).Unix(),
		"iat":     now.Unix(),
	}

	refreshToken := jwt.NewWithClaims(jwt.SigningMethodHS256, refreshClaims)
	refreshTokenString, err := refreshToken.SignedString([]byte(s.jwtSecret))
	if err != nil {
		return nil, fmt.Errorf("failed to sign refresh token: %w", err)
	}

	// Record the refresh token so rotation can track it. A store failure
	// fails issuance: an untracked token could never be rotated or revoked.
	if err := s.storeRefreshToken(user.ID, refreshTokenString, now.Add(s.refreshTokenDuration)); err != nil {
		return nil, fmt.Errorf("failed to store refresh token: %w", err)
	}

	return &TokenPair{
		AccessToken:  accessTokenString,
		RefreshToken: refreshTokenString,
		ExpiresAt:    expiresAt,
		TokenType:    "Bearer",
	}, nil
}

// generateToken creates a JWT for the user (for backwards compatibility with OTP flow)

// randomJTI generates a unique token ID for refresh-token rotation.
func randomJTI() (string, error) {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		return "", err
	}
	return hex.EncodeToString(b[:]), nil
}

// generateOTP returns a uniformly random 6-digit code. There is no
// fallback: if the CSPRNG fails we refuse to issue a guessable code.
func generateOTP() (string, error) {
	n, err := rand.Int(rand.Reader, big.NewInt(1000000))
	if err != nil {
		return "", fmt.Errorf("failed to generate OTP: %w", err)
	}
	return fmt.Sprintf("%06d", n.Int64()), nil
}
