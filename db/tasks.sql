-- Apply after db/data.sql. Preserve all existing activities.
BEGIN;

CREATE TABLE IF NOT EXISTS organize_activity_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  color text NOT NULL CHECK (color ~ '^#[[:xdigit:]]{6}$'),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS organize_activity_categories_active_name
  ON organize_activity_categories (lower(name)) WHERE deleted_at IS NULL;

ALTER TABLE organize_activities
  ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES organize_activity_categories(id);

-- Seed only legacy categories actually used by an activity.
INSERT INTO organize_activity_categories (name, color)
SELECT DISTINCT category,
  CASE category WHEN 'Trabalho' THEN '#BDA8FA' WHEN 'Saúde' THEN '#76DEB8'
    WHEN 'Pessoal' THEN '#F2BD91' WHEN 'Estudos' THEN '#8DA9F4' ELSE '#BDA8FA' END
FROM organize_activities WHERE category_id IS NULL
ON CONFLICT (lower(name)) WHERE deleted_at IS NULL DO NOTHING;

UPDATE organize_activities AS a
SET category_id = c.id
FROM organize_activity_categories AS c
WHERE a.category_id IS NULL AND c.deleted_at IS NULL AND lower(a.category) = lower(c.name);

ALTER TABLE organize_activities
  DROP CONSTRAINT IF EXISTS organize_activities_category_check;
ALTER TABLE organize_activities ALTER COLUMN category_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS organize_activities_category_id_idx ON organize_activities (category_id);

-- An older deployed client can still create a task during a rolling update.
CREATE OR REPLACE FUNCTION organize_assign_legacy_activity_category()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.category_id IS NULL THEN
    INSERT INTO organize_activity_categories (name, color)
    VALUES (NEW.category, CASE NEW.category WHEN 'Trabalho' THEN '#BDA8FA'
      WHEN 'Saúde' THEN '#76DEB8' WHEN 'Pessoal' THEN '#F2BD91'
      WHEN 'Estudos' THEN '#8DA9F4' ELSE '#BDA8FA' END)
    ON CONFLICT (lower(name)) WHERE deleted_at IS NULL
    DO UPDATE SET name = organize_activity_categories.name
    RETURNING id INTO NEW.category_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS organize_assign_legacy_activity_category ON organize_activities;
CREATE TRIGGER organize_assign_legacy_activity_category
  BEFORE INSERT ON organize_activities FOR EACH ROW
  EXECUTE FUNCTION organize_assign_legacy_activity_category();

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'organize_runtime') THEN
    GRANT SELECT, INSERT, UPDATE ON organize_activity_categories TO organize_runtime;
  END IF;
END
$$;

COMMIT;
