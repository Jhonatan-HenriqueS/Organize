"use client";

import { Check, Plus, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { HexColorInput, HexColorPicker } from "react-colorful";
import type { ActivityCategory } from "../activities";
import type { DashboardData } from "../data";
import { Button } from "../reference/button";
import { saveActivityCategory } from "../data-actions";

export function TaskDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (element && !element.open) element.showModal();
    return () => {
      if (element?.open) element.close();
    };
  }, []);

  return (
    <dialog ref={ref} className="dialog task-dialog" aria-label={title}
      onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onClose(); }}
      onClose={(event) => event.stopPropagation()}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="dialog-inner">
        <div className="dialog-heading">
          <h2>{title}</h2>
          <Button type="button" variant="glassIcon" size="appIcon" aria-label="Fechar" onClick={onClose}><X size={20} /></Button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function CategoryColor({ color }: { color: string }) {
  return <span className="size-5 shrink-0 rounded-full shadow-sm" style={{ backgroundColor: color }} aria-hidden="true" />;
}

export function TaskCategoryForm({
  category, categories, onSaved, onCancel,
}: {
  category?: ActivityCategory;
  categories: ActivityCategory[];
  onSaved: (data: DashboardData, id: string) => void;
  onCancel?: () => void;
}) {
  const colorId = useId();
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState(category?.color ?? "#BDA8FA");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const id = useRef(category?.id ?? "");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const normalizedName = name.trim();
    const normalizedColor = /^#[0-9a-f]{3}$/i.test(color)
      ? "#" + color.slice(1).split("").map((digit) => digit + digit).join("")
      : color;
    if (!normalizedName || !/^#[0-9a-f]{6}$/i.test(normalizedColor)) {
      setError("Informe um nome e uma cor válida.");
      return;
    }
    if (categories.some((item) => item.id !== id.current && item.name.toLocaleLowerCase("pt-BR") === normalizedName.toLocaleLowerCase("pt-BR"))) {
      setError("Já existe uma categoria com este nome.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      if (!id.current) id.current = crypto.randomUUID();
      const data = await saveActivityCategory({ id: id.current, name: normalizedName, color: normalizedColor });
      onSaved(data, id.current);
    } catch {
      setError("Não foi possível salvar a categoria. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form task-form" onSubmit={submit}>
      <label>Nome da categoria
        <input required maxLength={100} placeholder="Ex.: Casa, Estudos, Saúde" value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <fieldset className="min-w-0 space-y-3">
        <legend className="mb-2 text-sm font-semibold">Cor da categoria</legend>
        <div className="rounded-2xl bg-(--input) p-3">
          <HexColorPicker color={color} onChange={setColor} style={{ width: "100%", height: 150 }} />
          <div className="mt-3">
            <label htmlFor={colorId}>Código hexadecimal da cor</label>
            <div className="mt-1 flex items-center gap-3">
              <CategoryColor color={color} />
              <HexColorInput id={colorId} color={color} onChange={setColor} prefixed />
            </div>
          </div>
        </div>
      </fieldset>
      {error && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {onCancel && <Button type="button" variant="translucentAction" className="h-12 flex-1" onClick={onCancel}>Cancelar</Button>}
        <Button type="submit" variant="sun" className="h-12 flex-1" disabled={saving}>{saving ? "Salvando..." : category ? "Salvar categoria" : "Criar categoria"}</Button>
      </div>
    </form>
  );
}

export function TaskCategoryPicker({
  categories, selectedId, all = false, onSelect, onClose, onSaved,
}: {
  categories: ActivityCategory[];
  selectedId: string | null;
  all?: boolean;
  onSelect: (id: string | null) => void;
  onClose: () => void;
  onSaved: (data: DashboardData) => void;
}) {
  const [creating, setCreating] = useState(false);
  const sorted = [...categories].sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));
  function select(id: string | null) {
    onSelect(id);
    onClose();
  }
  function option(name: string, id: string | null, color?: string) {
    return (
      <Button key={id ?? "all"} type="button" variant="translucentAction"
        className="h-12 w-full !justify-start gap-3 px-4 text-left"
        aria-pressed={selectedId === id} onClick={() => select(id)}>
        {color && <CategoryColor color={color} />}
        <span className="min-w-0 flex-1 truncate">{name}</span>
        {selectedId === id && <Check size={16} className="shrink-0" aria-hidden="true" />}
      </Button>
    );
  }

  return (
    <TaskDialog title={creating ? "Nova categoria" : "Selecionar categoria"} onClose={onClose}>
      {creating ? (
        <TaskCategoryForm categories={categories} onCancel={() => setCreating(false)}
          onSaved={(data, id) => { onSaved(data); select(id); }} />
      ) : (
        <div className="grid gap-3">
          <div className="max-h-[45dvh] space-y-2 overflow-y-auto">
            {all && option("Todas", null)}
            {sorted.map((category) => option(category.name, category.id, category.color))}
            {sorted.length === 0 && <p className="p-3 text-sm text-(--muted)">Nenhuma categoria cadastrada.</p>}
          </div>
          <Button type="button" variant="sun" size="form" onClick={() => setCreating(true)}><Plus size={17} /> Criar categoria</Button>
        </div>
      )}
    </TaskDialog>
  );
}
