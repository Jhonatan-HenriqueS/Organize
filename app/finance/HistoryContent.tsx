"use client";
import { Download } from "lucide-react";
import { useState } from "react";
import { useFinance } from "./finance-screen";
import { formatCurrency } from "./currency";
import { getHistoricalReportData } from "./report-actions";
import { Button } from "../reference/button";

function date(value: string | null) {
  return value ? value.split("-").reverse().join("/") : "Início dos registros";
}

export function HistoryContent() {
  const {data:{cycles}}=useFinance();
  const [exporting,setExporting]=useState<string|null>(null);
  const [error,setError]=useState("");
  async function download(id:string) {
    if(exporting) return;
    setExporting(id);setError("");
    try {
      const [data,{createFinanceReportPDF}]=await Promise.all([getHistoricalReportData(id),import("./report-pdf")]);
      createFinanceReportPDF(data).save(`organize-ciclo-${data.endedAt}-${id.slice(0,8)}.pdf`);
    } catch {setError("Não foi possível exportar o ciclo.");}
    finally {setExporting(null);}
  }
  return <section className="mx-auto flex w-full max-w-5xl flex-col gap-6">
    <div className="rounded-[30px] bg-white p-5 shadow-lg sm:p-6"><h2 className="text-2xl font-bold text-slate-950">Histórico financeiro</h2></div>
    <section className="rounded-[28px] bg-white p-4 shadow-lg sm:p-5">
      {cycles.map(cycle=><article key={cycle.id} className="mb-3 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-orange-50/45 p-5">
        <div><h3 className="font-bold text-slate-950">{date(cycle.startedAt)} – {date(cycle.endedAt)}</h3><p className="mt-2 text-sm text-slate-500">Saldo inicial {formatCurrency(cycle.balanceBase)} · Gastos {formatCurrency(cycle.spent)}</p><p className={cycle.balanceBase<cycle.spent?"mt-2 text-sm font-semibold text-red-500":"mt-2 text-sm font-semibold text-green-600"}>{cycle.balanceBase<cycle.spent?"Ultrapassou":cycle.balanceBase===cycle.spent?"Dentro do limite":"Economizou"} {formatCurrency(cycle.balanceBase-cycle.spent)}</p></div>
        <Button variant="sun" size="cta" disabled={Boolean(exporting)} onClick={()=>void download(cycle.id)}><Download size={16}/> {exporting===cycle.id?"Exportando...":"Exportar PDF"}</Button>
      </article>)}
      {!cycles.length && <p className="rounded-3xl bg-orange-50/70 p-8 text-center text-sm font-semibold text-slate-500">Nenhum ciclo encerrado.</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-500">{error}</p>}
    </section>
  </section>;
}
