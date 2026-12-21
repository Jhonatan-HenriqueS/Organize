"use client";

import {
  ChevronDown,
  CalendarDays,
  CalendarCheck,
  ListTodo,
  Receipt,
  FileText,
  ChartColumn,
  History,
  Tags,
  LayoutDashboard,
  Settings,
  WalletCards,
  X,
} from "lucide-react";
import { useState, type ComponentType } from "react";
import { Button } from "./button";
import type { DashboardPageKey } from "./finance-header";

interface DashboardMenuProps {
  isOpen: boolean;
  currentPage: DashboardPageKey;
  userName: string;
  userEmail: string;
  onPageChange: (page: DashboardPageKey) => void;
  onClose: () => void;
  mode?: "overlay" | "persistent";
}

interface MenuItem {
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  label: DashboardPageKey;
}

// Itens exibidos no menu.
// Cada item tem icone e texto; o clique troca o componente renderizado, nao a rota.
const menuItems: MenuItem[] = [
  { icon: LayoutDashboard, label: "Dashboard" },
];

// Pega as duas primeiras letras do nome para montar o avatar textual.
// Exemplo: "Jhonatan Vordal" vira "JV".
function getUserInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "U";
  const second = parts[1]?.[0] ?? parts[0]?.[1] ?? "";

  return `${first}${second}`.toUpperCase();
}

