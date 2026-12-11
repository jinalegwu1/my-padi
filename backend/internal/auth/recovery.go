package auth

import (
	"context"
	"fmt"

	"golang.org/x/crypto/bcrypt"
)

type PasswordRecovery struct {
	PhoneNumber string `json:"phone_number"`
	DateOfBirth string `json:"date_of_birth"`
	Password    string `json:"password"`
}

func (service *Service) RecoverPassword(ctx context.Context, input PasswordRecovery, sourceIP string) error {
	now := service.now().UTC()
	if !ValidPhoneNumber(input.PhoneNumber) || !validBirthDate(input.DateOfBirth, now) {
		return ErrRecoveryMismatch
	}
	if err := ValidatePassword(input.Password); err != nil {
		return err
	}
	if err := service.store.RecordPasswordAttempt(ctx, input.PhoneNumber, sourceIP, now); err != nil {
		return err
	}
	updated, err := bcrypt.GenerateFromPassword([]byte(input.Password), passwordHashCost)
	if err != nil {
		return fmt.Errorf("hash new account password: %w", err)
	}
	return service.store.RecoverPassword(ctx, input.PhoneNumber, input.DateOfBirth, updated, now)
}
