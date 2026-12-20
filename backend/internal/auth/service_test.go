package auth

import (
	"bytes"
	"context"
	"crypto/sha256"
	"errors"
	"sync"
	"testing"
	"time"

	"golang.org/x/crypto/bcrypt"
)

type memoryAccount struct {
	user         User
	passwordHash []byte
	dateOfBirth  string
}

type memoryAuthStore struct {
	mu       sync.Mutex
	accounts map[string]memoryAccount
	sessions map[string]User
	attempts int
	rateErr  error
}

func newMemoryAuthStore() *memoryAuthStore {
	return &memoryAuthStore{
		accounts: make(map[string]memoryAccount),
		sessions: make(map[string]User),
	}
}

func (store *memoryAuthStore) SetCountry(_ context.Context, owner, code string, onlyIfMissing bool) (string, error) {
	store.mu.Lock()
	defer store.mu.Unlock()
	for phone, account := range store.accounts {
		if account.user.ID != owner {
			continue
		}
		if !onlyIfMissing || account.user.CountryCode == "" {
			account.user.CountryCode = code
			store.accounts[phone] = account
		}
		return account.user.CountryCode, nil
	}
	return "", ErrUnauthenticated
}

func (store *memoryAuthStore) RecordPasswordAttempt(_ context.Context, _, _ string, _ time.Time) error {
	store.mu.Lock()
	defer store.mu.Unlock()
	store.attempts++
	return store.rateErr
}

func (store *memoryAuthStore) CreatePasswordAccount(
	_ context.Context, profile Profile, passwordHash []byte, session SessionRecord,
) (User, error) {
	store.mu.Lock()
	defer store.mu.Unlock()
	if _, exists := store.accounts[profile.PhoneNumber]; exists {
		return User{}, ErrAccountExists
	}
	user := User{ID: session.UserID, FullName: profile.FullName, Entitlement: EntitlementStandard, PhoneNumber: profile.PhoneNumber}
	store.accounts[profile.PhoneNumber] = memoryAccount{user: user, passwordHash: append([]byte(nil), passwordHash...), dateOfBirth: profile.DateOfBirth}
	store.sessions[string(session.TokenHash)] = user
	return user, nil
}

func (store *memoryAuthStore) PasswordCredential(_ context.Context, phone string) (User, []byte, error) {
	store.mu.Lock()
	defer store.mu.Unlock()
	account, ok := store.accounts[phone]
	if !ok {
		return User{}, nil, ErrInvalidCredentials
	}
	return account.user, append([]byte(nil), account.passwordHash...), nil
}

func (store *memoryAuthStore) CreatePasswordSession(_ context.Context, session SessionRecord, expected []byte) error {
	store.mu.Lock()
	defer store.mu.Unlock()
	for _, account := range store.accounts {
		if account.user.ID == session.UserID && bytes.Equal(expected, account.passwordHash) {
			store.sessions[string(session.TokenHash)] = account.user
			return nil
		}
	}
	return ErrInvalidCredentials
}

func (store *memoryAuthStore) RecoverPassword(_ context.Context, phone, dob string, updated []byte, _ time.Time) error {
	store.mu.Lock()
	defer store.mu.Unlock()
	account, ok := store.accounts[phone]
	if !ok || dob != account.dateOfBirth {
		return ErrRecoveryMismatch
	}
	account.passwordHash = updated
	store.accounts[phone] = account
	for token, user := range store.sessions {
		if user.ID == account.user.ID {
			delete(store.sessions, token)
		}
	}
	return nil
}

func (store *memoryAuthStore) PasswordHash(_ context.Context, userID string) ([]byte, error) {
	store.mu.Lock()
	defer store.mu.Unlock()
	for _, account := range store.accounts {
		if account.user.ID == userID {
			return append([]byte(nil), account.passwordHash...), nil
		}
	}
	return nil, ErrUnauthenticated
}

func (store *memoryAuthStore) UpdatePassword(_ context.Context, userID string, expected, updated []byte) error {
	store.mu.Lock()
	defer store.mu.Unlock()
	for phone, account := range store.accounts {
		if account.user.ID != userID {
			continue
		}
		if !bytes.Equal(account.passwordHash, expected) {
			return ErrPasswordChanged
		}
		account.passwordHash = append([]byte(nil), updated...)
		store.accounts[phone] = account
		return nil
	}
	return ErrUnauthenticated
}

