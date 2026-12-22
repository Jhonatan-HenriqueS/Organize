"use client";
import { useState } from "react";
import { addDays, displayDate, getWeekProgress, weekStart } from "../activities";
import type { DashboardData } from "../data";
import { formatElapsed } from "./activity-timer";
import { Button } from "../reference/button";

export function ProductivityContent({ data,today }: { data: DashboardData; today:string }) {
  const [previous,setPrevious] = useState(false);
  const start=addDays(weekStart(today),previous?-7:0);
  const end=addDays(start,6);
  const progress=getWeekProgress(data.activities,start,"Todas");
  const last=getWeekProgress(data.activities,addDays(start,-7),"Todas");
  const categories=new Map<string,{name:string;color:string;estimated:number;actual:number;completed:number}>();
  for(const activity of progress.selected) {
    const row=categories.get(activity.categoryId)??{name:activity.category,color:activity.categoryColor,estimated:0,actual:0,completed:0};
    row.estimated+=(activity.estimatedMinutes??0)*60;row.actual+=activity.trackedSeconds??0;row.completed+=Number(activity.completed);
    categories.set(activity.categoryId,row);
  }
  const total=[...categories.values()].reduce((sum,row)=>sum+row.actual,0);
  const estimate=[...categories.values()].reduce((sum,row)=>sum+row.estimated,0);
  const lastTime=last.selected.reduce((sum,row)=>sum+(row.trackedSeconds??0),0);
  return <section className="mx-auto flex w-full max-w-5xl flex-col gap-6">
    <div className="rounded-[30px] bg-white p-5 shadow-lg sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-2xl font-bold text-slate-950">Produtividade</h2><p className="mt-1 text-sm text-slate-500">{displayDate(start)} a {displayDate(end)}</p></div>
        <div className="flex gap-2"><Button variant={previous?"translucentAction":"sun"} size="cta" onClick={()=>setPrevious(false)}>Atual</Button><Button variant={previous?"sun":"translucentAction"} size="cta" onClick={()=>setPrevious(true)}>Anterior</Button></div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {[["Concluídas",`${progress.complete} / ${progress.planned}`],["Tempo realizado",formatElapsed(total)],["Tempo estimado",formatElapsed(estimate)]].map(([label,value])=><div className="rounded-2xl bg-orange-50/45 p-4" key={label}><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-xl font-bold text-slate-950">{value}</p></div>)}
      </div>
      <div className="mt-4 space-y-1 text-sm text-slate-500">
        <p>Semana anterior: {last.complete} de {last.planned} concluídas</p>
        <p>Tempo investido: {formatElapsed(lastTime)}</p>
      </div>
    </div>
    <section className="rounded-[28px] bg-white p-5 shadow-lg">
      <h3 className="mb-4 text-sm font-bold text-slate-950">Tempo por categoria</h3>
      {[...categories.values()].sort((a,b)=>b.actual-a.actual).map((row)=><article key={row.name} className="mb-3 rounded-2xl bg-orange-50/45 p-4"><div className="flex items-center gap-3"><span className="size-5 rounded-full" style={{backgroundColor:row.color}}/><strong className="text-sm text-slate-950">{row.name}</strong></div><div className="mt-2 space-y-1 text-sm text-slate-500">
        <p>Realizado: {formatElapsed(row.actual)}</p>
        <p>Estimado: {formatElapsed(row.estimated)}</p>
        <p>Concluídas: {row.completed}</p>
      </div><div className="mt-3 h-2 rounded-full bg-slate-300/30"><div className="h-full rounded-full" style={{backgroundColor:row.color,width:`${row.estimated?Math.min(100,row.actual/row.estimated*100):row.actual?100:0}%`}}/></div></article>)}
      {!categories.size && <p className="rounded-2xl bg-orange-50/45 p-6 text-center text-sm text-slate-500">Nenhuma atividade no período.</p>}
    </section>
  </section>;
}
