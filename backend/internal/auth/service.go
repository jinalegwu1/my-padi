package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"fmt"
	"strings"
	"time"
	"unicode/utf8"

	"golang.org/x/crypto/bcrypt"
)

const (
	sessionLifetime  = 30 * 24 * time.Hour
	minPasswordRunes = 6
	maxPasswordBytes = 72
	passwordHashCost = 12

	EntitlementStandard = "standard"
	EntitlementPremium  = "premium"
)

var (
	ErrAccountExists      = errors.New("an account already exists for this phone number")
	ErrInvalidCredentials = errors.New("phone number or password is incorrect")
	ErrRecoveryMismatch   = errors.New("the account recovery details do not match")
	ErrInvalidPassword    = fmt.Errorf("password must contain at least %d characters and no more than %d bytes", minPasswordRunes, maxPasswordBytes)
	ErrPasswordChanged    = errors.New("password changed before this request completed")
	ErrRateLimited        = errors.New("authentication request rate limit reached")
	ErrUnauthenticated    = errors.New("session is invalid or expired")
	ErrInvalidProfile     = errors.New("authentication profile is invalid")
)

type User struct {
	ID          string `json:"id"`
	FullName    string `json:"full_name"`
	CountryCode string `json:"country_code,omitempty"`
	Entitlement string `json:"entitlement"`
	PhoneNumber string `json:"-"`
}

type Session struct {
	Token     string    `json:"token"`
	ExpiresAt time.Time `json:"expires_at"`
	User      User      `json:"user"`
}

type SessionRecord struct {
	TokenHash []byte
	UserID    string
	ExpiresAt time.Time
}

type Store interface {
	SetCountry(context.Context, string, string, bool) (string, error)
	RecordPasswordAttempt(context.Context, string, string, time.Time) error
	CreatePasswordAccount(context.Context, Profile, []byte, SessionRecord) (User, error)
	PasswordCredential(context.Context, string) (User, []byte, error)
	CreatePasswordSession(context.Context, SessionRecord, []byte) error
	RecoverPassword(context.Context, string, string, []byte, time.Time) error
	PasswordHash(context.Context, string) ([]byte, error)
	UpdatePassword(context.Context, string, []byte, []byte) error
	ResolveSession(context.Context, []byte, time.Time) (User, error)
	RevokeSession(context.Context, []byte, time.Time) error
}

type Service struct {
	store     Store
	dummyHash []byte
	now       func() time.Time
}

func NewService(store Store) (*Service, error) {
	if store == nil {
		return nil, errors.New("authentication store is required")
	}
	dummyHash, err := bcrypt.GenerateFromPassword([]byte("not-a-real-padi-password"), passwordHashCost)
	if err != nil {
		return nil, fmt.Errorf("prepare password verification: %w", err)
	}
	return &Service{store: store, dummyHash: dummyHash, now: time.Now}, nil
}

func (service *Service) Register(ctx context.Context, profile Profile, password, sourceIP string) (Session, error) {
	normalized, err := NormalizeProfile(profile, service.now())
	if err != nil {
		return Session{}, fmt.Errorf("%w: %v", ErrInvalidProfile, err)
	}
	if err := ValidatePassword(password); err != nil {
		return Session{}, err
	}
	if err := service.store.RecordPasswordAttempt(ctx, normalized.PhoneNumber, sourceIP, service.now().UTC()); err != nil {
		return Session{}, err
	}
	passwordHash, err := bcrypt.GenerateFromPassword([]byte(password), passwordHashCost)
	if err != nil {
		return Session{}, fmt.Errorf("hash account password: %w", err)
	}
	userID, err := randomString(24)
	if err != nil {
		return Session{}, fmt.Errorf("create user id: %w", err)
	}
	session, record, err := service.newSession(userID)
	if err != nil {
		return Session{}, err
	}
	user, err := service.store.CreatePasswordAccount(ctx, normalized, passwordHash, record)
	if err != nil {
		return Session{}, err
	}
	user.Entitlement = normalizeEntitlement(user.Entitlement)
	session.User = user
	return session, nil
}

