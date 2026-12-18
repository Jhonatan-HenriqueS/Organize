export interface FinanceCategory {
  id: string;
  name: string;
  color: string;
  limitCents: number | null;
}

export interface FinanceExpense {
  id: string;
  name: string;
  amountCents: number;
  date: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  isMonthly: boolean;
  recurrenceLabel?: string;
}

export type FinanceExpenseInput = Omit<FinanceExpense, "categoryName" | "categoryColor">;
