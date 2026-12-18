import "server-only";
import { db } from "./database";
import type { Activity } from "./activities";

export async function getDashboardData() {
  const [activities, balance] = await Promise.all([
    db().query<Activity>(
      `SELECT id, title, description, estimated_minutes AS "estimatedMinutes",
              to_char(activity_date, 'YYYY-MM-DD') AS date,
              to_char(activity_time, 'HH24:MI') AS time, category, kind, completed
       FROM organize_activities ORDER BY activity_date, activity_time, id`,
    ),
    db().query<{ cents: string; renewedAt: string | null }>(
      `SELECT cents, to_char(renewed_at, 'YYYY-MM-DD') AS "renewedAt"
       FROM organize_balance WHERE id = true`,
    ),
  ]);
  return {
    activities: activities.rows.map((row) => ({
      ...row,
      description: row.description ?? undefined,
      estimatedMinutes: row.estimatedMinutes ?? undefined,
    })),
    balance: Number(balance.rows[0].cents),
    renewedAt: balance.rows[0].renewedAt,
  };
}
