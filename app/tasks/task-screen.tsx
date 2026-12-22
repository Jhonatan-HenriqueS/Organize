"use client";

import { ChevronDown, Plus, SlidersHorizontal } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { type Activity, type ActivityCategory, type Kind } from "../activities";
import type { DashboardData } from "../data";
import { deleteActivityCategory, editRoutine } from "../data-actions";
import { Button } from "../reference/button";
import { CategoryActionsPopover } from "../finance/CategoryActionsPopover";
import { ProductivityContent } from "./productivity";
import { ActivityTimer } from "./activity-timer";
import { LumenTaskCard } from "../reference/lumen-task-card";
import { CategoryColor, TaskCategoryForm, TaskCategoryPicker, TaskDialog } from "./task-category";

const routineDayLabels = ["B", "S", "T", "Q", "Q", "S", "S"];
const routineDayNames = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

type TaskSection = "Rotina" | "Ocasional" | "Categorias de tarefas" | "Produtividade";

export function TaskForm({
  today, defaultKind, categories, onCategorySaved, onSave, fixedKind, initialActivity,
}: {
  today: string;
  defaultKind: Kind;
  categories: ActivityCategory[];
  onCategorySaved: (data: DashboardData) => void;
  onSave: (activity: Activity) => void | Promise<void>;
  fixedKind?: Kind;
  initialActivity?: Activity;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(initialActivity?.categoryId ?? null);
  const [kind, setKind] = useState<Kind>(fixedKind ?? defaultKind);
  const [routineDays, setRoutineDays] = useState<number[]>(initialActivity?.routineDays ?? [new Date(today+"T12:00:00Z").getUTCDay()]);
  const [picker, setPicker] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const activityId = useRef("");
  const selected = categories.find((category) => category.id === selectedId);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!selected) {
      setError("Selecione uma categoria.");
      return;
    }
    if (kind === "Rotina" && routineDays.length === 0) { setError("Selecione os dias da rotina."); return; }
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title")).trim();
    if (!title) return;
    const minutes = Number(form.get("estimatedMinutes"));
    if (!activityId.current) activityId.current = crypto.randomUUID();
    setError("");
    setSaving(true);
    try {
      await onSave({
        id: activityId.current,
        title,
        description: String(form.get("description")).trim() || undefined,
        estimatedMinutes: minutes > 0 ? minutes : undefined,
        date: String(form.get("date")),
        time: String(form.get("time")),
        categoryId: selected.id,
        category: selected.name,
        categoryColor: selected.color,
        kind, routineDays: kind === "Rotina" ? routineDays : undefined,
        completed: false,
      });
    } catch {
      setError("Não foi possível salvar a atividade. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} className="form task-form">
        <label>Título<input name="title" defaultValue={initialActivity?.title} required maxLength={100} placeholder="Ex. Revisar as tarefas da semana" /></label>
        <label>Descrição<textarea name="description" defaultValue={initialActivity?.description} rows={3} maxLength={500} /></label>
        <div className="form-row task-date-time">
          <label>Data<input type="date" name="date" defaultValue={initialActivity?.date ?? today} readOnly={Boolean(initialActivity)} required /></label>
          <label>Horário<input type="time" name="time" defaultValue={initialActivity?.time} required /></label>
        </div>
        <label>Duração estimada em minutos<input type="number" name="estimatedMinutes" defaultValue={initialActivity?.estimatedMinutes} min={1} max={1440} step={1} /></label>
        <div className={fixedKind ? "grid gap-3" : "form-row"}>
          {!fixedKind && <label>Tipo<select name="kind" value={kind} onChange={(event) => setKind(event.target.value as Kind)}><option value="Rotina">Rotina</option><option value="Tarefa">Ocasional</option></select></label>}
          <label>Categoria
            <Button type="button" variant="translucentAction" className="h-13 min-w-0 !justify-start gap-2 px-5" onClick={() => setPicker(true)}>
              {selected && <CategoryColor color={selected.color} />}
              <span className="min-w-0 flex-1 truncate text-left">{selected?.name ?? "Selecionar categoria"}</span>
              <ChevronDown size={15} className="shrink-0" />
            </Button>
          </label>
        </div>
        {kind === "Rotina" && <fieldset className="min-w-0 space-y-3">
          <legend className="text-sm font-bold">Dias da semana</legend>
          <div className="task-weekdays">
            {routineDayLabels.map((day,index) => <Button key={index} aria-label={routineDayNames[index]} type="button" variant={routineDays.includes(index) ? "sun" : "translucentAction"} aria-pressed={routineDays.includes(index)}
              className="h-11 min-w-0 px-0 text-xs" onClick={() => setRoutineDays((previous) => previous.includes(index) ? previous.filter((item)=>item!==index) : [...previous,index])}>{day}</Button>)}
            <Button variant={routineDays.length === 7 ? "sun" : "translucentAction"} type="button" className="h-11 min-w-0 px-0 text-xs" aria-label="ALL — Todos os dias" aria-pressed={routineDays.length === 7} onClick={() => setRoutineDays([0,1,2,3,4,5,6])}>ALL</Button>
          </div>
        </fieldset>}
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <Button variant="sun" size="form" type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar atividade"}</Button>
      </form>
      {picker && <TaskCategoryPicker categories={categories} selectedId={selectedId}
        onSelect={(id) => { setSelectedId(id); setError(""); }} onSaved={onCategorySaved} onClose={() => setPicker(false)} />}
    </>
  );
}

function TaskCreationCard({ title, actionLabel, onCreate }: {
  title: string;
  actionLabel: string;
  onCreate: () => void;
}) {
  return (
    <div className="rounded-[30px] bg-white p-5 shadow-[0_18px_54px_rgba(255,136,0,0.12),0_22px_65px_rgba(45,35,24,0.08)] sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="mt-2 text-2xl font-bold text-slate-950">{title}</h2>
        <Button type="button" variant="sun" size="cta" onClick={onCreate}>
          {actionLabel} <Plus size={18} strokeWidth={2.2} />
        </Button>
      </div>
    </div>
  );
}

const activitiesPerPage = 8;

function TaskList({ section, data, today, onData, onCreate, onToggle }: {
  section: "Rotina" | "Ocasional";
  data: DashboardData;
  today: string;
  onData: (data: DashboardData) => void;
  onCreate: () => void;
  onToggle: (id: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);
  const [page, setPage] = useState(0);
  const [editingRoutine, setEditingRoutine] = useState<Activity>();
  const heading = useRef<HTMLHeadingElement>(null);
  const selected = data.activityCategories.find((category) => category.id === selectedId);
  const tasks = data.activities.filter((activity) =>
    activity.kind === (section === "Rotina" ? "Rotina" : "Tarefa") && (!selected || activity.categoryId === selected.id))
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
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const pageTasks = tasks.slice(currentPage * activitiesPerPage, (currentPage + 1) * activitiesPerPage);

  function changePage(next: number) {
    setPage(next);
    heading.current?.scrollIntoView({ block: "start" });
  }

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-6" aria-labelledby="activities-title">
      <TaskCreationCard title={section} actionLabel="Nova atividade" onCreate={onCreate} />
      <section className="rounded-[28px] bg-white p-4 shadow-[0_16px_50px_rgba(255,136,0,0.1),0_18px_55px_rgba(45,35,24,0.07)] sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="activities-title" ref={heading} className="scroll-mt-28 text-sm font-bold text-slate-950">Atividades cadastradas</h2>
          <Button type="button" variant="translucentAction" className="h-12 w-full justify-between gap-3 px-4 text-sm font-bold sm:w-auto sm:min-w-40" onClick={() => setPicker(true)}>
            <span className="flex min-w-0 items-center gap-2">
              <SlidersHorizontal size={16} strokeWidth={2.1} />
              {selected && <CategoryColor color={selected.color} />}
              <span className="truncate">{selected?.name ?? "Filtrar"}</span>
            </span>
            <ChevronDown size={16} className="shrink-0" />
          </Button>
        </div>
        {tasks.length === 0 ? (
          <div className="flex min-h-44 flex-col items-center justify-center rounded-3xl bg-orange-50/70 px-4 text-center">
            <p className="text-sm font-bold text-slate-950">Nenhuma atividade com este filtro.</p>
          </div>
        ) : (
          <div className="lumen-activities grid gap-7 xl:grid-cols-2">
            {pageTasks.map((activity) => <LumenTaskCard key={activity.id} activity={activity} today={today} onToggle={onToggle} durationControls={<ActivityTimer activity={activity} onData={onData} onEditRoutine={activity.kind === "Rotina" ? () => setEditingRoutine(activity) : undefined} />} />)}
          </div>
        )}
        {pageCount > 1 && (
          <nav className="mt-5 flex flex-wrap items-center justify-end gap-2" aria-label="Páginas das atividades">
            <Button type="button" variant="translucentAction" className="min-h-10 px-3 text-xs" disabled={currentPage === 0} onClick={() => changePage(currentPage - 1)}>Anterior</Button>
            <span className="text-xs text-slate-500" aria-live="polite">{currentPage + 1} de {pageCount}</span>
            <Button type="button" variant="translucentAction" className="min-h-10 px-3 text-xs" disabled={currentPage + 1 === pageCount} onClick={() => changePage(currentPage + 1)}>Seguinte</Button>
          </nav>
        )}
      </section>
      {editingRoutine && <TaskDialog title="Editar rotina" onClose={() => setEditingRoutine(undefined)}>
        <p className="mb-4 text-sm text-(--muted)">As alterações valem para as próximas ocorrências. O histórico permanece registrado.</p>
        <TaskForm today={today} defaultKind="Rotina" fixedKind="Rotina" initialActivity={editingRoutine.routineTemplate ? { ...editingRoutine, ...editingRoutine.routineTemplate } : editingRoutine}
          categories={data.activityCategories} onCategorySaved={onData} onSave={async (activity) => {
            onData(await editRoutine(editingRoutine.routineId ?? editingRoutine.id,activity)); setEditingRoutine(undefined);
          }} />
      </TaskDialog>}
      {picker && <TaskCategoryPicker categories={data.activityCategories} selectedId={selected?.id ?? null} all
        onSelect={(id) => { setSelectedId(id); setPage(0); }} onSaved={onData} onClose={() => setPicker(false)} />}
    </section>
  );
}

function TaskCategories({ categories, onData }: { categories: ActivityCategory[]; onData: (data: DashboardData) => void }) {
  const [categoryModal, setCategoryModal] = useState<"create" | ActivityCategory>();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function remove(id: string) {
    if (saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const data = await deleteActivityCategory(id);
      onData(data);
      setMessage("Categoria excluída com sucesso.");
    } catch {
      setError("Não foi possível excluir a categoria. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-6" aria-label="Categorias de tarefas">
      <TaskCreationCard title="Categorias de tarefas" actionLabel="Criar categoria"
        onCreate={() => { setCategoryModal("create"); setMessage(""); setError(""); }} />
      <section className="rounded-[28px] bg-white p-4 shadow-[0_16px_50px_rgba(255,136,0,0.1),0_18px_55px_rgba(45,35,24,0.07)] sm:p-5">
        {categories.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <article key={category.id} className="flex items-center justify-between gap-3 rounded-2xl bg-orange-50/45 p-3 shadow-[0_10px_26px_rgba(255,136,0,0.1),0_10px_24px_rgba(15,23,42,0.05)]">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="h-7 w-7 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.55),0_4px_10px_rgba(15,23,42,0.12)]" style={{ backgroundColor: category.color }} aria-hidden="true" />
                  <h3 className="truncate text-sm font-semibold text-slate-950">{category.name}</h3>
                </div>
                <CategoryActionsPopover category={category} onEdit={() => { setCategoryModal(category); setMessage(""); setError(""); }} onDelete={remove} />
              </article>
            ))}
          </div>
        ) : (
          <div className="flex min-h-44 flex-col items-center justify-center rounded-3xl bg-orange-50/70 px-4 text-center">
            <p className="text-sm font-bold text-slate-950">Nenhuma categoria cadastrada.</p>
          </div>
        )}
        {message && <p role="status" className="mt-4 text-sm text-green-600">{message}</p>}
        {error && <p role="alert" className="mt-4 text-sm text-red-500">{error}</p>}
      </section>
      {categoryModal && <TaskDialog title={categoryModal === "create" ? "Nova categoria" : "Editar categoria"} onClose={() => setCategoryModal(undefined)}>
        <TaskCategoryForm category={categoryModal === "create" ? undefined : categoryModal} categories={categories}
          onCancel={() => setCategoryModal(undefined)} onSaved={(data) => {
            onData(data);
            setMessage(categoryModal === "create" ? "Categoria criada com sucesso." : "Categoria atualizada com sucesso.");
            setCategoryModal(undefined);
          }} />
      </TaskDialog>}
    </section>
  );
}

export function TaskScreen({ section, data, today, onData, onCreate, onToggle }: {
  section: TaskSection;
  data: DashboardData;
  today: string;
  onData: (data: DashboardData) => void;
  onCreate: () => void;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="finance-module">
      {section === "Produtividade" ? <ProductivityContent data={data} today={today} /> : section === "Categorias de tarefas"
        ? <TaskCategories categories={data.activityCategories} onData={onData} />
        : <TaskList key={section} section={section} data={data} today={today} onData={onData} onCreate={onCreate} onToggle={onToggle} />}
    </div>
  );
}