func (store *memoryAuthStore) ResolveSession(_ context.Context, hash []byte, _ time.Time) (User, error) {
	store.mu.Lock()
	defer store.mu.Unlock()
	user, ok := store.sessions[string(hash)]
	if !ok {
		return User{}, ErrUnauthenticated
	}
	return user, nil
}

func (store *memoryAuthStore) RevokeSession(_ context.Context, hash []byte, _ time.Time) error {
	store.mu.Lock()
	defer store.mu.Unlock()
	delete(store.sessions, string(hash))
	return nil
}

func TestRegisterAndLoginWithPassword(t *testing.T) {
	store := newMemoryAuthStore()
	service, err := NewService(store)
	if err != nil {
		t.Fatal(err)
	}
	service.now = func() time.Time { return time.Date(2026, 12, 10, 12, 0, 0, 0, time.UTC) }
	profile := Profile{FullName: "Ada Lovelace", DateOfBirth: "1815-12-10", PhoneNumber: "+2348012345678"}
	const password = "padi06"
	created, err := service.Register(context.Background(), profile, password, "127.0.0.1")
	if err != nil {
		t.Fatalf("Register() error = %v", err)
	}
	if created.Token == "" || created.User.FullName != profile.FullName ||
		!created.ExpiresAt.Equal(service.now().Add(sessionLifetime)) {
		t.Fatalf("Register() session = %+v", created)
	}
	if bytes.Contains([]byte(created.Token), []byte(password)) {
		t.Fatal("session token contains the password")
	}
	stored, hash, err := store.PasswordCredential(context.Background(), profile.PhoneNumber)
	if err != nil || stored.ID != created.User.ID || bcrypt.CompareHashAndPassword(hash, []byte(password)) != nil {
		t.Fatal("registration did not persist a password hash and account")
	}

	loggedIn, err := service.Login(context.Background(), profile.PhoneNumber, password, "127.0.0.1")
	if err != nil || loggedIn.User.ID != created.User.ID {
		t.Fatalf("Login() = %+v, %v", loggedIn, err)
	}
	user, err := service.Authenticate(context.Background(), loggedIn.Token)
	if err != nil || user.ID != created.User.ID {
		t.Fatalf("Authenticate() = %+v, %v", user, err)
	}
	if err := service.Logout(context.Background(), loggedIn.Token); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Authenticate(context.Background(), loggedIn.Token); !errors.Is(err, ErrUnauthenticated) {
		t.Fatalf("Authenticate() after logout error = %v", err)
	}
}

func TestLoginDoesNotRevealUnknownOrLegacyAccounts(t *testing.T) {
	store := newMemoryAuthStore()
	service, err := NewService(store)
	if err != nil {
		t.Fatal(err)
	}
	_, err = service.Login(context.Background(), "+2348012345678", "incorrect password", "")
	if !errors.Is(err, ErrInvalidCredentials) {
		t.Fatalf("unknown account login error = %v", err)
	}
	store.accounts["+2348012345678"] = memoryAccount{user: User{
		ID: "legacy-user", FullName: "Legacy User", PhoneNumber: "+2348012345678",
	}}
	_, err = service.Login(context.Background(), "+2348012345678", "incorrect password", "")
	if !errors.Is(err, ErrInvalidCredentials) {
		t.Fatalf("legacy account login error = %v", err)
	}
}

func TestRegistrationValidationAndDuplicatePhone(t *testing.T) {
	service, err := NewService(newMemoryAuthStore())
	if err != nil {
		t.Fatal(err)
	}
	ctx := context.Background()
	profile := Profile{FullName: "Ada Lovelace", DateOfBirth: "1815-12-10", PhoneNumber: "+2348012345678"}
	if _, err := service.Register(ctx, profile, "short", ""); !errors.Is(err, ErrInvalidPassword) {
		t.Fatalf("weak password error = %v", err)
	}
	if _, err := service.Register(ctx, Profile{}, "correct horse battery", ""); !errors.Is(err, ErrInvalidProfile) {
		t.Fatalf("invalid profile error = %v", err)
	}
	if _, err := service.Register(ctx, profile, "correct horse battery", ""); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Register(ctx, profile, "another correct password", ""); !errors.Is(err, ErrAccountExists) {
		t.Fatalf("duplicate phone error = %v", err)
	}
}

