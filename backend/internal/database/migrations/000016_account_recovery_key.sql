ALTER TABLE users ADD COLUMN recovery_key_hash BYTEA
    CHECK (recovery_key_hash IS NULL OR octet_length(recovery_key_hash) = 32);
