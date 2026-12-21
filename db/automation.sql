-- Apply after auth.sql, data.sql, finance.sql and tasks.sql, using the database owner.
BEGIN;
ALTER TABLE organize_balance ADD COLUMN IF NOT EXISTS renewal_day smallint CHECK (renewal_day BETWEEN 1 AND 31);
ALTER TABLE organize_balance ADD COLUMN IF NOT EXISTS next_renewal date;

CREATE TABLE IF NOT EXISTS organize_finance_cycles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at date,
  ended_at date NOT NULL,
  balance_base bigint NOT NULL,
  categories jsonb NOT NULL,
  expenses jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS organize_fixed_schedules (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  amount_cents bigint NOT NULL CHECK (amount_cents BETWEEN 1 AND 99999999999),
  category_id uuid NOT NULL REFERENCES organize_finance_categories(id),
  recurrence_label text NOT NULL,
  next_due date NOT NULL,
  active boolean NOT NULL DEFAULT true
);
ALTER TABLE organize_finance_expenses ADD COLUMN IF NOT EXISTS schedule_id uuid REFERENCES organize_fixed_schedules(id);
CREATE UNIQUE INDEX IF NOT EXISTS organize_expense_schedule_date ON organize_finance_expenses(schedule_id, expense_date) WHERE schedule_id IS NOT NULL;

-- Return the next date strictly after the supplied reference date.
CREATE OR REPLACE FUNCTION organize_month_day_after(reference_date date, wanted_day integer)
RETURNS date LANGUAGE plpgsql IMMUTABLE STRICT AS $$
DECLARE
  month_start date := date_trunc('month', reference_date)::date;
  candidate date;
BEGIN
  IF wanted_day NOT BETWEEN 1 AND 31 THEN RAISE EXCEPTION 'Invalid day'; END IF;
  candidate := least(month_start + wanted_day - 1, (month_start + interval '1 month - 1 day')::date);
  IF candidate <= reference_date THEN
    month_start := (month_start + interval '1 month')::date;
    candidate := least(month_start + wanted_day - 1, (month_start + interval '1 month - 1 day')::date);
  END IF;
  RETURN candidate;
END $$;

CREATE OR REPLACE FUNCTION organize_next_charge(reference_date date, rule text)
RETURNS date LANGUAGE plpgsql IMMUTABLE STRICT AS $$
DECLARE
  matching text[];
  value integer;
BEGIN
  matching := regexp_match(rule, '^Renova a cada ([0-9]+) dias$');
  IF matching IS NOT NULL THEN
    value := matching[1]::integer;
    IF value NOT BETWEEN 1 AND 36500 THEN RAISE EXCEPTION 'Invalid interval'; END IF;
    RETURN reference_date + value;
  END IF;
  matching := regexp_match(rule, '^Renova todo dia ([0-9]+) de cada mês$');
  IF matching IS NOT NULL THEN RETURN organize_month_day_after(reference_date, matching[1]::integer); END IF;
  RETURN NULL;
END $$;

-- Existing active fixed charges are retained, and future charges begin after migration.
INSERT INTO organize_fixed_schedules(id,name,amount_cents,category_id,recurrence_label,next_due)
SELECT id,name,amount_cents,category_id,recurrence_label,
  organize_next_charge(greatest(expense_date, (now() AT TIME ZONE 'America/Porto_Velho')::date), recurrence_label)
FROM organize_finance_expenses
WHERE is_monthly AND archived_at IS NULL AND schedule_id IS NULL
  AND (recurrence_label ~ '^Renova a cada [1-9][0-9]{0,3} dias$' OR recurrence_label ~ '^Renova todo dia ([1-9]|[12][0-9]|3[01]) de cada mês$')
ON CONFLICT (id) DO NOTHING;
UPDATE organize_finance_expenses e SET schedule_id = s.id
FROM organize_fixed_schedules s WHERE e.id = s.id AND e.schedule_id IS NULL;

CREATE OR REPLACE FUNCTION organize_post_charges(through_date date)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  schedule record;
  due_date date;
