package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"hash/fnv"
	"sort"
	"time"

	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jinalegwu1/my-padi/backend/internal/auth"
)

type AuthStore struct {
	db *sql.DB
}

func NewAuthStore(ctx context.Context, db *sql.DB) (*AuthStore, error) {
	if db == nil {
		return nil, errors.New("PostgreSQL connection is required for authentication")
	}
	var schemaReady bool
	if err := db.QueryRowContext(ctx, `
		SELECT (
			SELECT count(*) = 3 FROM information_schema.columns
			WHERE table_schema = 'public' AND table_name = 'users'
			AND column_name IN ('country_code', 'password_hash', 'entitlement')
		)
		   AND to_regclass('public.sessions') IS NOT NULL
		   AND to_regclass('public.auth_password_attempts') IS NOT NULL
	`).Scan(&schemaReady); err != nil {
		return nil, fmt.Errorf("check authentication schema: %w", err)
	}
	if !schemaReady {
		return nil, errors.New("password sign-in requires a database migration. Run `npm run migrate` from the repository root")
	}
	return &AuthStore{db: db}, nil
}

func (store *AuthStore) RecordPasswordAttempt(
	ctx context.Context,
	phoneNumber, sourceIP string,
	now time.Time,
) error {
	tx, err := store.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("begin password attempt: %w", err)
	}
	defer tx.Rollback()

	keys := []int64{advisoryKey("phone:" + phoneNumber)}
	if sourceIP != "" {
		keys = append(keys, advisoryKey("ip:"+sourceIP))
	}
	sort.Slice(keys, func(i, j int) bool { return keys[i] < keys[j] })
	for _, key := range keys {
		if _, err := tx.ExecContext(ctx, `SELECT pg_advisory_xact_lock($1)`, key); err != nil {
			return fmt.Errorf("lock password attempt rate limit: %w", err)
		}
	}

	if _, err := tx.ExecContext(ctx, `
		DELETE FROM auth_password_attempts
		WHERE attempted_at < $1
	`, now.Add(-24*time.Hour)); err != nil {
		return fmt.Errorf("purge old password attempts: %w", err)
	}

	windowStart := now.Add(-15 * time.Minute)
	var phoneCount int
	if err := tx.QueryRowContext(ctx, `
		SELECT count(*) FROM auth_password_attempts
		WHERE phone_number = $1 AND attempted_at >= $2
	`, phoneNumber, windowStart).Scan(&phoneCount); err != nil {
		return fmt.Errorf("check phone password rate limit: %w", err)
	}
	if phoneCount >= 10 {
		return auth.ErrRateLimited
	}
	if sourceIP != "" {
		var ipCount int
		if err := tx.QueryRowContext(ctx, `
			SELECT count(*) FROM auth_password_attempts
			WHERE source_ip = $1 AND attempted_at >= $2
		`, sourceIP, windowStart).Scan(&ipCount); err != nil {
			return fmt.Errorf("check IP password rate limit: %w", err)
		}
		if ipCount >= 30 {
			return auth.ErrRateLimited
		}
	}

	if _, err := tx.ExecContext(ctx, `
		INSERT INTO auth_password_attempts (phone_number, source_ip, attempted_at)
		VALUES ($1, $2, $3)
	`, phoneNumber, sourceIP, now); err != nil {
		return fmt.Errorf("record password attempt: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("commit password attempt: %w", err)
	}
	return nil
}

