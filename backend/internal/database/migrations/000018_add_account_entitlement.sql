ALTER TABLE users ADD COLUMN entitlement TEXT NOT NULL DEFAULT 'standard'
    CHECK (entitlement IN ('standard', 'premium'));
