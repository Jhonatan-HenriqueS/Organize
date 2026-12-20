import type { FinanceCategory, FinanceExpense } from "../finance-types";

export type FinanceReportData = {
  categories: FinanceCategory[];
  expenses: FinanceExpense[];
  renewedAt: string | null;
  issuedAt: string;
};

export type CategoryReport = {
  id: string;
  name: string;
  color: string;
  limit: number | null;
  expenses: FinanceExpense[];
  spent: number;
  balance: number | null;
};

function order(balance: number | null) {
  if (balance === null) return 3;
  if (balance > 0) return 0;
  if (balance === 0) return 1;
  return 2;
}

export function buildFinanceReport(data: FinanceReportData) {
  const categories = new Map<string, CategoryReport>();
  for (const category of data.categories) {
    categories.set(category.id, {
      id: category.id, name: category.name, color: category.color, limit: category.limitCents,
      expenses: [], spent: 0, balance: null,
    });
  }
  for (const expense of data.expenses) {
    let category = categories.get(expense.categoryId);
    if (!category) {
      category = {
        id: expense.categoryId, name: expense.categoryName, color: expense.categoryColor, limit: null,
        expenses: [], spent: 0, balance: null,
      };
      categories.set(category.id, category);
    }
    category.expenses.push(expense);
    category.spent += expense.amountCents;
  }

  const reports = [...categories.values()];
  for (const category of reports) {
    category.expenses.sort((first, second) => first.date.localeCompare(second.date) || first.name.localeCompare(second.name, "pt-BR"));
    category.balance = category.limit === null ? null : category.limit - category.spent;
  }
  reports.sort((first, second) =>
    order(first.balance) - order(second.balance) || first.name.localeCompare(second.name, "pt-BR") || first.id.localeCompare(second.id));
  const limited = reports.filter((category) => category.limit !== null);
  const totalLimit = limited.length ? limited.reduce((sum, category) => sum + (category.limit ?? 0), 0) : null;
  const totalSpent = reports.reduce((sum, category) => sum + category.spent, 0);
  const totalBalance = totalLimit === null ? null : totalLimit - totalSpent;
  const exceeded = reports.filter((category) => category.balance !== null && category.balance < 0);
  return {
    reports, totalLimit, totalSpent, totalBalance, exceeded,
    totalExceeded: exceeded.reduce((sum, category) => sum + (category.balance ?? 0), 0),
    hasUnbudgeted: reports.some((category) => category.limit === null),
    renewedAt: data.renewedAt, issuedAt: data.issuedAt,
  };
}
