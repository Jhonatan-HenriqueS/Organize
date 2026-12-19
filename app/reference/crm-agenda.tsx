import { Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./card";
import { dashboardCardClass } from "./crm-style";
import { cn } from "./utils";
import { displayDate } from "../activities";
import type { Activity } from "../activities";

export function DashboardRecords({
  rows, today, onToggle, onCreate,
}: {
  rows: Activity[];
  today: string;
  onToggle: (id: string) => void;
  onCreate: () => void;
}) {
  return (
    <Card className={cn(dashboardCardClass, "xl:col-start-1 xl:row-start-2")}>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 p-5 pb-1 sm:p-6 sm:pb-1">
        <CardTitle><h2 className="text-sm font-medium">Próximas atividades</h2></CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Hoje, {displayDate(today)}</span>
          {rows.length > 0 && <button type="button" className="crm-filter" onClick={onCreate}>Nova atividade</button>}
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col p-5 pt-3 sm:p-6 sm:pt-3">
        {rows.length === 0 ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-1.5 py-8 text-center">
            <p className="text-sm font-medium">Nenhuma atividade restante hoje.</p>
            <button type="button" className="mt-2 rounded-md bg-primary/20 px-3 py-2 text-xs" onClick={onCreate}>Nova atividade</button>
          </div>
        ) : (
          <div className="relative min-h-[200px] xl:flex-1">
            <ul tabIndex={0} aria-label="Atividades de hoje em ordem de horário"
              className="crm-agenda-list max-h-[260px] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin] xl:absolute xl:inset-0 xl:max-h-none">
              {rows.map((activity, index) => (
                <li key={activity.id} className="crm-agenda-row flex min-w-0 flex-col gap-1.5 rounded-xl bg-primary/10 px-3.5 py-3 min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between min-[420px]:gap-3">
                  <span className="min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere]">{activity.title}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="flex items-baseline gap-2 text-xs min-[420px]:flex-col min-[420px]:items-end min-[420px]:gap-0.5">
                      <time dateTime={activity.date + "T" + activity.time} className="tabular-nums">{activity.time}</time>
                      <span className="crm-agenda-label">{index === 0 ? "A seguir" : "Hoje"}</span>
                    </span>
                    <button type="button" className="grid size-8 place-items-center rounded-md crm-agenda-label hover:bg-primary/20"
                      aria-label={"Concluir " + activity.title} onClick={() => onToggle(activity.id)}>
                      <Check size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
