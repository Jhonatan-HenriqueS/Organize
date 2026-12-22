import type { CSSProperties, ReactNode } from "react";
import { CalendarDays, Check, Clock3, Hourglass, RotateCcw } from "lucide-react";
import { displayDate, weekdays } from "../activities";
import type { Activity } from "../activities";

function durationLabel(minutes?: number) {
  if (!minutes) return "Duração indefinida";
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return [hours ? hours + "h" : "", remainder ? remainder + " min" : ""].filter(Boolean).join(" ");
}

export function LumenTaskCard({ activity, today, onToggle, durationControls }: {
  activity: Activity;
  today: string;
  onToggle: (id: string) => void;
  durationControls?: ReactNode;
}) {
  const { id, title, kind, category, description, date, time, completed, estimatedMinutes } = activity;
  const weekday = weekdays[new Date(date + "T12:00:00Z").getUTCDay()];
  const schedule = date === today ? "Entrega hoje" : date < today ? "Prazo encerrado" : "Entrega em " + displayDate(date);

  return (
    <article data-kind={kind} className="lumen-task-card group flex h-full min-w-0 flex-col rounded-[28px] p-5 transition duration-300 ease-out motion-safe:hover:-translate-y-1" data-completed={completed}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h4 className="text-lg font-semibold tracking-[-0.03em] [overflow-wrap:anywhere]">{title}</h4>
          <span style={{ "--category-color": activity.categoryColor } as CSSProperties} className="lumen-category mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1">
            <span className="size-2.5 rounded-full bg-current" aria-hidden="true" />
            {category}
          </span>
          {description && <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-(--lumen-muted) [overflow-wrap:anywhere]">{description}</p>}
          {completed && <p className="mt-3 flex items-center gap-1 text-xs font-semibold tracking-[0.18em] text-(--lumen-accent) uppercase">Concluída <Check size={16} aria-hidden="true" /></p>}
        </div>
        <span className="lumen-kind shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold">{kind === "Rotina" ? "Rotina" : "Ocasional"}</span>
      </div>

      <div className="mt-6 grid gap-3 text-sm text-(--lumen-muted) sm:grid-cols-2">
        <div className="lumen-detail rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2">
            <CalendarDays size={15} aria-hidden="true" />
            <span className="font-medium text-(--lumen-text)">{kind === "Rotina" ? "Dias da rotina" : "Prazo"}</span>
          </div>
          {kind === "Rotina" ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="lumen-weekday inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold">{weekday}</span>
            </div>
          ) : (
            <p className="mt-2"><time dateTime={date}>{displayDate(date)}</time></p>
          )}
        </div>
        <div className="lumen-detail rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2">
            <Clock3 size={15} aria-hidden="true" />
            <span className="font-medium text-(--lumen-text)">Situação</span>
          </div>
          <p className="mt-2">{completed ? "Concluída" : schedule} · <time dateTime={date + "T" + time}>{time}</time></p>
        </div>
        <div className="lumen-detail rounded-2xl px-4 py-3 sm:col-span-2">
          {durationControls ?? <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium text-(--lumen-text)"><Hourglass size={15} className="shrink-0" aria-hidden="true" /> Duração estimada</span>
            <span className="shrink-0">{durationLabel(estimatedMinutes)}</span>
          </div>}
        </div>
        <button type="button" className="lumen-complete grid h-11 w-full place-items-center rounded-2xl sm:col-span-2"
          aria-pressed={completed} aria-label={(completed ? "Reabrir " : "Concluir ") + title}
          title={completed ? "Reabrir atividade" : "Concluir atividade"} onClick={() => onToggle(id)}>
          {completed ? <RotateCcw size={17} aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
        </button>
      </div>
    </article>
  );
}
