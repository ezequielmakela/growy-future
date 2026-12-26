"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";

import {
  ChevronDown,
  History,
  House,
  LogOut,
  Settings,
  Store,
  Wallet,
  X,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Avatar } from "./ui";
import type { Tab } from "./types";

/* -------------------------------------------------------
   NAVEGAÇÃO
------------------------------------------------------- */

export const NAV = [
  { id: "overview", label: "Dashboard", icon: House },
  { id: "clients", label: "Clientes", icon: Store },
  { id: "payments", label: "Pagamentos", icon: Wallet },
  { id: "activity", label: "Actividade", icon: History },
] as const;

type GroupId = "overview" | "clients" | "payments" | "activity";

interface Props {
  tab: Tab;
  onTab: (tab: Tab) => void;
  onPay: () => void;
  onLogout: () => void;
  name: string;
  photo: string;
  clients: number;
}

const reveal = [
  "whitespace-nowrap",
  "md:opacity-0",
  "md:transition-opacity",
  "md:duration-200",
  "md:group-hover/side:opacity-100",
].join(" ");

const ITEM = [
  "flex h-10 w-full items-center gap-3",
  "rounded-xl border px-[11px]",
  "text-[12px] font-medium",
  "transition-colors duration-200",
  "focus-visible:outline-none",
  "focus-visible:ring-2 focus-visible:ring-(--muted)",
].join(" ");

const SUB_ITEM = [
  "relative flex min-h-9 w-full items-center",
  "rounded-lg px-3 pl-[25px]",
  "text-left text-[11px]",
  "text-(--muted)",
  "transition-colors duration-200",
  "hover:bg-(--soft) hover:text-(--ink)",
].join(" ");

/* -------------------------------------------------------
   ITEM DE NAVEGAÇÃO
------------------------------------------------------- */

