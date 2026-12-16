export const dashboardCardClass = "dashboard-surface min-w-0 gap-0 rounded-2xl bg-card py-0";

export const formatCount = new Intl.NumberFormat("pt-BR").format;
export const formatPercentage = (percentage: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(percentage) + "%";
