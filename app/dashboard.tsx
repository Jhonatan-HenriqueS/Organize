"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  categories, dateKey, getUpcomingActivities,
  moneyFormatter, timeKey, timeZone,
} from "./activities";
import type { Activity, Category, Kind } from "./activities";
import { DashboardHeader } from "./reference/finance-header";
import type { DashboardPageKey as Screen, Profile } from "./reference/finance-header";
import { ExpenseSummaryCard } from "./reference/finance-balance";
import { Button } from "./reference/button";
import { DashboardCharts } from "./reference/crm-charts";
import { DashboardRecords } from "./reference/crm-agenda";
import { logoutAll, logoutCurrent, refreshSession } from "./auth/actions";
import { insertActivity, refreshDashboard, setActivityCompleted, updateBalance } from "./data-actions";
import type { getDashboardData } from "./data";
import { FinanceScreen } from "./finance/finance-screen";
import { LumenTaskCard } from "./reference/lumen-task-card";

type ActivityFilter = Kind | "Todas";
const activityFilters = [
  { value: "Todas", label: "Todas" },
  { value: "Tarefa", label: "Tarefas" },
  { value: "Rotina", label: "Rotinas" },
] as const;
const activitiesPerPage = 8;

function Dialog({
  open, onClose, title, children,
}: {
  open: boolean; onClose: () => void; title: string; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
    if (!open && element?.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className="dialog"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-heading">
          <h2>{title}</h2>
          <button type="button" className="icon-button" aria-label="Fechar" onClick={onClose}><X size={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function BalanceForm({ onSave }: { onSave: (mode: "set" | "add" | "renew", cents: number) => void }) {
  const [mode, setMode] = useState<"set" | "add" | "renew">("set");
  const [amount, setAmount] = useState("");
  const valid = /^\d{1,9}([,.]\d{1,2})?$/.test(amount.trim());

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "renew" || valid) {
      onSave(mode, mode === "renew" ? 0 : Math.round(Number(amount.replace(",", ".")) * 100));
    }
  }

  return (
    <form onSubmit={submit} className="form">
      <label>Operação
        <select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}>
          <option value="set">Definir saldo</option><option value="add">Acrescentar saldo</option><option value="renew">Renovar agora</option>
        </select>
      </label>
      {mode === "renew" ? (
        <p className="subtle">Abre um novo ciclo com o saldo-base atual.</p>
      ) : (
        <label>Valor em reais
          <input required inputMode="decimal" placeholder="0,00" value={amount} onChange={(event) => setAmount(event.target.value)} />
        </label>
      )}
      <button className="primary-button" type="submit" disabled={mode !== "renew" && !valid}>
        {mode === "renew" ? "Renovar saldo" : "Salvar saldo"}
      </button>
    </form>
  );
}

function ActivityForm({ today, defaultKind, onSave }: { today: string; defaultKind: Kind; onSave: (activity: Activity) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title")).trim();
    if (!title) return;
    const minutes = Number(form.get("estimatedMinutes"));
    onSave({
      id: crypto.randomUUID(),
      title,
      description: String(form.get("description")).trim() || undefined,
      estimatedMinutes: minutes > 0 ? minutes : undefined,
      date: String(form.get("date")),
      time: String(form.get("time")),
      category: form.get("category") as Category,
      kind: form.get("kind") as Kind,
      completed: false,
    });
  }

  return (
    <form onSubmit={submit} className="form">
      <label>Título<input name="title" required maxLength={100} placeholder="Ex. Revisar as tarefas da semana" /></label>
      <label>Descrição<textarea name="description" rows={3} maxLength={500} /></label>
      <div className="form-row">
        <label>Data<input type="date" name="date" defaultValue={today} required /></label>
        <label>Horário<input type="time" name="time" required /></label>
      </div>
      <div className="form-row">
        <label>Tipo<select name="kind" defaultValue={defaultKind}><option>Rotina</option><option>Tarefa</option></select></label>
        <label>Categoria<select name="category">{Object.keys(categories).map((item) => <option key={item}>{item}</option>)}</select></label>
      </div>
      <label>Duração estimada em minutos<input type="number" name="estimatedMinutes" min={1} max={1440} step={1} /></label>
      <button className="primary-button" type="submit">Salvar atividade</button>
    </form>
  );
}

function ActivityList({
  activities, today, filter, onFilterChange, onToggle,
}: {
  activities: Activity[]; today: string; filter: ActivityFilter;
  onFilterChange: (filter: ActivityFilter) => void; onToggle: (id: string) => void;
}) {
  const [page, setPage] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const tasks = activities.filter((activity) => filter === "Todas" || activity.kind === filter)
    .sort((first, second) => {
      const firstPast = first.date < today;
      const secondPast = second.date < today;
      if (firstPast !== secondPast) return Number(firstPast) - Number(secondPast);
      if (first.date !== second.date) {
        return firstPast ? second.date.localeCompare(first.date) : first.date.localeCompare(second.date);
      }
      return Number(first.completed) - Number(second.completed) || first.time.localeCompare(second.time);
    });
  const pageCount = Math.ceil(tasks.length / activitiesPerPage);
  const pageTasks = tasks.slice(page * activitiesPerPage, (page + 1) * activitiesPerPage);

  function changePage(next: number) {
    setPage(next);
    heading.current?.scrollIntoView({ block: "start" });
  }

  return (
    <section className="lumen-activities" aria-labelledby="activities-title">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h3 id="activities-title" ref={heading} className="scroll-mt-28 text-base font-semibold">Atividades cadastradas</h3>
        <div className="lumen-filters flex flex-wrap gap-1 rounded-xl p-1" role="group" aria-label="Filtrar por tipo de atividade">
          {activityFilters.map(({ value, label }) => (
            <button type="button" key={value} className="lumen-filter min-h-10 rounded-lg px-2.5 text-xs font-medium"
              aria-pressed={filter === value} onClick={() => onFilterChange(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {tasks.length === 0 ? (
        <p className="lumen-detail rounded-2xl p-6 text-center text-sm text-(--lumen-muted)">Nenhuma atividade com este filtro.</p>
      ) : (
        <div className="grid gap-7 xl:grid-cols-2">
          {pageTasks.map((activity) => <LumenTaskCard key={activity.id} activity={activity} today={today} onToggle={onToggle} />)}
        </div>
      )}
      {pageCount > 1 && (
        <nav className="mt-5 flex flex-wrap items-center justify-end gap-2" aria-label="Páginas das atividades">
          <button type="button" className="lumen-filter min-h-10 rounded-lg px-2.5 text-xs" disabled={page === 0} onClick={() => changePage(page - 1)}>Anterior</button>
          <span className="text-xs text-(--lumen-muted)" aria-live="polite">{page + 1} de {pageCount}</span>
          <button type="button" className="lumen-filter min-h-10 rounded-lg px-2.5 text-xs" disabled={page + 1 === pageCount} onClick={() => changePage(page + 1)}>Seguinte</button>
        </nav>
      )}
    </section>
  );
}

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

export function Dashboard({ initialTime, profile, initialData }: { initialTime: string; profile: Profile; initialData: DashboardData }) {
  const [currentTime, setCurrentTime] = useState(() => new Date(initialTime));
  const [data, setData] = useState(initialData);
  const { activities, balance, balanceBase } = data;
  const saving = useRef(false);
  const dataRevision = useRef(0);
  const [screen, setScreen] = useState<Screen>("Dashboard");
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("Todas");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [dialog, setDialog] = useState<"activity" | "balance" | null>(null);
  const [feedback, setFeedback] = useState("");
  const today = dateKey(currentTime);
  const upcoming = getUpcomingActivities(activities, today, timeKey(currentTime));


  useEffect(() => {
    void refreshSession().catch(() => undefined);
    function refresh() {
      if (saving.current) return;
      saving.current = true;
      const revision = dataRevision.current;
      void refreshDashboard().then((nextData) => {
        if (dataRevision.current === revision) setData(nextData);
      }).catch(() => undefined)
        .finally(() => { saving.current = false; });
    }
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      setCurrentTime((previous) =>
        Math.floor(previous.getTime() / 60_000) === Math.floor(now.getTime() / 60_000) ? previous : now,
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(""), 3800);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  function selectScreen(next: Screen) {
    setScreen(next);
    setDialog(null);
    window.scrollTo(0, 0);
  }

  async function saveBalance(mode: "set" | "add" | "renew", cents: number) {
    if (saving.current) return;
    saving.current = true;
    try {
      setData(await updateBalance(mode, cents));
      setFeedback(mode === "renew" ? "Novo ciclo iniciado." : "Saldo atualizado.");
      setDialog(null);
    } catch {
      setFeedback("Não foi possível salvar o saldo. Tente novamente.");
    } finally {
      saving.current = false;
    }
  }

  async function saveActivity(activity: Activity) {
    if (saving.current) return;
    saving.current = true;
    try {
      setData(await insertActivity(activity));
      setActivityFilter((current) => current === "Todas" ? current : activity.kind);
      setDialog(null);
      setFeedback("Atividade adicionada.");
    } catch {
      setFeedback("Não foi possível salvar a atividade. Tente novamente.");
    } finally {
      saving.current = false;
    }
  }

  async function toggleActivity(id: string) {
    const activity = activities.find((item) => item.id === id);
    if (!activity || saving.current) return;
    saving.current = true;
    try {
      setData(await setActivityCompleted(id, !activity.completed));
    } catch {
      setFeedback("Não foi possível atualizar a atividade. Tente novamente.");
    } finally {
      saving.current = false;
    }
  }

  const todayLabel = new Intl.DateTimeFormat("pt-BR", {
    timeZone, weekday: "long", day: "numeric", month: "long",
  }).format(currentTime);

  return (
    <div className="shell" data-theme={theme}>
      <a className="skip-link" href="#content">Pular para o conteúdo</a>
      <DashboardHeader profile={profile} currentPage={screen} onPageChange={selectScreen}
        isDark={theme === "dark"} onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")} />
      <main className="content" id="content">
        {screen !== "Dashboard" && screen !== "Gastos" && screen !== "Categorias" && (
          <div className="page-heading">
            <div><h2 className="page-title">{screen}</h2><p>{todayLabel}</p></div>
            {screen !== "Configurações" && <button className="primary-button" type="button" onClick={() => setDialog("activity")}><Plus size={18} /> Nova atividade</button>}
          </div>
        )}
        {screen === "Dashboard" && (
          <ExpenseSummaryCard title="Saldo disponível" totalAmountCents={balance}
            subtitle={"Saldo inicial: " + moneyFormatter.format(balanceBase / 100)}
            isAmountNegative={balance < 0}
            actionSlot={
              <Button type="button" onClick={() => setDialog("balance")}
                className="mt-6 h-12 rounded-2xl bg-white/38 px-6 text-sm text-[#ff6500] shadow-[0_10px_24px_rgba(255,255,255,0.14)] backdrop-blur-sm hover:scale-[1.02] hover:bg-white/48 hover:text-[#e45f00] hover:shadow-[0_12px_28px_rgba(255,255,255,0.18)] sm:text-base">
                <span className="font-bold">Atualizar saldo</span>
              </Button>
            }
          />
        )}
        {screen === "Dashboard" && (
          <DashboardCharts activities={activities} today={today} agenda={
            <DashboardRecords rows={upcoming} today={today} onToggle={toggleActivity} onCreate={() => setDialog("activity")} />
          } />
        )}
        {screen === "Configurações" && (
          <section className="panel">
            <h2 className="font-semibold">Perfil</h2>
            <p className="mt-2">{profile.name}</p>
            <p className="break-all text-sm">{profile.email}</p>
            <button className="secondary-button mt-4" type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
            </button>
            <div className="mt-4 flex flex-wrap gap-3">
              <form action={logoutCurrent}><button className="secondary-button" type="submit">Sair deste aparelho</button></form>
              <form action={logoutAll}><button className="secondary-button" type="submit">Encerrar todas as sessões</button></form>
            </div>
          </section>
        )}
        {screen === "Tarefas" && <ActivityList key={activityFilter + activities.length} activities={activities} today={today} filter={activityFilter} onFilterChange={setActivityFilter} onToggle={toggleActivity} />}
        {(screen === "Gastos" || screen === "Categorias") && <FinanceScreen section={screen} data={data} onData={(nextData) => { dataRevision.current++; setData(nextData); }} /> }
      </main>
      <div className={feedback ? "toast" : "sr-only"} role="status">{feedback}</div>
      <Dialog open={dialog === "balance"} onClose={() => setDialog(null)} title="Atualizar saldo">{dialog === "balance" && <BalanceForm onSave={saveBalance}/>}</Dialog>
      <Dialog open={dialog === "activity"} onClose={() => setDialog(null)} title="Nova atividade">{dialog === "activity" && <ActivityForm today={today} defaultKind={screen === "Tarefas" && activityFilter === "Rotina" ? "Rotina" : "Tarefa"} onSave={saveActivity} />}</Dialog>
    </div>
  );
}
