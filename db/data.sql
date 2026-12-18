CREATE TABLE IF NOT EXISTS organize_activities (
  id uuid PRIMARY KEY,
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 100),
  description text CHECK (length(description) <= 500),
  estimated_minutes integer CHECK (estimated_minutes BETWEEN 1 AND 1440),
  activity_date date NOT NULL,
  activity_time time NOT NULL,
  category text NOT NULL CHECK (category IN ('Trabalho', 'Saúde', 'Pessoal', 'Estudos')),
  kind text NOT NULL CHECK (kind IN ('Rotina', 'Tarefa')),
  completed boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS organize_balance (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  cents bigint NOT NULL DEFAULT 0 CHECK (cents >= 0 AND cents <= 9007199254740991),
  renewed_at date
);

INSERT INTO organize_balance (id) VALUES (true) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS organize_balance_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mode text NOT NULL CHECK (mode IN ('set', 'add', 'renew')),
  amount_cents bigint NOT NULL,
  resulting_cents bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
