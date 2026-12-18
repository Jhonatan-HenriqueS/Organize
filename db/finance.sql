-- Apply using the database owner, after db/data.sql. Existing balance remains the base.
BEGIN;

CREATE TABLE IF NOT EXISTS organize_finance_categories (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  color text NOT NULL CHECK (color ~ '^#[[:xdigit:]]{6}$'),
  limit_cents bigint CHECK (limit_cents BETWEEN 0 AND 99999999999),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS organize_finance_categories_active_name
  ON organize_finance_categories (lower(name)) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS organize_finance_expenses (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  amount_cents bigint NOT NULL CHECK (amount_cents BETWEEN 1 AND 99999999999),
  expense_date date NOT NULL,
  category_id uuid NOT NULL REFERENCES organize_finance_categories(id),
  category_name text NOT NULL,
  category_color text NOT NULL CHECK (category_color ~ '^#[[:xdigit:]]{6}$'),
  is_monthly boolean NOT NULL DEFAULT false,
  recurrence_label text CHECK (length(recurrence_label) <= 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  CHECK (
    (is_monthly AND recurrence_label IS NOT NULL AND length(btrim(recurrence_label)) > 0)
    OR (NOT is_monthly AND recurrence_label IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS organize_finance_expenses_active
  ON organize_finance_expenses (expense_date DESC, created_at DESC) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS organize_finance_expenses_category
  ON organize_finance_expenses (category_id);

-- The application's existing restricted role receives only the permissions it uses.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'organize_runtime') THEN
    GRANT SELECT, INSERT, UPDATE ON organize_finance_categories TO organize_runtime;
    GRANT SELECT, INSERT, UPDATE, DELETE ON organize_finance_expenses TO organize_runtime;
  END IF;
END
$$;

COMMIT;
