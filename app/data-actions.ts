"use server";

import { redirect } from "next/navigation";
import { readSession } from "./auth/store";
import { dateKey, type Activity, type ActivityCategory } from "./activities";
import { db } from "./database";
import { getDashboardData, withFinanceLock } from "./data";

function validId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

async function requireSession() {
  if (!await readSession()) redirect("/login");
}

export async function updateBalance(mode: "set" | "add" | "renew", cents: number) {
  await requireSession();
  if (!["set", "add", "renew"].includes(mode) || !Number.isSafeInteger(cents) ||
      cents < 0 || cents > 99999999999 || (mode === "renew" && cents !== 0)) {
    throw new Error("Valor inválido.");
  }
  await withFinanceLock(async (client) => {
    await client.query(
      `WITH updated AS (
       UPDATE organize_balance
       SET cents = CASE WHEN $1 = 'set' THEN $2::bigint
                        WHEN $1 = 'add' THEN cents + $2::bigint ELSE cents END,
           renewed_at = CASE WHEN $1 = 'renew' THEN $3::date ELSE renewed_at END
       WHERE id = true RETURNING cents
     )
     INSERT INTO organize_balance_events (mode, amount_cents, resulting_cents)
     SELECT $1, $2, cents FROM updated`,
      [mode, cents, dateKey(new Date())],
    );
    if (mode === "renew") {
      await client.query(
        "UPDATE organize_finance_expenses SET archived_at = now() WHERE archived_at IS NULL AND NOT is_monthly",
      );
    }
  });
  return getDashboardData();
}

export async function insertActivity(activity: Activity) {
  await requireSession();
  if (!activity || !validId(activity.id) ||
      typeof activity.title !== "string" || !activity.title.trim() || activity.title.length > 100 ||
      (activity.description !== undefined && (typeof activity.description !== "string" || activity.description.length > 500)) ||
      (activity.estimatedMinutes !== undefined && (!Number.isInteger(activity.estimatedMinutes) ||
        activity.estimatedMinutes < 1 || activity.estimatedMinutes > 1440)) ||
      typeof activity.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(activity.date) ||
      typeof activity.time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(activity.time) ||
      !validId(activity.categoryId) || !["Rotina", "Tarefa"].includes(activity.kind)) {
    throw new Error("Atividade inválida.");
  }
  const result = await db().query(
    `INSERT INTO organize_activities
       (id, title, description, estimated_minutes, activity_date, activity_time, category, kind, category_id)
     SELECT $1, $2, $3, $4, $5, $6, c.name, $8, c.id
     FROM organize_activity_categories c WHERE c.id = $7 AND c.deleted_at IS NULL
     ON CONFLICT (id) DO NOTHING`,
    [activity.id, activity.title.trim(), activity.description ?? null, activity.estimatedMinutes ?? null,
      activity.date, activity.time, activity.categoryId, activity.kind],
  );
  if (!result.rowCount) {
    const existing = await db().query("SELECT id FROM organize_activities WHERE id = $1", [activity.id]);
    if (!existing.rowCount) throw new Error("Categoria não encontrada.");
  }
  return getDashboardData();
}


export async function saveActivityCategory(category: ActivityCategory) {
  await requireSession();
  if (!category || !validId(category.id) || typeof category.name !== "string" ||
      !category.name.trim() || category.name.trim().length > 100 ||
      typeof category.color !== "string" || !/^#[a-f0-9]{6}$/i.test(category.color)) {
    throw new Error("Categoria inválida.");
  }
  const saved = await db().query(
    `WITH updated AS (
       INSERT INTO organize_activity_categories (id, name, color)
       VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, color = EXCLUDED.color
       WHERE organize_activity_categories.deleted_at IS NULL
       RETURNING id, name
     ), synced AS (
       UPDATE organize_activities a SET category = updated.name
       FROM updated WHERE a.category_id = updated.id
     )
     SELECT id FROM updated`,
    [category.id, category.name.trim(), category.color.toUpperCase()],
  );
  if (!saved.rowCount) throw new Error("Categoria não encontrada.");
  return getDashboardData();
}

export async function deleteActivityCategory(id: string) {
  await requireSession();
  if (!validId(id)) throw new Error("Categoria inválida.");
  await db().query("UPDATE organize_activity_categories SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL", [id]);
  return getDashboardData();
}

export async function setActivityCompleted(id: string, completed: boolean) {
  await requireSession();
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || typeof completed !== "boolean") {
    throw new Error("Atividade inválida.");
  }
  await db().query("UPDATE organize_activities SET completed = $2 WHERE id = $1", [id, completed]);
  return getDashboardData();
}

export async function refreshDashboard() {
  await requireSession();
  return getDashboardData();
}
