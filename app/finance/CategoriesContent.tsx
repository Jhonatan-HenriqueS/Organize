"use client";

import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { CategoryActionsPopover } from "./CategoryActionsPopover";
import { CategoryModal } from "./CategoryModal";
import { formatCurrency } from "./currency";
import { saveCategory, deleteCategory } from "../finance-actions";
import { useFinance } from "./finance-screen";
import type { FinanceCategory as ExpenseCategory } from "../finance-types";

// Tempo usado pela animacao do modal.
// O componente so desmonta depois desse tempo para a saida aparecer.
const CATEGORY_MODAL_ANIMATION_MS = 180;

// Tela de categorias renderizada dentro do DashboardShell.
// Aqui o usuario cria, visualiza, edita e exclui categorias de gastos.
export function CategoriesContent() {
  const { data: { categories }, perform } = useFinance();
  const categoryId = useRef<string | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [isModalMounted, setIsModalMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<ExpenseCategory | null>(null);
  const [message, setMessage] = useState("");

  // Abre o modal limpo para criar uma categoria nova.
  function openCreateModal() {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
    }

    categoryId.current = null;
    setEditingCategory(null);
    setMessage("");
    setIsModalMounted(true);
    setIsModalOpen(true);
  }

  // Abre o modal preenchido para editar uma categoria existente.
  function openEditModal(category: ExpenseCategory) {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
    }

    setEditingCategory(category);
    setMessage("");
    setIsModalMounted(true);
    setIsModalOpen(true);
  }

  // Fecha o modal e limpa o estado temporario do formulario.
  // A limpeza acontece depois da animacao para evitar que o conteudo pisque durante a saida.
  function closeModal() {
    setIsModalOpen(false);

    closeTimerRef.current = window.setTimeout(() => {
      setIsModalMounted(false);
      setEditingCategory(null);
      setMessage("");
    }, CATEGORY_MODAL_ANIMATION_MS);
  }

  // Salva uma categoria nova ou atualiza a categoria em edicao.
  async function handleCategorySubmit(categoryName: string, limitCents: number | null, color: string) {
    const isEditingCategory = Boolean(editingCategory);
    const result = await perform(() => saveCategory({
      id: editingCategory?.id ?? (categoryId.current ??= crypto.randomUUID()), name: categoryName, limitCents, color,
    }));

    if (!result.success) {
      setMessage(result.message);
      return;
    }

    toast.success(
      isEditingCategory
        ? "Categoria editada com sucesso."
        : "Categoria criada com sucesso.",
    );
    closeModal();
  }

  // Exclui a categoria e mostra confirmação visual somente depois da remoção.
  async function handleDeleteCategory(categoryId: string) {
    const result = await perform(() => deleteCategory(categoryId));
    if (result.success) toast.success("Categoria excluída com sucesso.");
    else toast.error(result.message);
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {/* Card de introducao da pagina, com sombra para destacar o titulo e a acao principal. */}
      <div className="rounded-[30px] bg-white p-5 shadow-[0_18px_54px_rgba(255,136,0,0.12),0_22px_65px_rgba(45,35,24,0.08)] sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">
              Categorize seu gastos
            </h2>
            <p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-slate-500">
              Use as categorias para saber exatamente em qual setor seus gastos
              são.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#ff6500,#ffb51b)] px-5 text-sm font-bold text-white shadow-[0_14px_32px_rgba(255,112,0,0.24)] transition hover:brightness-105 focus:outline-none focus:shadow-[0_0_0_5px_rgba(255,154,42,0.18),0_14px_32px_rgba(255,112,0,0.24)]"
          >
            Criar categoria
            <Plus size={18} strokeWidth={2.2} />
          </button>
        </div>
      </div>

      <section className="rounded-[28px] bg-white p-4 shadow-[0_16px_50px_rgba(255,136,0,0.1),0_18px_55px_rgba(45,35,24,0.07)] sm:p-5">
        {categories.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <article
                key={category.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-orange-50/45 p-3 shadow-[0_10px_26px_rgba(255,136,0,0.1),0_10px_24px_rgba(15,23,42,0.05)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {/* A cor unica da categoria aparece como circulo ao lado do nome. */}
                  <span
                    className="h-7 w-7 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.55),0_4px_10px_rgba(15,23,42,0.12)]"
                    style={{ backgroundColor: category.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-950">
                      {category.name}
                    </p>
                    {category.limitCents !== null &&
                    category.limitCents !== undefined ? (
                      <p className="mt-1 truncate text-xs font-semibold text-slate-500">
                        Limite: {formatCurrency(category.limitCents)}
                      </p>
                    ) : null}
                  </div>
                </div>

                <CategoryActionsPopover
                  category={category}
                  onEdit={openEditModal}
                  onDelete={handleDeleteCategory}
                />
              </article>
            ))}
          </div>
        ) : (
          <div className="flex min-h-44 flex-col items-center justify-center rounded-3xl bg-orange-50/70 px-4 text-center">
            <p className="text-sm font-bold text-slate-950">
              Nenhuma categoria criada ainda.
            </p>
            <p className="mt-2 max-w-md text-sm font-medium leading-6 text-slate-500">
              Crie sua primeira categoria para organizar seus gastos.
            </p>
          </div>
        )}
      </section>

      {isModalMounted ? (
        <CategoryModal
          category={editingCategory}
          errorMessage={message}
          isOpen={isModalOpen}
          onClose={closeModal}
          onSubmit={handleCategorySubmit}
        />
      ) : null}
    </div>
  );
}
