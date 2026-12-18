CREATE TABLE IF NOT EXISTS organize_sessions (
  token_hash text PRIMARY KEY,
  credential_version text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS organize_login_limits (
  client_hash text PRIMARY KEY,
  attempts integer NOT NULL,
  reset_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS organize_totp_state (
  credential_version text PRIMARY KEY,
  last_step bigint NOT NULL
);
