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
  scheduleId?: string;
  scheduledOnly?: boolean;
}

export type FinanceExpenseInput = Omit<FinanceExpense, "categoryName" | "categoryColor">;

export type FixedSchedule = { id: string; name: string; amountCents: number; categoryId: string; categoryName: string; categoryColor: string; recurrenceLabel: string; nextDue: string };
export type FinanceCycleSummary = { id: string; startedAt: string | null; endedAt: string; balanceBase: number; spent: number };
