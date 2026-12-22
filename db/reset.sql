-- Apply after db/automation.sql with the database owner.
BEGIN;

-- Keep the runtime role's existing table permissions. Only this function can
-- delete all management records, and its implementation is schema-qualified.
CREATE OR REPLACE FUNCTION public.organize_reset_data(confirmation text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
BEGIN
  IF confirmation IS DISTINCT FROM 'confirmar' THEN
    RAISE EXCEPTION 'Confirmação inválida.';
  END IF;

  -- Serialize with financial writes and routine generation. Direct activity
  -- writes also take table locks implicitly and must finish before deletion.
  INSERT INTO public.organize_balance (id) VALUES (true) ON CONFLICT DO NOTHING;
  PERFORM id FROM public.organize_balance WHERE id = true FOR UPDATE;
  LOCK TABLE public.organize_activity_categories, public.organize_activities,
    public.organize_routines IN SHARE ROW EXCLUSIVE MODE;

  DELETE FROM public.organize_activities;
  DELETE FROM public.organize_routines;
  DELETE FROM public.organize_activity_categories;
  DELETE FROM public.organize_finance_expenses;
  DELETE FROM public.organize_fixed_schedules;
  DELETE FROM public.organize_finance_categories;
  DELETE FROM public.organize_finance_cycles;
  DELETE FROM public.organize_balance_events;

  -- Preserve the required singleton row with its original empty values.
  UPDATE public.organize_balance
  SET cents = 0, renewed_at = NULL, renewal_day = NULL, next_renewal = NULL
  WHERE id = true;
END;
$$;

REVOKE ALL ON FUNCTION public.organize_reset_data(text) FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'organize_runtime') THEN
    GRANT EXECUTE ON FUNCTION public.organize_reset_data(text) TO organize_runtime;
  END IF;
END;
$$;

COMMIT;
