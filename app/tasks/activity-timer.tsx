"use client";

import { Hourglass, Pause, Pencil, Play, Square } from "lucide-react";
import { useEffect, useState } from "react";
import type { Activity } from "../activities";
import type { DashboardData } from "../data";
import { updateActivityTimer } from "../data-actions";
import { Button } from "../reference/button";
import { TaskDialog } from "./task-category";

export function elapsedSeconds(activity: Activity, now: number) {
  return (activity.trackedSeconds ?? 0) + (activity.timerStartedAt ? Math.max(0, Math.floor((now - Date.parse(activity.timerStartedAt)) / 1000)) : 0);
}

export function formatElapsed(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return [hours, minutes].map((value) => String(value).padStart(2, "0")).join(":");
}

export function ActivityTimer({ activity,onData,onEditRoutine }: { activity: Activity; onData: (data: DashboardData)=>void; onEditRoutine?: ()=>void }) {
  const [now,setNow] = useState(() => Date.now());
  const [saving,setSaving] = useState(false);
  const [manual,setManual] = useState(false);
  const [error,setError] = useState("");
  const running = Boolean(activity.timerStartedAt);
  useEffect(() => {
    if (!running) return;
    const tick=window.setInterval(()=>setNow(Date.now()),1000);
    return ()=>window.clearInterval(tick);
  },[running]);
  async function perform(action: "start" | "pause" | "finish" | "manual",minutes?: number) {
    if (saving) return;
    setSaving(true);setError("");
    try { onData(await updateActivityTimer(activity.id,action,minutes)); setNow(Date.now());setManual(false); }
    catch { setError("Não foi possível registrar o tempo."); }
    finally { setSaving(false); }
  }
  const time = elapsedSeconds(activity,now);
  const estimate = (activity.estimatedMinutes ?? 0) * 60;
  const hasActualTime = running || time > 0;
  return <div className="min-w-0">
    <div className="flex min-w-0 items-center justify-between gap-2">
      <span className="flex min-w-0 items-center gap-2 font-medium text-(--lumen-text)"><Hourglass size={15} className="shrink-0" aria-hidden="true" /> Duração estimada</span>
      <span className="shrink-0 font-semibold tabular-nums text-(--lumen-text)" aria-label={hasActualTime ? "Tempo realizado" : "Duração estimada"}>
        {formatElapsed(hasActualTime ? time : estimate)}
      </span>
    </div>
    {hasActualTime && estimate > 0 && <p className="mt-1 text-xs">Estimado: {formatElapsed(estimate)}</p>}

    <div className="mt-3 flex flex-wrap gap-2">
      {!activity.completed && <>
        <Button variant="translucentAction" className="h-10 flex-1 bg-(--lumen-surface) text-(--lumen-text)" disabled={saving} onClick={()=>void perform(running?"pause":"start")}>{running?<Pause size={15}/>:<Play size={15}/>} {running?"Pausar":time?"Retomar":"Iniciar"}</Button>
        <Button variant="translucentAction" className="h-10 flex-1 bg-(--lumen-surface) text-(--lumen-text)" disabled={saving} onClick={()=>void perform("finish")}><Square size={15}/> Finalizar</Button>
      </>}
      <Button variant="translucentAction" className="h-10 flex-1 bg-(--lumen-surface) text-(--lumen-text)" disabled={saving} onClick={()=>setManual(true)}>Tempo manual</Button>
      {onEditRoutine && <Button variant="translucentAction" className="h-10 bg-(--lumen-surface) text-(--lumen-text)" onClick={onEditRoutine} aria-label="Editar rotina"><Pencil size={15}/></Button>}
    </div>
    {error && <p role="alert" className="mt-2 text-xs text-red-500">{error}</p>}
    {manual && <TaskDialog title="Registrar duração" onClose={()=>setManual(false)}>
      <form className="form task-form" onSubmit={(event)=>{event.preventDefault();void perform("manual",Number(new FormData(event.currentTarget).get("minutes")));}}>
        <label>Tempo realizado em minutos<input name="minutes" type="number" required min={0} max={525600} defaultValue={Math.floor((hasActualTime ? time : estimate)/60)}/></label>
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <Button variant="sun" size="form" type="submit" disabled={saving}>Salvar e concluir</Button>
      </form>
    </TaskDialog>}
  </div>;
}
