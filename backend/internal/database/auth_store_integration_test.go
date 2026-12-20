package database

import (
	"context"
	"errors"
	"fmt"
	"os"
	"testing"
	"time"

	"github.com/jinalegwu1/my-padi/backend/internal/ai"
	"github.com/jinalegwu1/my-padi/backend/internal/auth"
)

func TestPostgresAuthenticationAndUsageIntegration(t *testing.T) {
	databaseURL := os.Getenv("PADI_TEST_DATABASE_URL")
	if databaseURL == "" {
		t.Skip("set PADI_TEST_DATABASE_URL to an explicitly disposable PostgreSQL database")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	db, err := Open(ctx, databaseURL)
	if err != nil {
		t.Fatalf("open explicitly configured test database: %v", err)
	}
	defer db.Close()
	if err := Migrate(ctx, db); err != nil {
		t.Fatalf("apply schema migrations to test database: %v", err)
	}

	phoneNumber := fmt.Sprintf("+1%010d", time.Now().UnixNano()%10_000_000_000)
	provider := fmt.Sprintf("integration-%d", time.Now().UnixNano())
	defer func() {
		_, _ = db.ExecContext(context.Background(), `DELETE FROM users WHERE phone_number = $1`, phoneNumber)
		_, _ = db.ExecContext(context.Background(), `DELETE FROM auth_password_attempts WHERE phone_number = $1`, phoneNumber)
		_, _ = db.ExecContext(context.Background(), `DELETE FROM ai_provider_usage_periods WHERE provider = $1`, provider)
	}()

	store, err := NewAuthStore(ctx, db)
	if err != nil {
		t.Fatalf("NewAuthStore() error = %v", err)
	}
	service, err := auth.NewService(store)
	if err != nil {
		t.Fatalf("NewService() error = %v", err)
	}
	const password = "padi06"
	session, err := service.Register(ctx, auth.Profile{
		FullName: "Integration Test", DateOfBirth: "1990-01-01", PhoneNumber: phoneNumber,
	}, password, "127.0.0.1")
	if err != nil {
		t.Fatalf("Register() error = %v", err)
	}
	user, err := service.Authenticate(ctx, session.Token)
	if err != nil {
		t.Fatalf("Authenticate() error = %v", err)
	}
	if user.ID != session.User.ID || user.FullName != "Integration Test" {
		t.Fatalf("authenticated user = %+v, want registration profile", user)
	}
	if session.User.Entitlement != auth.EntitlementStandard || user.Entitlement != auth.EntitlementStandard {
		t.Fatalf("new account entitlement = %q / %q, want standard", session.User.Entitlement, user.Entitlement)
	}
	if _, err := db.ExecContext(ctx, `UPDATE users SET entitlement = 'premium' WHERE id = $1`, user.ID); err != nil {
		t.Fatalf("set premium entitlement: %v", err)
	}
	premiumUser, err := service.Authenticate(ctx, session.Token)
	if err != nil || premiumUser.Entitlement != auth.EntitlementPremium {
		t.Fatalf("resolved entitlement = %q, err = %v, want premium", premiumUser.Entitlement, err)
	}
	for _, step := range []struct {
		code string
		seed bool
		want string
	}{
		{"NG", true, "NG"}, {"US", true, "NG"}, {"GH", false, "GH"},
	} {
		if got, err := service.SetCountry(ctx, user.ID, step.code, step.seed); err != nil || got != step.want {
			t.Fatal("country profile did not persist", err)
		}
		resolved, err := service.Authenticate(ctx, session.Token)
		if err != nil || resolved.CountryCode != step.want || resolved.PhoneNumber != phoneNumber {
			t.Fatal("account fields did not survive session resolution", err)
		}
	}
	if err := service.Logout(ctx, session.Token); err != nil {
		t.Fatalf("Logout() error = %v", err)
	}
	if _, err := service.Authenticate(ctx, session.Token); !errors.Is(err, auth.ErrUnauthenticated) {
		t.Fatalf("Authenticate() after logout error = %v, want unauthenticated", err)
	}
	if _, err := service.Login(ctx, phoneNumber, "wrong!", "127.0.0.1"); !errors.Is(err, auth.ErrInvalidCredentials) {
		t.Fatalf("Login() with wrong password error = %v, want invalid credentials", err)
	}
	signedIn, err := service.Login(ctx, phoneNumber, password, "127.0.0.1")
	if err != nil {
		t.Fatalf("Login() with six-character password: %v", err)
	}
	if signedIn.User.ID != user.ID || signedIn.Token == session.Token {
		t.Fatal("sign-in did not issue a fresh session for the registered account")
	}
	if signedIn.User.Entitlement != auth.EntitlementPremium {
		t.Fatalf("login entitlement = %q, want premium", signedIn.User.Entitlement)
	}
	recovery := auth.PasswordRecovery{PhoneNumber: phoneNumber, DateOfBirth: "1991-01-01", Password: "fresh6"}
	if err := service.RecoverPassword(ctx, recovery, ""); !errors.Is(err, auth.ErrRecoveryMismatch) {
		t.Fatalf("RecoverPassword() with wrong birth date: %v", err)
	}
	recovery.DateOfBirth = "1990-01-01"
	if err := service.RecoverPassword(ctx, recovery, ""); err != nil {
		t.Fatalf("RecoverPassword(): %v", err)
	}
	if _, err := service.Authenticate(ctx, signedIn.Token); !errors.Is(err, auth.ErrUnauthenticated) {
		t.Fatal("the previous PostgreSQL session remained active after a reset")
	}
	if _, err := service.Login(ctx, phoneNumber, recovery.Password, ""); err != nil {
		t.Fatalf("Login() after recovery: %v", err)
	}

	limiter, err := NewAIUsageLimiter(ctx, db)
	if err != nil {
		t.Fatalf("NewAIUsageLimiter() error = %v", err)
	}
	limits := ai.UsageLimits{
		RequestsPerDay: 1, RequestsPerMonth: 1,
		TokenUnitsPerDay: 100, TokenUnitsPerMonth: 100,
	}
	now := time.Now().UTC()
	if err := limiter.Reserve(ctx, provider, 20, limits, now); err != nil {
		t.Fatalf("Reserve() error = %v", err)
	}
	if err := limiter.RecordUsage(ctx, provider, ai.Usage{InputTokens: 10, OutputTokens: 5}, now); err != nil {
		t.Fatalf("RecordUsage() error = %v", err)
	}
	if err := limiter.Reserve(ctx, provider, 1, limits, now); !errors.Is(err, ai.ErrUsageLimitReached) {
		t.Fatalf("Reserve() after cap error = %v, want usage limit reached", err)
	}
}