BEGIN
  FOR schedule IN
    SELECT s.*, c.name AS category_name,c.color AS category_color
    FROM organize_fixed_schedules s JOIN organize_finance_categories c ON c.id=s.category_id
    WHERE s.active AND s.next_due <= through_date
    ORDER BY s.next_due,s.id
  LOOP
    due_date := schedule.next_due;
    WHILE due_date <= through_date LOOP
      INSERT INTO organize_finance_expenses(id,name,amount_cents,expense_date,category_id,category_name,category_color,is_monthly,recurrence_label,schedule_id)
      VALUES(gen_random_uuid(),schedule.name,schedule.amount_cents,due_date,schedule.category_id,schedule.category_name,schedule.category_color,true,schedule.recurrence_label,schedule.id)
      ON CONFLICT (schedule_id,expense_date) WHERE schedule_id IS NOT NULL DO NOTHING;
      due_date := organize_next_charge(due_date,schedule.recurrence_label);
      IF due_date IS NULL THEN RAISE EXCEPTION 'Invalid recurring charge'; END IF;
    END LOOP;
    UPDATE organize_fixed_schedules SET next_due=due_date WHERE id=schedule.id;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION organize_close_cycle(closing_date date)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO organize_finance_cycles(started_at,ended_at,balance_base,categories,expenses)
  SELECT renewed_at,closing_date,cents,
    COALESCE((SELECT jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'color',c.color,'limitCents',c.limit_cents))
      FROM organize_finance_categories c WHERE c.deleted_at IS NULL OR EXISTS (
        SELECT 1 FROM organize_finance_expenses e WHERE e.category_id=c.id AND e.archived_at IS NULL)),'[]'::jsonb),
    COALESCE((SELECT jsonb_agg(jsonb_build_object('id',id,'name',name,'amountCents',amount_cents,'date',to_char(expense_date,'YYYY-MM-DD'),
      'categoryId',category_id,'categoryName',category_name,'categoryColor',category_color,'isMonthly',is_monthly,'recurrenceLabel',recurrence_label))
      FROM organize_finance_expenses WHERE archived_at IS NULL),'[]'::jsonb)
  FROM organize_balance WHERE id=true;
  UPDATE organize_finance_expenses SET archived_at=now() WHERE archived_at IS NULL;
  UPDATE organize_balance SET renewed_at=closing_date WHERE id=true;
  INSERT INTO organize_balance_events(mode,amount_cents,resulting_cents)
  SELECT 'renew',0,cents FROM organize_balance WHERE id=true;
END $$;

CREATE OR REPLACE FUNCTION organize_process_finance(today date)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  due_date date;
  wanted_day integer;
BEGIN
  SELECT next_renewal,renewal_day INTO due_date,wanted_day FROM organize_balance WHERE id=true FOR UPDATE;
  WHILE due_date IS NOT NULL AND due_date <= today LOOP
    PERFORM organize_post_charges(due_date-1);
    PERFORM organize_close_cycle(due_date);
    due_date := organize_month_day_after(due_date,wanted_day);
    UPDATE organize_balance SET next_renewal=due_date WHERE id=true;
  END LOOP;
  PERFORM organize_post_charges(today);
END $$;

CREATE TABLE IF NOT EXISTS organize_routines (
  id uuid PRIMARY KEY,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 100),
  description text CHECK (length(description) <= 500),
  estimated_minutes integer CHECK (estimated_minutes BETWEEN 1 AND 1440),
  category_id uuid NOT NULL REFERENCES organize_activity_categories(id),
  activity_time time NOT NULL,
  weekdays smallint[] NOT NULL CHECK (cardinality(weekdays) BETWEEN 1 AND 7 AND weekdays <@ ARRAY[0,1,2,3,4,5,6]::smallint[]),
  starts_on date NOT NULL,
  generated_through date
);
ALTER TABLE organize_activities ADD COLUMN IF NOT EXISTS routine_id uuid REFERENCES organize_routines(id);
ALTER TABLE organize_activities ADD COLUMN IF NOT EXISTS tracked_seconds bigint NOT NULL DEFAULT 0 CHECK (tracked_seconds >= 0);
ALTER TABLE organize_activities ADD COLUMN IF NOT EXISTS timer_started_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS organize_routine_occurrence ON organize_activities(routine_id,activity_date) WHERE routine_id IS NOT NULL;

CREATE OR REPLACE FUNCTION organize_process_routines(today date)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  routine record;
  horizon date;
BEGIN
  FOR routine IN SELECT r.*,c.name AS category_name FROM organize_routines r JOIN organize_activity_categories c ON c.id=r.category_id FOR UPDATE OF r LOOP
    horizon := greatest(today + (6-extract(dow from today)::integer),routine.starts_on+6);
    INSERT INTO organize_activities(id,title,description,estimated_minutes,activity_date,activity_time,category,kind,category_id,routine_id)
    SELECT gen_random_uuid(),routine.title,routine.description,routine.estimated_minutes,day::date,routine.activity_time,routine.category_name,'Rotina',routine.category_id,routine.id
    FROM generate_series(greatest(routine.starts_on,coalesce(routine.generated_through+1,routine.starts_on))::timestamp,horizon::timestamp,interval '1 day') day
    WHERE extract(dow FROM day)::smallint=ANY(routine.weekdays)
    ON CONFLICT (routine_id,activity_date) WHERE routine_id IS NOT NULL DO NOTHING;
    UPDATE organize_routines SET generated_through=greatest(coalesce(generated_through,horizon),horizon) WHERE id=routine.id AND (generated_through IS NULL OR generated_through<horizon);
  END LOOP;
END $$;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='organize_runtime') THEN
    GRANT SELECT, INSERT ON organize_finance_cycles TO organize_runtime;
    GRANT SELECT, INSERT, UPDATE ON organize_fixed_schedules, organize_routines TO organize_runtime;
    GRANT DELETE ON organize_activities TO organize_runtime;
  END IF;
END $$;
COMMIT;