function MenuGroup({
  label,
  icon: Icon,
  active,
  expanded,
  count,
  onClick,
  children,
}: {
  label: string;
  icon: LucideIcon;
  active: boolean;
  expanded: boolean;
  count?: number;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={onClick}
        aria-expanded={expanded}
        aria-current={active ? "page" : undefined}
        title={label}
        className={cn(
          ITEM,
          active
            ? "border-(--line) bg-(--nav-on) text-(--nav-on-ink) shadow-(--shadow)"
            : "border-transparent text-(--muted) hover:bg-(--soft) hover:text-(--ink)",
        )}
      >
        <Icon
          size={18}
          strokeWidth={1.65}
          className="shrink-0"
        />

        <span className={cn("min-w-0 flex-1 truncate", reveal)}>
          {label}
        </span>

        {count !== undefined && (
          <span
            className={cn(
              "text-[10px] tabular-nums text-(--muted)",
              reveal,
            )}
          >
            {count}
          </span>
        )}

        <ChevronDown
          size={14}
          strokeWidth={1.7}
          className={cn(
            "shrink-0 text-(--muted)",
            "transition-transform duration-200",
            reveal,
            expanded && "rotate-180",
          )}
        />
      </button>

      <div
        aria-hidden={!expanded}
        className={cn(
          "grid overflow-hidden",
          "transition-[grid-template-rows,opacity]",
          "duration-200 ease-out",
          expanded
            ? "grid-rows-[1fr] opacity-100"
            : "pointer-events-none grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="ml-[20px] mt-1 space-y-0.5 border-l border-(--line) py-1 pl-1">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   SUBITEM
------------------------------------------------------- */

function SubItem({
  label,
  active,
  onClick,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        SUB_ITEM,
        reveal,
        active && "bg-(--soft) font-semibold text-(--ink)",
      )}
    >
      <span
        className={cn(
          "absolute left-[12px] h-1 w-1 rounded-full",
          active ? "bg-(--ink)" : "bg-(--muted)/50",
        )}
      />
      {label}
    </button>
  );
}

/* -------------------------------------------------------
   ITEM DO RODAPÉ
------------------------------------------------------- */

function FooterItem({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-current={active ? "page" : undefined}
      className={cn(
        ITEM,
        active
          ? "border-(--line) bg-(--nav-on) text-(--nav-on-ink)"
          : "border-transparent text-(--muted) hover:bg-(--soft) hover:text-(--ink)",
      )}
    >
      <Icon
        size={18}
        strokeWidth={1.6}
        className="shrink-0"
      />

      <span className={reveal}>{label}</span>
    </button>
  );
}

/* -------------------------------------------------------
   CONTEÚDO
------------------------------------------------------- */

function Content({
  tab,
  onTab,
  onPay,
  onLogout,
  name,
  photo,
  clients,
  closeAfterNavigate = false,
  onClose,
}: Props & {
  closeAfterNavigate?: boolean;
  onClose?: () => void;
}) {
  const [expanded, setExpanded] = useState<GroupId | null>("overview");

  const navigate = (
    target: Tab,
    section?: string,
  ) => {
    onTab(target);

    if (closeAfterNavigate) {
      onClose?.();
    }

    if (section) {
      window.setTimeout(() => {
        document.getElementById(section)?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 120);
    }
  };

  const toggleGroup = (id: GroupId) => {
    setExpanded((current) => current === id ? null : id);

    /*
      O grupo navega para a sua página,
      mas não fecha a sidebar.
    */
    onTab(id);
  };

  const registerPayment = () => {
    onPay();

    if (closeAfterNavigate) {
      onClose?.();
    }
  };

  return (
    <>
      {/* LOGÓTIPO ORIGINAL — SEM TEXTO, CÍRCULO OU FUNDO */}

      <div className="flex h-[54px] shrink-0 items-center px-[4px]">
        <Image
          src="/logo.jpg"
          alt="Growy"
          width={40}
          height={40}
          priority
          className="h-10 w-10 shrink-0 object-contain"
        />
      </div>

      <div className="mt-5" />

      {/* DASHBOARD */}

      <nav
        aria-label="Navegação principal"
        className="space-y-1"
      >
        <MenuGroup
          label="Dashboard"
          icon={House}
          active={tab === "overview"}
          expanded={expanded === "overview"}
          onClick={() => toggleGroup("overview")}
        >
          <SubItem
            label="Visão geral"
            active={tab === "overview"}
            onClick={() => navigate("overview")}
          />

          <SubItem
            label="Desempenho"
            onClick={() =>
              navigate("overview", "gc-overview-performance")
            }
          />

          <SubItem
            label="Indicadores"
            onClick={() =>
              navigate("overview", "gc-overview-stats")
            }
          />

          <SubItem
            label="Contratos"
            onClick={() =>
              navigate("overview", "gc-overview-contracts")
            }
          />

          <SubItem
            label="Actividade recente"
            onClick={() =>
              navigate("overview", "gc-overview-activity")
            }
          />
        </MenuGroup>

        {/* CLIENTES */}

        <MenuGroup
          label="Clientes"
          icon={Store}
          active={tab === "clients"}
          expanded={expanded === "clients"}
          count={clients}
          onClick={() => toggleGroup("clients")}
        >
          <SubItem
            label="Todos os clientes"
            active={tab === "clients"}
            onClick={() => navigate("clients")}
          />
        </MenuGroup>

        {/* PAGAMENTOS */}

        <MenuGroup
          label="Pagamentos"
          icon={Wallet}
          active={tab === "payments"}
          expanded={expanded === "payments"}
          onClick={() => toggleGroup("payments")}
        >
          <SubItem
            label="Histórico"
            active={tab === "payments"}
            onClick={() => navigate("payments")}
          />

          <SubItem
            label="Registar pagamento"
            onClick={registerPayment}
          />
        </MenuGroup>

        {/* ACTIVIDADE */}

        <MenuGroup
          label="Actividade"
          icon={History}
          active={tab === "activity"}
          expanded={expanded === "activity"}
          onClick={() => toggleGroup("activity")}
        >
          <SubItem
            label="Registos recentes"
            active={tab === "activity"}
            onClick={() => navigate("activity")}
          />
        </MenuGroup>
      </nav>

      {/* RODAPÉ */}

      <div className="mt-auto space-y-1 border-t border-(--line) pt-3">
        <div className="flex h-12 items-center gap-3 px-[5px]">
          <Avatar
            name={name}
            src={photo}
            size={34}
          />

          <div className={cn("min-w-0", reveal)}>
            <p className="block truncate text-[12px] font-semibold">
              {name || "Equipa Growy"}
            </p>

            <p className="mt-0.5 block text-[10px] text-(--muted)">
              Equipa Growy
            </p>
          </div>
        </div>

        <FooterItem
          icon={Settings}
          label="Definições"
          active={tab === "settings"}
          onClick={() => navigate("settings")}
        />

        <FooterItem
          icon={LogOut}
          label="Terminar sessão"
          onClick={onLogout}
        />
      </div>
    </>
  );
}

/* -------------------------------------------------------
   SIDEBAR
------------------------------------------------------- */

export function Sidebar({
  open,
  onClose,
  ...props
}: Props & {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <>
      {/* DESKTOP — EXPANSÃO APENAS POR HOVER */}

      <div className="sticky top-3 z-30 hidden h-[calc(100dvh-24px)] w-[68px] shrink-0 md:block">
        <aside
          className={cn(
            "group/side absolute inset-y-0 left-0 z-40",
            "flex w-[68px] flex-col overflow-hidden",
            "rounded-2xl border border-(--line)",
            "bg-(--shell) p-[11px]",
            "transition-[width,box-shadow]",
            "duration-300 ease-[cubic-bezier(.22,.8,.24,1)]",
            "hover:z-50 hover:w-[248px]",
            "hover:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.25)]",
          )}
        >
          <Content {...props} />
        </aside>
      </div>

      {/* MOBILE DRAWER */}

      {open && (
        <div className="fixed inset-0 z-[80] md:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={onClose}
            className="absolute inset-0 animate-in fade-in bg-black/45 backdrop-blur-[2px] duration-200"
          />

          <aside
            className={cn(
              "absolute inset-y-0 left-0",
              "flex w-[min(290px,86vw)] flex-col",
              "border-r border-(--line)",
              "bg-(--shell) p-3",
              "shadow-[20px_0_70px_-30px_rgba(0,0,0,0.4)]",
              "animate-in slide-in-from-left duration-200",
            )}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar menu"
              className={cn(
                "absolute right-3 top-4 z-10",
                "flex h-9 w-9 items-center justify-center",
                "rounded-xl border border-(--line)",
                "bg-(--card) text-(--muted)",
                "transition-colors hover:text-(--ink)",
              )}
            >
              <X size={17} strokeWidth={1.7} />
            </button>

            <div className="flex min-h-0 flex-1 flex-col">
              <Content
                {...props}
                closeAfterNavigate
                onClose={onClose}
              />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
