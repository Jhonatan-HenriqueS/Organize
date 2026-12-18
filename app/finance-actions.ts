"use server";

import { redirect } from "next/navigation";
import { readSession } from "./auth/store";
import { getDashboardData, withFinanceLock } from "./data";
import type { FinanceCategory, FinanceExpenseInput } from "./finance-types";

const maximumCents = 99999999999;

async function requireSession() {
  if (!await readSession()) redirect("/login");
}

function validId(id: unknown): id is string {
  return typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function validName(name: unknown): name is string {
  return typeof name === "string" && name.trim().length > 0 && name.trim().length <= 100;
}

function validCents(cents: unknown, minimum: number): cents is number {
  return typeof cents === "number" && Number.isSafeInteger(cents) && cents >= minimum && cents <= maximumCents;
}

function validDate(date: unknown): date is string {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000")) return false;
  const parsed = new Date(date + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export async function saveCategory(input: FinanceCategory) {
  await requireSession();
  if (!input || !validId(input.id) || !validName(input.name) || typeof input.color !== "string" ||
      !/^#[a-f0-9]{6}$/i.test(input.color) || (input.limitCents !== null && !validCents(input.limitCents, 0))) {
    throw new Error("Categoria inválida.");
  }

  const name = input.name.trim();
  const color = input.color.toUpperCase();
  await withFinanceLock(async (client) => {
    const duplicate = await client.query(
      "SELECT 1 FROM organize_finance_categories WHERE deleted_at IS NULL AND lower(name) = lower($1) AND id <> $2",
      [name, input.id],
    );
    if (duplicate.rowCount) throw new Error("Já existe uma categoria com este nome.");

    const saved = await client.query(
      `INSERT INTO organize_finance_categories (id, name, color, limit_cents)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, color = EXCLUDED.color, limit_cents = EXCLUDED.limit_cents
       WHERE organize_finance_categories.deleted_at IS NULL`,
      [input.id, name, color, input.limitCents],
    );
    if (!saved.rowCount) throw new Error("Categoria não encontrada.");

    await client.query(
      "UPDATE organize_finance_expenses SET category_name = $2, category_color = $3 WHERE category_id = $1",
      [input.id, name, color],
    );
  });
  return getDashboardData();
}

export async function deleteCategory(id: string) {
  await requireSession();
  if (!validId(id)) throw new Error("Categoria inválida.");
  await withFinanceLock(async (client) => {
    await client.query("UPDATE organize_finance_categories SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL", [id]);
  });
  return getDashboardData();
}

export async function saveExpense(input: FinanceExpenseInput) {
  await requireSession();
  if (!input || !validId(input.id) || !validName(input.name) || !validCents(input.amountCents, 1) ||
      !validDate(input.date) || !validId(input.categoryId) || typeof input.isMonthly !== "boolean" ||
      (input.isMonthly && (typeof input.recurrenceLabel !== "string" ||
        !input.recurrenceLabel.trim() || input.recurrenceLabel.trim().length > 120))) {
    throw new Error("Gasto inválido.");
  }

  await withFinanceLock(async (client) => {
    const category = await client.query<{ name: string; color: string }>(
      `SELECT name, color FROM organize_finance_categories
       WHERE id = $1 AND (
         deleted_at IS NULL OR EXISTS (
           SELECT 1 FROM organize_finance_expenses WHERE id = $2 AND category_id = $1 AND archived_at IS NULL
         )
       )`,
      [input.categoryId, input.id],
    );
    if (!category.rowCount) throw new Error("Categoria não encontrada.");
    const { name, color } = category.rows[0];

    const saved = await client.query(
      `INSERT INTO organize_finance_expenses
        (id, name, amount_cents, expense_date, category_id, category_name, category_color, is_monthly, recurrence_label)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name, amount_cents = EXCLUDED.amount_cents, expense_date = EXCLUDED.expense_date,
         category_id = EXCLUDED.category_id, category_name = EXCLUDED.category_name,
         category_color = EXCLUDED.category_color, is_monthly = EXCLUDED.is_monthly, recurrence_label = EXCLUDED.recurrence_label
       WHERE organize_finance_expenses.archived_at IS NULL`,
      [input.id, input.name.trim(), input.amountCents, input.date, input.categoryId, name, color,
        input.isMonthly, input.isMonthly ? input.recurrenceLabel!.trim() : null],
    );
    if (!saved.rowCount) throw new Error("Gasto fora do ciclo atual.");
  });
  return getDashboardData();
}

export async function deleteExpense(id: string) {
  await requireSession();
  if (!validId(id)) throw new Error("Gasto inválido.");
  await withFinanceLock(async (client) => {
    await client.query("DELETE FROM organize_finance_expenses WHERE id = $1 AND archived_at IS NULL", [id]);
  });
  return getDashboardData();
}
