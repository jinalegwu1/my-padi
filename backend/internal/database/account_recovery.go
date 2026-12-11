package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"github.com/jinalegwu1/my-padi/backend/internal/auth"
)

func (store *AuthStore) RecoverPassword(ctx context.Context, phoneNumber, birthDate string, passwordHash []byte, now time.Time) error {
	tx, err := store.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var owner string
	err = tx.QueryRowContext(ctx, `
		UPDATE users SET password_hash = $3, updated_at = $4
		WHERE phone_number = $1 AND date_of_birth = $2::date
		RETURNING id
	`, phoneNumber, birthDate, passwordHash, now).Scan(&owner)
	if errors.Is(err, sql.ErrNoRows) {
		return auth.ErrRecoveryMismatch
	}
	if err != nil {
		return fmt.Errorf("recover account password: %w", err)
	}
	if _, err := tx.ExecContext(ctx, `
		UPDATE sessions SET revoked_at = $2 WHERE user_id = $1 AND revoked_at IS NULL
	`, owner, now); err != nil {
		return fmt.Errorf("revoke recovered account sessions: %w", err)
	}
	return tx.Commit()
}