func (store *AuthStore) CreatePasswordAccount(
	ctx context.Context,
	profile auth.Profile,
	passwordHash []byte,
	session auth.SessionRecord,
) (auth.User, error) {
	tx, err := store.db.BeginTx(ctx, nil)
	if err != nil {
		return auth.User{}, fmt.Errorf("begin password account registration: %w", err)
	}
	defer tx.Rollback()

	user := auth.User{ID: session.UserID, FullName: profile.FullName, Entitlement: auth.EntitlementStandard, PhoneNumber: profile.PhoneNumber}
	if err := tx.QueryRowContext(ctx, `
		INSERT INTO users (id, full_name, date_of_birth, phone_number, password_hash)
		VALUES ($1, $2, $3::date, $4, $5)
		RETURNING entitlement
	`, user.ID, profile.FullName, profile.DateOfBirth, profile.PhoneNumber, passwordHash).Scan(&user.Entitlement); err != nil {
		var postgresError *pgconn.PgError
		if errors.As(err, &postgresError) && postgresError.Code == "23505" {
			return auth.User{}, auth.ErrAccountExists
		}
		return auth.User{}, fmt.Errorf("create password account: %w", err)
	}
	if _, err := tx.ExecContext(ctx, `
		INSERT INTO sessions (token_hash, user_id, expires_at)
		VALUES ($1, $2, $3)
	`, session.TokenHash, session.UserID, session.ExpiresAt); err != nil {
		return auth.User{}, fmt.Errorf("create account session: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return auth.User{}, fmt.Errorf("commit password account registration: %w", err)
	}
	return user, nil
}

func (store *AuthStore) PasswordCredential(ctx context.Context, phoneNumber string) (auth.User, []byte, error) {
	var user auth.User
	var passwordHash []byte
	err := store.db.QueryRowContext(ctx, `
		SELECT id, full_name, COALESCE(country_code, ''), entitlement, phone_number, password_hash
		FROM users WHERE phone_number = $1
	`, phoneNumber).Scan(&user.ID, &user.FullName, &user.CountryCode, &user.Entitlement, &user.PhoneNumber, &passwordHash)
	if errors.Is(err, sql.ErrNoRows) {
		return auth.User{}, nil, auth.ErrInvalidCredentials
	}
	if err != nil {
		return auth.User{}, nil, fmt.Errorf("load password account: %w", err)
	}
	return user, passwordHash, nil
}

func (store *AuthStore) CreatePasswordSession(ctx context.Context, session auth.SessionRecord, expectedHash []byte) error {
	// A concurrent reset must either revoke this session or prevent it from being issued.
	result, err := store.db.ExecContext(ctx, `
		INSERT INTO sessions (token_hash, user_id, expires_at)
		SELECT $1, id, $3 FROM users WHERE id = $2 AND password_hash = $4 FOR SHARE
	`, session.TokenHash, session.UserID, session.ExpiresAt, expectedHash)
	if err != nil {
		return fmt.Errorf("create password session: %w", err)
	}
	count, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if count == 0 {
		return auth.ErrInvalidCredentials
	}
	return nil
}

func (store *AuthStore) PasswordHash(ctx context.Context, userID string) ([]byte, error) {
	var passwordHash []byte
	err := store.db.QueryRowContext(ctx, `SELECT password_hash FROM users WHERE id = $1`, userID).Scan(&passwordHash)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, auth.ErrUnauthenticated
	}
	if err != nil {
		return nil, fmt.Errorf("load account password: %w", err)
	}
	return passwordHash, nil
}

func (store *AuthStore) UpdatePassword(ctx context.Context, userID string, expected, updated []byte) error {
	result, err := store.db.ExecContext(ctx, `
		UPDATE users SET password_hash = $3, updated_at = now()
		WHERE id = $1 AND password_hash IS NOT DISTINCT FROM $2
	`, userID, expected, updated)
	if err != nil {
		return fmt.Errorf("update account password: %w", err)
	}
	changed, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("check account password update: %w", err)
	}
	if changed != 1 {
		return auth.ErrPasswordChanged
	}
	return nil
}

func (store *AuthStore) ResolveSession(ctx context.Context, tokenHash []byte, now time.Time) (auth.User, error) {
	var user auth.User
	if err := store.db.QueryRowContext(ctx, `
		SELECT users.id, users.full_name, COALESCE(users.country_code, ''), users.entitlement, users.phone_number
		FROM sessions
		JOIN users ON users.id = sessions.user_id
		WHERE sessions.token_hash = $1
		  AND sessions.expires_at > $2
		  AND sessions.revoked_at IS NULL
	`, tokenHash, now).Scan(&user.ID, &user.FullName, &user.CountryCode, &user.Entitlement, &user.PhoneNumber); errors.Is(err, sql.ErrNoRows) {
		return auth.User{}, auth.ErrUnauthenticated
	} else if err != nil {
		return auth.User{}, fmt.Errorf("resolve user session: %w", err)
	}
	return user, nil
}

func (store *AuthStore) RevokeSession(ctx context.Context, tokenHash []byte, now time.Time) error {
	if _, err := store.db.ExecContext(ctx, `
		UPDATE sessions
		SET revoked_at = $2
		WHERE token_hash = $1 AND revoked_at IS NULL
	`, tokenHash, now); err != nil {
		return fmt.Errorf("revoke user session: %w", err)
	}
	return nil
}

func advisoryKey(value string) int64 {
	hash := fnv.New64a()
	_, _ = hash.Write([]byte(value))
	return int64(hash.Sum64())
}

func (store *AuthStore) SetCountry(ctx context.Context, owner, code string, onlyIfMissing bool) (string, error) {
	var saved string
	err := store.db.QueryRowContext(ctx, `UPDATE users SET country_code = CASE
		WHEN $3 THEN COALESCE(country_code, $2) ELSE $2 END
		WHERE id = $1 RETURNING country_code`, owner, code, onlyIfMissing).Scan(&saved)
	return saved, err
}
