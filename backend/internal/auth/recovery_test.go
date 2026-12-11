package auth

import (
	"context"
	"errors"
	"testing"
)

func TestRecoveryMatchesRegisteredPhoneAndBirthDate(t *testing.T) {
	ctx := context.Background()
	store := newMemoryAuthStore()
	service, err := NewService(store)
	if err != nil {
		t.Fatal(err)
	}
	profile := Profile{FullName: "Test Person", PhoneNumber: "+12025550129", DateOfBirth: "1990-02-03"}
	other, err := service.Register(ctx, Profile{FullName: "Other Person", PhoneNumber: "+12025550130", DateOfBirth: profile.DateOfBirth}, "other6", "")
	if err != nil {
		t.Fatal(err)
	}
	original, err := service.Register(ctx, profile, "first6", "")
	if err != nil {
		t.Fatal(err)
	}
	input := PasswordRecovery{PhoneNumber: profile.PhoneNumber, DateOfBirth: profile.DateOfBirth, Password: "new006"}
	for _, trial := range []struct{ phone, date string }{
		{profile.PhoneNumber, "1990-02-04"},
		{"+12025550131", profile.DateOfBirth},
		{profile.PhoneNumber, ""},
	} {
		attempt := input
		attempt.PhoneNumber, attempt.DateOfBirth = trial.phone, trial.date
		if err := service.RecoverPassword(ctx, attempt, ""); !errors.Is(err, ErrRecoveryMismatch) {
			t.Fatalf("mismatched details error = %v", err)
		}
	}
	store.rateErr = ErrRateLimited
	if err := service.RecoverPassword(ctx, input, ""); !errors.Is(err, ErrRateLimited) {
		t.Fatalf("rate limited recovery error = %v", err)
	}
	store.rateErr = nil
	if _, err := service.Authenticate(ctx, original.Token); err != nil {
		t.Fatal("failed recovery signed the account out")
	}
	if err := service.RecoverPassword(ctx, input, ""); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Login(ctx, profile.PhoneNumber, "first6", ""); !errors.Is(err, ErrInvalidCredentials) {
		t.Fatal("old password still worked after recovery")
	}
	if _, err := service.Authenticate(ctx, original.Token); !errors.Is(err, ErrUnauthenticated) {
		t.Fatal("old session survived recovery")
	}
	if _, err := service.Authenticate(ctx, other.Token); err != nil {
		t.Fatal("another account lost its session")
	}
	signedIn, err := service.Login(ctx, profile.PhoneNumber, input.Password, "")
	if err != nil || signedIn.User.ID != original.User.ID {
		t.Fatal("could not sign back into the same account")
	}
}
