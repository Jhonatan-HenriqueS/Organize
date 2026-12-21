"use client";

import { Menu, Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LiquidGlass } from "simple-liquid-glass";
import { DashboardMenu } from "./finance-menu";
import { Button } from "./button";
export type DashboardPageKey = "Dashboard" | "Rotina" | "Ocasional" | "Categorias de tarefas" | "Produtividade" | "Gastos comuns" | "Gastos fixos" | "Categorias" | "Relatórios" | "Histórico" | "Configurações";

export type Profile = { name: string; email: string };

// Pega apenas o primeiro nome do usuario.
// Exemplo: "Jhonatan Silva" vira "Jhonatan".
function getFirstName(name?: string) {
  return name?.trim().split(/\s+/)[0] || "Usuário";
}

// Tempo da animacao de entrada e saida do menu.
// O valor e curto para parecer rapido, mas ainda suave.
const MENU_ANIMATION_MS = 180;

interface DashboardHeaderProps {
  currentPage: DashboardPageKey;
  onPageChange: (page: DashboardPageKey) => void;
  profile: Profile;
  isDark: boolean;
  onToggleTheme: () => void;
}

// Header principal da pagina logada.
// Ele replica o card da imagem: botao de menu, nome da pagina, saudacao e botao de tema.
// O header fica fixo para continuar visivel mesmo quando a pagina tiver scroll.
export function DashboardHeader({
  currentPage,
  onPageChange,
  profile,
  isDark,
  onToggleTheme,
}: DashboardHeaderProps) {
  const closeTimerRef = useRef<number | null>(null);
  const [isMenuMounted, setIsMenuMounted] = useState(false);
  const [isMenuVisible, setIsMenuVisible] = useState(false);
  const firstName = getFirstName(profile.name);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
  }, []);

  // Abre o menu ja no estado visivel.
  // Assim evitamos um flash visual em que ele monta fechado e logo depois abre.
  function openMenu() {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
    }

    setIsMenuMounted(true);
    setIsMenuVisible(true);
  }

  // Fecha o menu com animacao.
  // Ele fica montado por alguns milissegundos para conseguir deslizar para fora.
  function closeMenu() {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    setIsMenuVisible(false);

    closeTimerRef.current = window.setTimeout(() => {
      setIsMenuMounted(false);
    }, MENU_ANIMATION_MS);
  }

  // Troca o componente renderizado abaixo do header sem trocar de rota.
  // Depois fecha o menu com animacao para manter o fluxo visual limpo.
  function handlePageChange(page: DashboardPageKey) {
    onPageChange(page);
    closeMenu();
  }

  return (
    <>
      <header className="organize-glass-header fixed left-4 right-4 top-4 z-50 rounded-[28px] px-4 py-4 sm:left-8 sm:right-8 sm:top-6 sm:px-5 lg:left-[380px]">
        <div aria-hidden="true" className="organize-glass-layer pointer-events-none absolute inset-0 rounded-[inherit]">
          <LiquidGlass
            mode="custom" radius={28} scale={65} displace={1} blur={12}
            dispersion={0} saturation={125} border={0.06} frost={0.02}
            glassColor={isDark ? "rgba(10, 13, 22, 0.28)" : "rgba(255, 255, 255, 0.25)"}
            borderColor="rgba(255, 255, 255, 0.25)"
            backdropSelector="#content" backdropVersion={isDark ? "dark" : "light"}
            maxScale={1.5} reveal="immediate" style={{ width: "100%", height: "100%" }}
          />
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            {/* Botao que abre o menu lateral em vidro. */}
            <Button
              type="button"
              aria-label="Abrir menu"
              onClick={openMenu}
              variant="ghost"
              size="appIcon"
              className="organize-glass-control rounded-2xl lg:hidden"
            >
              <Menu size={20} strokeWidth={2.2} />
            </Button>

            <div className="min-w-0">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.38em]">
                {currentPage}
              </p>
              <h1 className="mt-1 truncate text-xl font-semibold sm:text-lg">
                Olá, {firstName}
              </h1>
            </div>
          </div>

          <Button
            type="button"
            aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
            onClick={onToggleTheme}
            variant="ghost"
            size="appIcon"
            className="organize-glass-control rounded-2xl"
          >
            {isDark ? (
              <Moon size={18} fill="currentColor" strokeWidth={2.2} />
            ) : (
              <Sun size={20} strokeWidth={2.2} />
            )}
          </Button>
        </div>
      </header>

      {isMenuMounted ? (
        <DashboardMenu
          isOpen={isMenuVisible}
          currentPage={currentPage}
          onPageChange={handlePageChange}
          userName={profile.name}
          userEmail={profile.email}
          onClose={closeMenu}
        />
      ) : null}

      <DashboardMenu
        isOpen
        mode="persistent"
        currentPage={currentPage}
        onPageChange={onPageChange}
        userName={profile.name}
        userEmail={profile.email}
        onClose={() => undefined}
      />
    </>
  );
}
