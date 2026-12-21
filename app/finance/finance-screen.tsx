"use client";

import { createContext, useContext, useRef } from "react";
import { Toaster } from "sonner";
import type { DashboardData } from "../data";
import { CategoriesContent } from "./CategoriesContent";
import { HistoryContent } from "./HistoryContent";
import { ReportsContent } from "./ReportsContent";
import { GastosContent } from "./GastosContent";
import "./finance.css";

type Props = {
  section: "Gastos comuns" | "Gastos fixos" | "Categorias" | "Relatórios" | "Histórico";
  data: DashboardData;
  onData: (data: DashboardData) => void;
};

type Result =
  | { success: true; data: DashboardData }
  | { success: false; message: string };

const FinanceContext = createContext<{
  data: DashboardData;
  perform: (action: () => Promise<DashboardData>) => Promise<Result>;
} | null>(null);

export function useFinance() {
  const context = useContext(FinanceContext);
  if (!context) throw new Error("Missing finance context.");
  return context;
}

export function FinanceScreen({ section, data, onData }: Props) {
  const saving = useRef(false);

  async function perform(action: () => Promise<DashboardData>): Promise<Result> {
    if (saving.current) return { success: false, message: "Aguarde a operação em andamento." };
    saving.current = true;
    try {
      const nextData = await action();
      onData(nextData);
      return { success: true, data: nextData };
    } catch (error) {
      console.error(error);
      return { success: false, message: "Não foi possível salvar. Confira os dados e tente novamente." };
    } finally {
      saving.current = false;
    }
  }

  return (
    <FinanceContext.Provider value={{ data, perform }}>
      <div className="finance-module">
        {section === "Gastos comuns" || section === "Gastos fixos" ? (
          <GastosContent key={section} fixed={section === "Gastos fixos"} />
        ) : section === "Categorias" ? <CategoriesContent /> : section === "Histórico" ? <HistoryContent /> : <ReportsContent />}
        <Toaster richColors position="bottom-right" />
      </div>
    </FinanceContext.Provider>
  );
}
