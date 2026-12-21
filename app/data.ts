import "server-only";
import type { PoolClient } from "pg";
import { db } from "./database";
import { dateKey, type Activity, type ActivityCategory } from "./activities";
import type { FinanceCategory, FinanceExpense, FixedSchedule, FinanceCycleSummary } from "./finance-types";

export interface DashboardData {
  activities: Activity[];
  activityCategories: ActivityCategory[];
  balance: number;
  balanceBase: number;
  renewedAt: string | null;
  renewalDay: number | null;
  nextRenewal: string | null;
  fixedSchedules: FixedSchedule[];
  cycles: FinanceCycleSummary[];
  categories: FinanceCategory[];
  expenses: FinanceExpense[];
}

// All financial writes lock the same balance row before mutating categories,
// expenses or cycles. This prevents a renewal from missing a concurrent expense.
export async function withFinanceLock<T>(operation: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT id FROM organize_balance WHERE id = true FOR UPDATE");
    await client.query("SELECT organize_process_finance($1::date)", [dateKey(new Date())]);
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getDashboardData(): Promise<DashboardData> {
  await withFinanceLock(async (client) => {
    await client.query("SELECT organize_process_routines($1::date)", [dateKey(new Date())]);
  });
  const [activities, activityCategories, finance, cycles] = await Promise.all([
    db().query<Activity>(
      `SELECT a.id, a.title, a.description, a.estimated_minutes AS "estimatedMinutes",
              to_char(a.activity_date, 'YYYY-MM-DD') AS date,
              to_char(a.activity_time, 'HH24:MI') AS time, c.name AS category,
              c.id AS "categoryId", c.color AS "categoryColor", a.kind, a.completed,
              a.routine_id AS "routineId", r.weekdays AS "routineDays",
              CASE WHEN r.id IS NOT NULL THEN json_build_object('title',r.title,'description',r.description,'estimatedMinutes',r.estimated_minutes,'time',to_char(r.activity_time,'HH24:MI'),'categoryId',r.category_id) END AS "routineTemplate",
              a.tracked_seconds::float8 AS "trackedSeconds",
              a.timer_started_at AS "timerStartedAt"
       FROM organize_activities a JOIN organize_activity_categories c ON c.id = a.category_id
       LEFT JOIN organize_routines r ON r.id=a.routine_id
       ORDER BY a.activity_date, a.activity_time, a.id`,
    ),
    db().query<ActivityCategory>(
      "SELECT id, name, color FROM organize_activity_categories WHERE deleted_at IS NULL ORDER BY name, id",
    ),
    db().query<{ balanceBase: string; renewedAt: string | null; renewalDay: number | null; nextRenewal: string | null; fixedSchedules: FixedSchedule[]; categories: FinanceCategory[]; expenses: FinanceExpense[] }>(
      `SELECT cents AS "balanceBase", to_char(renewed_at, 'YYYY-MM-DD') AS "renewedAt",
        renewal_day AS "renewalDay", to_char(next_renewal, 'YYYY-MM-DD') AS "nextRenewal",
        COALESCE((SELECT json_agg(json_build_object('id',s.id,'name',s.name,'amountCents',s.amount_cents,'categoryId',s.category_id,'categoryName',c.name,'categoryColor',c.color,'recurrenceLabel',s.recurrence_label,'nextDue',to_char(s.next_due,'YYYY-MM-DD'))) FROM organize_fixed_schedules s JOIN organize_finance_categories c ON c.id=s.category_id WHERE s.active), '[]'::json) AS "fixedSchedules",
        COALESCE((
          SELECT json_agg(json_build_object('id', id, 'name', name, 'color', color, 'limitCents', limit_cents) ORDER BY name)
          FROM organize_finance_categories WHERE deleted_at IS NULL
        ), '[]'::json) AS categories,
        COALESCE((
          SELECT json_agg(json_build_object(
            'id', id, 'name', name, 'amountCents', amount_cents,
            'date', to_char(expense_date, 'YYYY-MM-DD'),
            'categoryId', category_id, 'categoryName', category_name, 'categoryColor', category_color,
            'isMonthly', is_monthly, 'recurrenceLabel', recurrence_label, 'scheduleId', schedule_id
          ) ORDER BY expense_date DESC, created_at DESC, id)
          FROM organize_finance_expenses WHERE archived_at IS NULL
        ), '[]'::json) AS expenses
        FROM organize_balance WHERE id = true`,
    ),
    db().query<FinanceCycleSummary>(`SELECT id,to_char(started_at,'YYYY-MM-DD') AS "startedAt",to_char(ended_at,'YYYY-MM-DD') AS "endedAt",balance_base::float8 AS "balanceBase", COALESCE((SELECT sum((expense->>'amountCents')::bigint) FROM jsonb_array_elements(expenses) expense),0)::float8 AS "spent" FROM organize_finance_cycles ORDER BY ended_at DESC,created_at DESC`),
  ]);
  const { balanceBase, renewedAt, renewalDay, nextRenewal, fixedSchedules, categories, expenses } = finance.rows[0];
  const base = Number(balanceBase);

  return {
    activities: activities.rows.map((row) => ({
      ...row,
      description: row.description ?? undefined,
      estimatedMinutes: row.estimatedMinutes ?? undefined,
      timerStartedAt: row.timerStartedAt ? new Date(row.timerStartedAt).toISOString() : undefined,
      routineId: row.routineId ?? undefined, routineDays: row.routineDays ?? undefined,
      routineTemplate: row.routineTemplate ? { ...row.routineTemplate, description: row.routineTemplate.description ?? undefined, estimatedMinutes: row.routineTemplate.estimatedMinutes ?? undefined } : undefined,
    })),
    activityCategories: activityCategories.rows,
    balance: base - expenses.reduce((total, expense) => total + expense.amountCents, 0),
    balanceBase: base,
    renewedAt, renewalDay, nextRenewal, fixedSchedules, cycles: cycles.rows,
    categories,
    expenses: expenses.map((expense) => ({ ...expense, recurrenceLabel: expense.recurrenceLabel ?? undefined })),
  };
}
