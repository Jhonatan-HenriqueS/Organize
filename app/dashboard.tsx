"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  dateKey, getUpcomingActivities,
  moneyFormatter, timeKey, timeZone,
} from "./activities";
import type { Activity } from "./activities";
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
import { TaskScreen, TaskForm } from "./tasks/task-screen";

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
      className={title === "Nova atividade" ? "dialog task-dialog" : "dialog"}
      onClose={(event) => { if (event.target === event.currentTarget) onClose(); }}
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

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

type Theme = "dark" | "light";
const themeStorageKey = "organize-theme";
let temporaryTheme: Theme | undefined;

function getTheme(): Theme {
  if (temporaryTheme) return temporaryTheme;
  try {
    return window.localStorage.getItem(themeStorageKey) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function getServerTheme(): Theme {
  return "dark";
}

function subscribeTheme(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("organize-theme-change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("organize-theme-change", onChange);
  };
}

function toggleTheme() {
  const nextTheme = getTheme() === "dark" ? "light" : "dark";
  try {
    window.localStorage.setItem(themeStorageKey, nextTheme);
    temporaryTheme = undefined;
  } catch {
    temporaryTheme = nextTheme;
  }
  window.dispatchEvent(new Event("organize-theme-change"));
}

export function Dashboard({ initialTime, profile, initialData }: { initialTime: string; profile: Profile; initialData: DashboardData }) {
  const [currentTime, setCurrentTime] = useState(() => new Date(initialTime));
  const [data, setData] = useState(initialData);
  const { activities, balance, balanceBase, activityCategories } = data;
  const saving = useRef(false);
  const dataRevision = useRef(0);
  const [screen, setScreen] = useState<Screen>("Dashboard");
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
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
    if (saving.current) throw new Error("Aguarde a operação em andamento.");
    saving.current = true;
    try {
      applyData(await insertActivity(activity));
      setDialog(null);
      setFeedback("Atividade adicionada.");
    } catch {
      throw new Error("Não foi possível salvar a atividade. Tente novamente.");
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

  const tasksScreen = screen === "Rotina" || screen === "Ocasional" || screen === "Categorias de tarefas";

  function applyData(nextData: DashboardData) {
    dataRevision.current++;
    setData(nextData);
  }

  return (
    <div className="shell" data-theme={theme}>
      <a className="skip-link" href="#content">Pular para o conteúdo</a>
      <DashboardHeader profile={profile} currentPage={screen} onPageChange={selectScreen}
        isDark={theme === "dark"} onToggleTheme={toggleTheme} />
      <main className="content" id="content">
        {screen === "Configurações" && (
          <div className="page-heading">
            <div><h2 className="page-title">{screen}</h2><p>{todayLabel}</p></div>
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
            <button className="secondary-button mt-4" type="button" onClick={toggleTheme}>
              {theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
            </button>
            <div className="mt-4 flex flex-wrap gap-3">
              <form action={logoutCurrent}><button className="secondary-button" type="submit">Sair deste aparelho</button></form>
              <form action={logoutAll}><button className="secondary-button" type="submit">Encerrar todas as sessões</button></form>
            </div>
          </section>
        )}
        {tasksScreen && <TaskScreen key={screen} section={screen} data={data} today={today} onData={applyData} onCreate={() => setDialog("activity")} onToggle={toggleActivity} />}
        {(screen === "Gastos comuns" || screen === "Gastos fixos" || screen === "Categorias" || screen === "Relatórios") && <FinanceScreen section={screen} data={data} onData={applyData} /> }
      </main>
      <div className={feedback ? "toast" : "sr-only"} role="status">{feedback}</div>
      <Dialog open={dialog === "balance"} onClose={() => setDialog(null)} title="Atualizar saldo">{dialog === "balance" && <BalanceForm onSave={saveBalance}/>}</Dialog>
      <Dialog open={dialog === "activity"} onClose={() => setDialog(null)} title="Nova atividade">{dialog === "activity" && <TaskForm today={today} defaultKind={screen === "Rotina" ? "Rotina" : "Tarefa"} fixedKind={screen === "Rotina" ? "Rotina" : screen === "Ocasional" ? "Tarefa" : undefined} categories={activityCategories} onCategorySaved={applyData} onSave={saveActivity} />}</Dialog>
    </div>
  );
}