func (service *Service) Login(ctx context.Context, phoneNumber, password, sourceIP string) (Session, error) {
	if !ValidPhoneNumber(phoneNumber) {
		return Session{}, fmt.Errorf("%w: phone number must use E.164 format", ErrInvalidProfile)
	}
	if err := ValidatePassword(password); err != nil {
		return Session{}, err
	}
	if err := service.store.RecordPasswordAttempt(ctx, phoneNumber, sourceIP, service.now().UTC()); err != nil {
		return Session{}, err
	}
	user, passwordHash, err := service.store.PasswordCredential(ctx, phoneNumber)
	if errors.Is(err, ErrInvalidCredentials) || err == nil && len(passwordHash) == 0 {
		_ = bcrypt.CompareHashAndPassword(service.dummyHash, []byte(password))
		return Session{}, ErrInvalidCredentials
	}
	if err != nil {
		return Session{}, err
	}
	if bcrypt.CompareHashAndPassword(passwordHash, []byte(password)) != nil {
		return Session{}, ErrInvalidCredentials
	}
	session, record, err := service.newSession(user.ID)
	if err != nil {
		return Session{}, err
	}
	if err := service.store.CreatePasswordSession(ctx, record, passwordHash); err != nil {
		return Session{}, err
	}
	user.Entitlement = normalizeEntitlement(user.Entitlement)
	session.User = user
	return session, nil
}

// SetPassword allows a signed-in legacy account to establish its first password.
// Accounts that already have a password must prove it before changing it.
func (service *Service) SetPassword(
	ctx context.Context,
	userID, phoneNumber, currentPassword, newPassword, sourceIP string,
) error {
	if err := ValidatePassword(newPassword); err != nil {
		return err
	}
	if err := service.store.RecordPasswordAttempt(ctx, phoneNumber, sourceIP, service.now().UTC()); err != nil {
		return err
	}
	currentHash, err := service.store.PasswordHash(ctx, userID)
	if err != nil {
		return err
	}
	if len(currentHash) == 0 {
		if currentPassword != "" {
			return ErrInvalidCredentials
		}
	} else if bcrypt.CompareHashAndPassword(currentHash, []byte(currentPassword)) != nil {
		return ErrInvalidCredentials
	}
	newHash, err := bcrypt.GenerateFromPassword([]byte(newPassword), passwordHashCost)
	if err != nil {
		return fmt.Errorf("hash account password: %w", err)
	}
	return service.store.UpdatePassword(ctx, userID, currentHash, newHash)
}

func ValidatePassword(password string) error {
	if !utf8.ValidString(password) || utf8.RuneCountInString(password) < minPasswordRunes ||
		len(password) > maxPasswordBytes || strings.TrimSpace(password) == "" {
		return ErrInvalidPassword
	}
	return nil
}

func (service *Service) newSession(userID string) (Session, SessionRecord, error) {
	token, err := randomString(32)
	if err != nil {
		return Session{}, SessionRecord{}, fmt.Errorf("create session token: %w", err)
	}
	expiresAt := service.now().UTC().Add(sessionLifetime)
	tokenHash := sha256.Sum256([]byte(token))
	return Session{
			Token:     token,
			ExpiresAt: expiresAt,
			User:      User{ID: userID},
		}, SessionRecord{
			TokenHash: tokenHash[:],
			UserID:    userID,
			ExpiresAt: expiresAt,
		}, nil
}

func (service *Service) Authenticate(ctx context.Context, token string) (User, error) {
	hash := sessionTokenHash(token)
	if hash == nil {
		return User{}, ErrUnauthenticated
	}
	user, err := service.store.ResolveSession(ctx, hash, service.now().UTC())
	if err != nil {
		return User{}, err
	}
	user.Entitlement = normalizeEntitlement(user.Entitlement)
	return user, nil
}

func normalizeEntitlement(value string) string {
	if value == EntitlementPremium {
		return EntitlementPremium
	}
	return EntitlementStandard
}

func (service *Service) Logout(ctx context.Context, token string) error {
	hash := sessionTokenHash(token)
	if hash == nil {
		return ErrUnauthenticated
	}
	return service.store.RevokeSession(ctx, hash, service.now().UTC())
}

func sessionTokenHash(token string) []byte {
	tokenBytes, err := base64.RawURLEncoding.DecodeString(token)
	if err != nil || len(tokenBytes) != 32 {
		return nil
	}
	hash := sha256.Sum256([]byte(token))
	return hash[:]
}

// SetCountry updates only the account resolved by the authenticated handler.
func (service *Service) SetCountry(ctx context.Context, owner, code string, onlyIfMissing bool) (string, error) {
	return service.store.SetCountry(ctx, owner, code, onlyIfMissing)
}

func randomString(size int) (string, error) {
	data := make([]byte, size)
	if _, err := rand.Read(data); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(data), nil
}
