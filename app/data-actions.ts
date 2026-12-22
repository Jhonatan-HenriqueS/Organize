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

export async function resetDashboardData(confirmation: string) {
  await requireSession();
  if (confirmation !== "confirmar") throw new Error("Confirmação inválida.");
  await db().query("SELECT public.organize_reset_data($1::text)", [confirmation]);
  return getDashboardData();
}

export async function updateBalance(mode: "set" | "add" | "renew", cents: number) {
  await requireSession();
  if (!["set", "add", "renew"].includes(mode) || !Number.isSafeInteger(cents) ||
      cents < 0 || cents > 99999999999 || (mode === "renew" && cents !== 0)) {
    throw new Error("Valor inválido.");
  }
  await withFinanceLock(async (client) => {
    if (mode === "renew") {
      await client.query(`SELECT organize_close_cycle($1::date) FROM organize_balance WHERE id=true AND
        (renewed_at IS DISTINCT FROM $1::date OR EXISTS (SELECT 1 FROM organize_finance_expenses WHERE archived_at IS NULL))`, [dateKey(new Date())]);
    } else {
      await client.query(
        `WITH updated AS (
          UPDATE organize_balance SET cents=CASE WHEN $1='set' THEN $2::bigint ELSE cents+$2::bigint END
          WHERE id=true RETURNING cents
        ) INSERT INTO organize_balance_events(mode,amount_cents,resulting_cents)
        SELECT $1,$2,cents FROM updated`, [mode,cents],
      );
    }
  });
  return getDashboardData();
}

export async function scheduleBalanceRenewal(day: number | null) {
  await requireSession();
  if (day !== null && (!Number.isInteger(day) || day < 1 || day > 31)) throw new Error("Dia inválido.");
  await withFinanceLock(async (client) => {
    await client.query("UPDATE organize_balance SET renewal_day=$1::integer, next_renewal=organize_month_day_after($2::date,$1::integer) WHERE id=true", [day,dateKey(new Date())]);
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
  const parsedDate = new Date(activity.date + "T00:00:00Z");
  if (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0,10) !== activity.date) throw new Error("Data inválida.");
  if (activity.kind === "Rotina" && activity.routineDays?.length) {
    const days = [...new Set(activity.routineDays)];
    if (days.length > 7 || days.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) throw new Error("Dias inválidos.");
    await withFinanceLock(async (client) => {
      const result = await client.query(
        `INSERT INTO organize_routines(id,title,description,estimated_minutes,category_id,activity_time,weekdays,starts_on)
          SELECT $1,$2,$3,$4,c.id,$6,$7,$8 FROM organize_activity_categories c WHERE c.id=$5 AND c.deleted_at IS NULL
          ON CONFLICT(id) DO NOTHING`,
        [activity.id,activity.title.trim(),activity.description??null,activity.estimatedMinutes??null,activity.categoryId,activity.time,days,activity.date],
      );
      if (!result.rowCount && !(await client.query("SELECT id FROM organize_routines WHERE id=$1",[activity.id])).rowCount) throw new Error("Categoria não encontrada.");
    });
    return getDashboardData();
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
  await db().query(`UPDATE organize_activities SET completed=$2,
    tracked_seconds=tracked_seconds+CASE WHEN $2 AND timer_started_at IS NOT NULL THEN greatest(0,floor(extract(epoch FROM now()-timer_started_at)))::bigint ELSE 0 END,
    timer_started_at=CASE WHEN $2 THEN NULL ELSE timer_started_at END WHERE id=$1`, [id, completed]);
  return getDashboardData();
}

export async function refreshDashboard() {
  await requireSession();
  return getDashboardData();
}

export async function updateActivityTimer(id: string, action: "start" | "pause" | "finish" | "manual", minutes?: number) {
  await requireSession();
  if (!validId(id) || !["start","pause","finish","manual"].includes(action) ||
      (action === "manual" && (!Number.isInteger(minutes) || minutes! < 0 || minutes! > 525600))) throw new Error("Tempo inválido.");
  await db().query(`UPDATE organize_activities SET
    tracked_seconds=CASE WHEN $2='manual' THEN $3::bigint*60 WHEN $2 IN ('pause','finish') AND timer_started_at IS NOT NULL
      THEN tracked_seconds+greatest(0,floor(extract(epoch FROM now()-timer_started_at)))::bigint ELSE tracked_seconds END,
    timer_started_at=CASE WHEN $2='start' THEN coalesce(timer_started_at,now()) ELSE NULL END,
    completed=CASE WHEN $2='finish' OR $2='manual' THEN true ELSE completed END
    WHERE id=$1 AND ($2<>'start' OR NOT completed)`, [id,action,minutes??0]);
  return getDashboardData();
}

export async function editRoutine(id: string, activity: Activity) {
  await requireSession();
  const days = [...new Set(activity?.routineDays ?? [])];
  if (!activity || !validId(id) || !validId(activity.categoryId) || typeof activity.title !== "string" || !activity.title.trim() || activity.title.length > 100 ||
      (activity.description?.length ?? 0) > 500 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(activity.time) ||
      !days.length || days.length > 7 || days.some((day)=>!Number.isInteger(day)||day<0||day>6) ||
      (activity.estimatedMinutes !== undefined && (!Number.isInteger(activity.estimatedMinutes) || activity.estimatedMinutes<1 || activity.estimatedMinutes>1440))) throw new Error("Rotina inválida.");
  const today = dateKey(new Date());
  await withFinanceLock(async (client) => {
    const result = await client.query(`UPDATE organize_routines r SET title=$2,description=$3,estimated_minutes=$4,category_id=c.id,activity_time=$6,weekdays=$7,generated_through=least(coalesce(r.generated_through,$8::date),$8::date)
      FROM organize_activity_categories c WHERE r.id=$1 AND c.id=$5 AND c.deleted_at IS NULL`,
      [id,activity.title.trim(),activity.description??null,activity.estimatedMinutes??null,activity.categoryId,activity.time,days,today]);
    if (!result.rowCount) {
      const legacy = await client.query(`INSERT INTO organize_routines(id,title,description,estimated_minutes,category_id,activity_time,weekdays,starts_on)
        SELECT a.id,$2,$3,$4,c.id,$6,$7,greatest(a.activity_date,$8::date+1)
        FROM organize_activities a JOIN organize_activity_categories c ON c.id=$5 AND c.deleted_at IS NULL
        WHERE a.id=$1 AND a.kind='Rotina' AND a.routine_id IS NULL ON CONFLICT(id) DO NOTHING`,
        [id,activity.title.trim(),activity.description??null,activity.estimatedMinutes??null,activity.categoryId,activity.time,days,today]);
      if (!legacy.rowCount) throw new Error("Rotina não encontrada.");
      await client.query("UPDATE organize_activities SET routine_id=$1 WHERE id=$1",[id]);
      return;
    }
    await client.query("DELETE FROM organize_activities WHERE routine_id=$1 AND activity_date>$2 AND NOT completed AND tracked_seconds=0 AND timer_started_at IS NULL",[id,today]);
  });
  return getDashboardData();
}
