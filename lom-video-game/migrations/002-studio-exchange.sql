ALTER TABLE myria_sessions ADD COLUMN studio jsonb;
CREATE TABLE myria_studio_claims (
  id uuid PRIMARY KEY,
  expires bigint NOT NULL
);
CREATE INDEX myria_studio_claims_expiry ON myria_studio_claims(expires);