func TestSetPasswordMigratesLegacySessionAndRequiresCurrentPasswordAfterward(t *testing.T) {
	store := newMemoryAuthStore()
	profile := Profile{FullName: "Legacy User", DateOfBirth: "1990-01-01", PhoneNumber: "+2348012345678"}
	store.accounts[profile.PhoneNumber] = memoryAccount{user: User{
		ID: "legacy-user", FullName: profile.FullName, PhoneNumber: profile.PhoneNumber,
	}}
	service, err := NewService(store)
	if err != nil {
		t.Fatal(err)
	}
	if err := service.SetPassword(context.Background(), "legacy-user", profile.PhoneNumber, "", "legacy account password", "127.0.0.1"); err != nil {
		t.Fatalf("SetPassword() for legacy account = %v", err)
	}
	if _, err := service.Login(context.Background(), profile.PhoneNumber, "legacy account password", "127.0.0.1"); err != nil {
		t.Fatalf("Login() after migration = %v", err)
	}
	if err := service.SetPassword(context.Background(), "legacy-user", profile.PhoneNumber, "wrong current password", "new006", "127.0.0.1"); !errors.Is(err, ErrInvalidCredentials) {
		t.Fatalf("SetPassword() with incorrect current password = %v", err)
	}
	if err := service.SetPassword(context.Background(), "legacy-user", profile.PhoneNumber, "legacy account password", "new006", "127.0.0.1"); err != nil {
		t.Fatalf("SetPassword() with correct current password = %v", err)
	}
	if _, err := service.Login(context.Background(), profile.PhoneNumber, "legacy account password", "127.0.0.1"); !errors.Is(err, ErrInvalidCredentials) {
		t.Fatalf("old password login error = %v", err)
	}
	if _, err := service.Login(context.Background(), profile.PhoneNumber, "new006", "127.0.0.1"); err != nil {
		t.Fatalf("new password login error = %v", err)
	}
}

func TestPasswordAttemptsSurfaceRateLimit(t *testing.T) {
	store := newMemoryAuthStore()
	store.rateErr = ErrRateLimited
	service, err := NewService(store)
	if err != nil {
		t.Fatal(err)
	}
	_, err = service.Login(context.Background(), "+2348012345678", "correct horse battery", "127.0.0.1")
	if !errors.Is(err, ErrRateLimited) {
		t.Fatalf("Login() rate limit error = %v", err)
	}
}

func TestPasswordValidation(t *testing.T) {
	for _, test := range []struct {
		password string
		valid    bool
	}{
		{"", false},
		{"short", false},
		{"àbẹ̀rẹ", true},
		{"padi06", true},
		{"            ", false},
		{"correct horse battery", true},
		{string(bytes.Repeat([]byte("x"), maxPasswordBytes)), true},
		{string(bytes.Repeat([]byte("x"), maxPasswordBytes+1)), false},
		{string([]byte{0xff}), false},
	} {
		err := ValidatePassword(test.password)
		if (err == nil) != test.valid {
			t.Errorf("ValidatePassword(%q) error = %v, valid = %v", test.password, err, test.valid)
		}
	}
}

func TestSessionTokensAreStoredAsHashes(t *testing.T) {
	store := newMemoryAuthStore()
	service, err := NewService(store)
	if err != nil {
		t.Fatal(err)
	}
	session, err := service.Register(context.Background(), Profile{
		FullName: "Ada Lovelace", DateOfBirth: "1815-12-10", PhoneNumber: "+2348012345678",
	}, "correct horse battery", "")
	if err != nil {
		t.Fatal(err)
	}
	hash := sha256.Sum256([]byte(session.Token))
	user, err := store.ResolveSession(context.Background(), hash[:], time.Now())
	if err != nil || user.ID != session.User.ID {
		t.Fatal("session token hash was not stored for the account")
	}
}