// Menu lateral da area logada.
// Em telas menores funciona como overlay; em desktop fica persistente e sempre visivel.
export function DashboardMenu({
  isOpen,
  currentPage,
  userName,
  userEmail,
  onPageChange,
  onClose,
  mode = "overlay",
}: DashboardMenuProps) {
  const isPersistent = mode === "persistent";
  const tasksActive = currentPage === "Rotina" || currentPage === "Ocasional" || currentPage === "Categorias de tarefas" || currentPage === "Produtividade";
  const [tasksExpanded, setTasksExpanded] = useState<boolean | null>(null);
  const showTasks = tasksExpanded ?? tasksActive;
  const financeActive = currentPage === "Gastos comuns" || currentPage === "Gastos fixos" || currentPage === "Categorias" || currentPage === "Relatórios" || currentPage === "Histórico";
  const [financeExpanded, setFinanceExpanded] = useState<boolean | null>(null);
  const showFinance = financeExpanded ?? financeActive;

  // Renderiza a página de configurações dentro do dashboard.
  // O fluxo continua igual às outras páginas: sem trocar de rota.
  function openSettingsPage() {
    onPageChange("Configurações");
    onClose();
  }

  return (
    <div
      className={`fixed z-[70] h-dvh overscroll-none transition ${
        isPersistent
          ? "left-0 top-0 hidden w-[380px] overflow-visible pointer-events-auto lg:block"
          : `inset-0 w-dvw overflow-hidden lg:hidden ${
              isOpen ? "pointer-events-auto" : "pointer-events-none"
            }`
      }`}
    >
      {/* Camada que escurece e desfoca a pagina enquanto o menu esta aberto. */}
      {isPersistent ? null : (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={onClose}
          className={`absolute inset-0 bg-slate-950/42 backdrop-blur-md transition-opacity duration-200 ease-out ${
            isOpen ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      <aside
        role={isPersistent ? undefined : "dialog"}
        aria-label={isPersistent ? undefined : "Organize"}
        inert={!isPersistent && !isOpen}
        data-mode={mode}
        className={`dashboard-menu absolute overflow-hidden rounded-[30px] ${
          isPersistent
            ? "bottom-4 left-4 top-4 w-[340px] shadow-[22px_0_86px_-44px_rgba(45,35,24,0.28),0_24px_90px_-50px_rgba(255,132,0,0.24)]"
            : `bottom-3 left-3 top-3 w-[min(calc(100dvw-1.5rem),340px)] max-w-[calc(100dvw-1.5rem)] backdrop-blur-[34px] backdrop-saturate-150 ${
                isOpen
                  ? "animate-dashboard-menu-enter"
                  : "animate-dashboard-menu-exit"
              } shadow-[0_24px_80px_rgba(15,23,42,0.16)]`
        }`}
      >
        {/* Fundo do menu com vidro claro e manchas suaves na paleta laranja do projeto. */}
        <div className="menu-gradient pointer-events-none absolute inset-0" />

        <div className="relative z-10 flex h-full flex-col px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,#ff6500,#ffb51b)] text-sm font-bold uppercase tracking-[0.14em] text-white shadow-[0_12px_28px_rgba(255,112,0,0.22)]">
                OR
              </div>
              <p className="truncate text-base font-bold tracking-[0.08em] menu-text">
                Organize
              </p>
            </div>

            {/* Fecha o menu sem navegar para outra pagina. */}
            {isPersistent ? null : (
              <Button
                type="button"
                aria-label="Fechar menu"
                onClick={onClose}
                variant="ghost"
                className="h-10 w-10 rounded-2xl menu-text menu-close focus-visible:ring-0 focus-visible:shadow-[0_0_0_5px_rgba(255,154,42,0.15)]"
              >
                <X size={18} strokeWidth={2.1} />
              </Button>
            )}
          </div>

          <nav aria-label="Menu principal" className="mt-10 min-h-0 flex-1 space-y-2 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.label === currentPage;

              return (
                <Button
                  key={item.label}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  data-active={isActive}
                  onClick={() => onPageChange(item.label)}
                  variant="ghost"
                  className={`menu-button h-auto w-full justify-start gap-3 rounded-[24px] px-4 py-3 text-left focus-visible:ring-0 focus-visible:shadow-[0_0_0_5px_rgba(255,154,42,0.15)] ${isActive ? "shadow-[0_12px_28px_rgba(255,135,0,0.16)]" : ""}`}
                >
                  <span
                    className="menu-icon grid h-11 w-11 shrink-0 place-items-center rounded-2xl shadow-[0_8px_20px_rgba(15,23,42,0.08)]"
                  >
                    <Icon size={20} strokeWidth={2.1} />
                  </span>
                  <span className="text-sm font-semibold">{item.label}</span>
                </Button>
              );
            })}
            <Button type="button" variant="ghost" aria-expanded={showTasks} data-active={tasksActive}
              onClick={() => setTasksExpanded(!showTasks)}
              className="menu-button h-auto w-full justify-start gap-3 rounded-[24px] px-4 py-3 text-left">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl menu-icon shadow-[0_8px_20px_rgba(15,23,42,0.08)]">
                <ListTodo size={20} strokeWidth={2.1} />
              </span>
              <span className="flex-1 text-sm font-semibold">Tarefas</span>
              <ChevronDown size={16} className={`transition-transform ${showTasks ? "rotate-180" : ""}`} />
            </Button>
            {showTasks && <div className="ml-8 space-y-1 border-l border-current/10 pl-3">
              {([{ page: "Rotina", label: "Rotina", icon: CalendarDays }, { page: "Ocasional", label: "Ocasional", icon: CalendarCheck }, { page: "Categorias de tarefas", label: "Categorias", icon: Tags }, { page: "Produtividade", label: "Produtividade", icon: ChartColumn }] as const).map(({ page, label, icon: Icon }) =>
                <Button key={page} type="button" variant="ghost" aria-current={currentPage === page ? "page" : undefined} data-active={currentPage === page}
                  onClick={() => onPageChange(page)}
                  className="menu-button h-auto w-full justify-start gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold">
                  <Icon size={18} strokeWidth={2.1} />{label}
                </Button>
              )}
            </div>}
            <Button type="button" variant="ghost" aria-expanded={showFinance} data-active={financeActive}
              onClick={() => setFinanceExpanded(!showFinance)}
              className="menu-button h-auto w-full justify-start gap-3 rounded-[24px] px-4 py-3 text-left">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl menu-icon shadow-[0_8px_20px_rgba(15,23,42,0.08)]">
                <WalletCards size={20} strokeWidth={2.1} />
              </span>
              <span className="flex-1 text-sm font-semibold">Finanças</span>
              <ChevronDown size={16} className={`transition-transform ${showFinance ? "rotate-180" : ""}`} />
            </Button>
            {showFinance && <div className="ml-8 space-y-1 border-l border-current/10 pl-3">
              {([{ label: "Gastos comuns", icon: Receipt }, { label: "Gastos fixos", icon: CalendarDays }, { label: "Categorias", icon: Tags }, { label: "Relatórios", icon: FileText }, { label: "Histórico", icon: History }] as const).map(({ label, icon: Icon }) =>
                <Button key={label} type="button" variant="ghost" aria-current={currentPage === label ? "page" : undefined} data-active={currentPage === label}
                  onClick={() => onPageChange(label)}
                  className="menu-button h-auto w-full justify-start gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold">
                  <Icon size={18} strokeWidth={2.1} />{label}
                </Button>
              )}
            </div>}
          </nav>

          <div className="menu-profile rounded-[26px] p-3 shadow-[0_14px_38px_rgba(255,136,0,0.1),0_14px_38px_rgba(15,23,42,0.09)]">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,#ff6500,#ffb51b)] text-sm font-bold uppercase tracking-[0.12em] text-white">
                {getUserInitials(userName)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold menu-text">
                  {userName}
                </p>
                <p className="break-all text-xs font-medium menu-muted">
                  {userEmail}
                </p>
              </div>
            </div>

            {/* Botao de configuracoes. Ele troca apenas o conteudo renderizado no dashboard. */}
            <Button
              type="button"
              onClick={openSettingsPage}
              variant="translucentAction"
              data-active={currentPage === "Configurações"}
              className="menu-settings mt-4 h-11 w-full gap-2 text-sm font-semibold"
            >
              <Settings size={16} strokeWidth={2.1} />
              Configurações
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}
