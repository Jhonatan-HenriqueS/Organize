import "server-only";
import type { PoolClient } from "pg";
import { db } from "./database";
import type { Activity, ActivityCategory } from "./activities";
import type { FinanceCategory, FinanceExpense } from "./finance-types";

export interface DashboardData {
  activities: Activity[];
  activityCategories: ActivityCategory[];
  balance: number;
  balanceBase: number;
  renewedAt: string | null;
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
  const [activities, activityCategories, finance] = await Promise.all([
    db().query<Activity>(
      `SELECT a.id, a.title, a.description, a.estimated_minutes AS "estimatedMinutes",
              to_char(a.activity_date, 'YYYY-MM-DD') AS date,
              to_char(a.activity_time, 'HH24:MI') AS time, c.name AS category,
              c.id AS "categoryId", c.color AS "categoryColor", a.kind, a.completed
       FROM organize_activities a JOIN organize_activity_categories c ON c.id = a.category_id
       ORDER BY a.activity_date, a.activity_time, a.id`,
    ),
    db().query<ActivityCategory>(
      "SELECT id, name, color FROM organize_activity_categories WHERE deleted_at IS NULL ORDER BY name, id",
    ),
    db().query<{ balanceBase: string; renewedAt: string | null; categories: FinanceCategory[]; expenses: FinanceExpense[] }>(
      `SELECT cents AS "balanceBase", to_char(renewed_at, 'YYYY-MM-DD') AS "renewedAt",
        COALESCE((
          SELECT json_agg(json_build_object('id', id, 'name', name, 'color', color, 'limitCents', limit_cents) ORDER BY name)
          FROM organize_finance_categories WHERE deleted_at IS NULL
        ), '[]'::json) AS categories,
        COALESCE((
          SELECT json_agg(json_build_object(
            'id', id, 'name', name, 'amountCents', amount_cents,
            'date', to_char(expense_date, 'YYYY-MM-DD'),
            'categoryId', category_id, 'categoryName', category_name, 'categoryColor', category_color,
            'isMonthly', is_monthly, 'recurrenceLabel', recurrence_label
          ) ORDER BY expense_date DESC, created_at DESC, id)
          FROM organize_finance_expenses WHERE archived_at IS NULL
        ), '[]'::json) AS expenses
        FROM organize_balance WHERE id = true`,
    ),
  ]);
  const { balanceBase, renewedAt, categories, expenses } = finance.rows[0];
  const base = Number(balanceBase);

  return {
    activities: activities.rows.map((row) => ({
      ...row,
      description: row.description ?? undefined,
      estimatedMinutes: row.estimatedMinutes ?? undefined,
    })),
    activityCategories: activityCategories.rows,
    balance: base - expenses.reduce((total, expense) => total + expense.amountCents, 0),
    balanceBase: base,
    renewedAt,
    categories,
    expenses: expenses.map((expense) => ({ ...expense, recurrenceLabel: expense.recurrenceLabel ?? undefined })),
  };
}
