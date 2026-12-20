"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { getFinanceReportData } from "./report-actions";
import { Button } from "../reference/button";

export function ReportsContent() {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  async function exportReport() {
    if (exporting) return;
    setExporting(true);
    setError("");
    try {
      const [data, { createFinanceReportPDF }] = await Promise.all([
        getFinanceReportData(),
        import("./report-pdf"),
      ]);
      createFinanceReportPDF(data).save(`organize-relatorio-financeiro-${data.issuedAt}.pdf`);
    } catch {
      setError("Não foi possível exportar o relatório. Tente novamente.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="finance-report-screen grid min-w-0 place-items-center">
      <section className="w-full max-w-md rounded-[30px] bg-(--panel) p-6 text-center shadow-[0_18px_54px_rgba(255,136,0,0.1),0_18px_50px_rgba(15,23,42,0.12)] sm:p-10">
        <Button type="button" variant="sun" size="cta" onClick={exportReport} disabled={exporting}
          className="h-auto min-h-12 w-full whitespace-normal py-3">
          <Download size={18} /> {exporting ? "Exportando..." : "Exportar relatório das finanças"}
        </Button>
        {error && <p role="alert" className="mt-4 text-sm text-red-500">{error}</p>}
      </section>
    </div>
  );
}
