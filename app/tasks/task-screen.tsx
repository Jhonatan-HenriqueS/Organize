"use client";

import { ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import type { Activity, ActivityCategory, Kind } from "../activities";
import type { DashboardData } from "../data";
import { deleteActivityCategory } from "../data-actions";
import { LumenTaskCard } from "../reference/lumen-task-card";
import { CategoryColor, TaskCategoryForm, TaskCategoryPicker, TaskDialog } from "./task-category";

type TaskSection = "Rotina" | "Ocasional" | "Categorias de tarefas";

export function TaskForm({
  today, defaultKind, categories, onCategorySaved, onSave, fixedKind,
}: {
  today: string;
  defaultKind: Kind;
  categories: ActivityCategory[];
  onCategorySaved: (data: DashboardData) => void;
  onSave: (activity: Activity) => void | Promise<void>;
  fixedKind?: Kind;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
        kind: fixedKind ?? form.get("kind") as Kind,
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
      <form onSubmit={submit} className="form">
        <label>Título<input name="title" required maxLength={100} placeholder="Ex. Revisar as tarefas da semana" /></label>
        <label>Descrição<textarea name="description" rows={3} maxLength={500} /></label>
        <div className="form-row">
          <label>Data<input type="date" name="date" defaultValue={today} required /></label>
          <label>Horário<input type="time" name="time" required /></label>
        </div>
        <div className={fixedKind ? "grid gap-3" : "form-row"}>
          {!fixedKind && <label>Tipo<select name="kind" defaultValue={defaultKind}><option value="Rotina">Rotina</option><option value="Tarefa">Ocasional</option></select></label>}
          <label>Categoria
            <button type="button" className="secondary-button min-w-0 !justify-start gap-2" onClick={() => setPicker(true)}>
              {selected && <CategoryColor color={selected.color} />}
              <span className="min-w-0 flex-1 truncate text-left">{selected?.name ?? "Selecionar categoria"}</span>
              <ChevronDown size={15} className="shrink-0" />
            </button>
          </label>
        </div>
        <label>Duração estimada em minutos<input type="number" name="estimatedMinutes" min={1} max={1440} step={1} /></label>
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <button className="primary-button" type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar atividade"}</button>
      </form>
      {picker && <TaskCategoryPicker categories={categories} selectedId={selectedId}
        onSelect={(id) => { setSelectedId(id); setError(""); }} onSaved={onCategorySaved} onClose={() => setPicker(false)} />}
    </>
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
    <section className="lumen-activities" aria-labelledby="activities-title">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="activities-title" ref={heading} className="scroll-mt-28 page-title">{section === "Rotina" ? "Rotinas" : "Tarefas ocasionais"}</h2>
        <button type="button" className="primary-button" onClick={onCreate}><Plus size={18} /> Nova atividade</button>
      </div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold">Atividades cadastradas</h3>
        <button type="button" className="lumen-filters inline-flex min-h-11 max-w-full items-center gap-3 rounded-xl px-3 text-xs font-semibold" onClick={() => setPicker(true)}>
          {selected && <CategoryColor color={selected.color} />}
          <span className="truncate">Categoria: {selected?.name ?? "Todas"}</span>
          <ChevronDown size={16} className="shrink-0" />
        </button>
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
          <button type="button" className="lumen-filter min-h-10 rounded-lg px-2.5 text-xs" disabled={currentPage === 0} onClick={() => changePage(currentPage - 1)}>Anterior</button>
          <span className="text-xs text-(--lumen-muted)" aria-live="polite">{currentPage + 1} de {pageCount}</span>
          <button type="button" className="lumen-filter min-h-10 rounded-lg px-2.5 text-xs" disabled={currentPage + 1 === pageCount} onClick={() => changePage(currentPage + 1)}>Seguinte</button>
        </nav>
      )}
      {picker && <TaskCategoryPicker categories={data.activityCategories} selectedId={selected?.id ?? null} all
        onSelect={(id) => { setSelectedId(id); setPage(0); }} onSaved={onData} onClose={() => setPicker(false)} />}
    </section>
  );
}

function TaskCategories({ categories, onData }: { categories: ActivityCategory[]; onData: (data: DashboardData) => void }) {
  const [categoryModal, setCategoryModal] = useState<"create" | ActivityCategory>();
  const [confirmDelete, setConfirmDelete] = useState<ActivityCategory>();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function remove() {
    if (!confirmDelete || saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const data = await deleteActivityCategory(confirmDelete.id);
      onData(data);
      setConfirmDelete(undefined);
      setMessage("Categoria excluída com sucesso.");
    } catch {
      setError("Não foi possível excluir a categoria. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="lumen-activities" aria-label="Categorias de tarefas">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="page-title">Categorias de tarefas</h2>
        <button type="button" className="primary-button" onClick={() => { setCategoryModal("create"); setMessage(""); }}>
          <Plus size={18} /> Criar categoria
        </button>
      </div>
      <div className="lumen-task-card min-w-0 rounded-[34px] p-6 sm:p-8">
        <h3 className="mb-6 text-2xl font-semibold tracking-[-0.04em]">Categorias cadastradas</h3>
        {categories.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {categories.map((category) => (
              <article key={category.id} className="lumen-detail rounded-[28px] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3"><CategoryColor color={category.color} /><h4 className="min-w-0 break-all text-lg font-semibold">{category.name}</h4></div>
                  <div className="flex items-center gap-2">
                    <button type="button" className="secondary-button" onClick={() => { setCategoryModal(category); setMessage(""); }} aria-label={"Editar categoria " + category.name}><Pencil size={16} /></button>
                    <button type="button" className="secondary-button !text-red-500" onClick={() => { setError(""); setConfirmDelete(category); }} aria-label={"Excluir categoria " + category.name}><Trash2 size={16} /></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : <p className="lumen-detail rounded-[28px] p-6 text-center text-sm text-(--lumen-muted)">Nenhuma categoria cadastrada.</p>}
        {message && <p role="status" className="mt-4 text-sm text-(--lumen-accent)">{message}</p>}
      </div>
      {categoryModal && <TaskDialog title={categoryModal === "create" ? "Nova categoria" : "Editar categoria"} onClose={() => setCategoryModal(undefined)}>
        <TaskCategoryForm category={categoryModal === "create" ? undefined : categoryModal} categories={categories}
          onCancel={() => setCategoryModal(undefined)} onSaved={(data) => {
            onData(data);
            setMessage(categoryModal === "create" ? "Categoria criada com sucesso." : "Categoria atualizada com sucesso.");
            setCategoryModal(undefined);
          }} />
      </TaskDialog>}
      {confirmDelete && <TaskDialog title="Excluir categoria" onClose={() => !saving && setConfirmDelete(undefined)}>
        <p className="mb-5 text-sm">Deseja excluir a categoria “{confirmDelete.name}”?</p>
        {error && <p role="alert" className="mb-3 text-sm text-red-500">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="secondary-button flex-1" disabled={saving} onClick={() => setConfirmDelete(undefined)}>Cancelar</button>
          <button type="button" className="secondary-button flex-1 !text-red-500" disabled={saving} onClick={remove}>Excluir</button>
        </div>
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
  return section === "Categorias de tarefas"
    ? <TaskCategories categories={data.activityCategories} onData={onData} />
    : <TaskList key={section} section={section} data={data} today={today} onData={onData} onCreate={onCreate} onToggle={onToggle} />;
}
