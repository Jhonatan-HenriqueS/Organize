"use server";

import { redirect } from "next/navigation";
import { readSession } from "../auth/store";
import { dateKey } from "../activities";
import { withFinanceLock } from "../data";
import { db } from "../database";
import type { FinanceReportData } from "./report-model";

export async function getFinanceReportData(): Promise<FinanceReportData> {
  if (!await readSession()) redirect("/login");
  await withFinanceLock(async () => undefined);
  const result = await db().query<Omit<FinanceReportData, "issuedAt" | "balanceBase"> & { balanceBase: string }>(
    `SELECT cents AS "balanceBase", to_char(renewed_at, 'YYYY-MM-DD') AS "renewedAt",
      COALESCE((
        SELECT json_agg(json_build_object('id', c.id, 'name', c.name, 'color', c.color, 'limitCents', c.limit_cents))
        FROM organize_finance_categories c
        WHERE c.deleted_at IS NULL OR EXISTS (
          SELECT 1 FROM organize_finance_expenses e WHERE e.category_id = c.id AND e.archived_at IS NULL
        )
      ), '[]'::json) AS categories,
      COALESCE((
        SELECT json_agg(json_build_object(
          'id', id, 'name', name, 'amountCents', amount_cents, 'date', to_char(expense_date, 'YYYY-MM-DD'),
          'categoryId', category_id, 'categoryName', category_name, 'categoryColor', category_color,
          'isMonthly', is_monthly, 'recurrenceLabel', recurrence_label
        ))
        FROM organize_finance_expenses WHERE archived_at IS NULL
      ), '[]'::json) AS expenses
      FROM organize_balance WHERE id = true`,
  );
  return { ...result.rows[0], balanceBase: Number(result.rows[0].balanceBase), issuedAt: dateKey(new Date()) };
}

export async function getHistoricalReportData(id: string): Promise<FinanceReportData> {
  if (!await readSession()) redirect("/login");
  if (!/^[a-f0-9-]{36}$/i.test(id)) throw new Error("Ciclo inválido.");
  const result = await db().query<Omit<FinanceReportData,"issuedAt" | "balanceBase"> & { balanceBase: string }>(
    `SELECT balance_base AS "balanceBase",categories,expenses,to_char(started_at,'YYYY-MM-DD') AS "renewedAt",to_char(ended_at,'YYYY-MM-DD') AS "endedAt" FROM organize_finance_cycles WHERE id=$1`, [id]);
  if (!result.rowCount) throw new Error("Ciclo não encontrado.");
  return {...result.rows[0],balanceBase:Number(result.rows[0].balanceBase),issuedAt:dateKey(new Date())};
}
