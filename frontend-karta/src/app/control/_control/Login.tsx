"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, ArrowUpRight } from "lucide-react";

import { HeroBackground } from "@/components/HeroBackground";
import { API } from "@/lib/api";
import { setCsrf } from "@/lib/session";
import { cn } from "@/lib/utils";

import { Field, input, primary } from "./ui";

/* -------------------------------------------------------
   LOGIN
------------------------------------------------------- */

export function Login({
  notStaff,
  warning,
  onReady,
}: {
  notStaff: string;
  warning: string;
  onReady: (username: string) => void;
}) {
  const [form, setForm] = useState({
    username: "",
    password: "",
  });

  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const update = (
    key: keyof typeof form,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();

    setBusy(true);
    setError("");

    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(
          typeof data.detail === "string"
            ? data.detail
            : "Utilizador ou palavra-passe incorrectos.",
        );
        return;
      }

      setCsrf(data.csrf || "");

      if (!data.is_ops && !data.is_staff) {
        setError("Esta conta não tem acesso ao Growy Control.");
        return;
      }

      onReady(data.username || form.username);
    } catch {
      setError("Sem ligação ao servidor.");
    } finally {
      setBusy(false);
    }
  };

  const message = error || warning;

  return (
    <main
      data-gc="light"
      className={cn(
        "gc-root gc-login relative isolate",
        "flex min-h-dvh items-center justify-center",
        "overflow-hidden bg-[#0c111b] p-5 sm:p-8",
      )}
    >
      <HeroBackground />

      <div
        className={cn(
          "relative z-10 w-full max-w-[440px]",
          "rounded-[28px] border border-black/[0.04]",
          "bg-[#fafaf8] p-6 text-[#191b1f]",
          "shadow-[0_40px_120px_-35px_rgba(0,0,0,0.58)]",
          "sm:p-10",
        )}
      >
        {/* IDENTIDADE */}

        <div className="flex items-center justify-between">
          <Image
            src="/logo.jpg"
            alt="Growy"
            width={46}
            height={46}
            priority
            className="h-[46px] w-[46px] rounded-[12px] object-cover"
          />

         
        </div>

        {/* INTRODUÇÃO */}

        <div className="mt-12">


          <h1 className="mt-3 text-[32px] font-semibold leading-tight tracking-[-0.045em] text-[#191b1f] sm:text-[36px]">
            Entrar na conta.
          </h1>

          <p className="mt-3 max-w-[320px] text-[13px] leading-6 text-[#777c85]">
            Acede à área interna para gerir clientes,
            pagamentos e contratos.
          </p>
        </div>

        {/* CONTA SEM PERMISSÃO */}

        {notStaff && (
          <div
            role="alert"
            className="mt-7 rounded-xl border border-[#e7e6e2] bg-white px-4 py-3 text-[12px] leading-5 text-[#555a63]"
          >
            A conta <strong>{notStaff}</strong> não tem acesso
            a esta área.
          </div>
        )}

        {/* FORMULÁRIO */}

        <form onSubmit={submit} className="mt-8 space-y-5">
          <Field label="Utilizador">
            <input
              required
              autoCapitalize="none"
              autoComplete="username"
              placeholder=" "
              value={form.username}
              onChange={(e) => update("username", e.target.value)}
              className={input}
            />
          </Field>

          <Field label="Palavra-passe">
            <div className="relative">
              <input
                required
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                placeholder=" "
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
                className={cn(input, "pr-12")}
              />

              <button
                type="button"
                onClick={() => setVisible((current) => !current)}
                aria-label={
                  visible
                    ? "Ocultar palavra-passe"
                    : "Mostrar palavra-passe"
                }
                className={cn(
                  "absolute inset-y-0 right-0 flex w-12",
                  "items-center justify-center",
                  "text-[#777c85] transition-colors",
                  "hover:text-[#191b1f]",
                )}
              >
                {visible ? (
                  <EyeOff size={17} strokeWidth={1.7} />
                ) : (
                  <Eye size={17} strokeWidth={1.7} />
                )}
              </button>
            </div>
          </Field>

          {message && (
            <p
              role="alert"
              className="rounded-xl border border-[#e7e6e2] bg-white px-4 py-3 text-[12px] leading-5 text-[#555a63]"
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className={cn(
              primary,
              "mt-2 h-[50px] w-full rounded-xl",
              "bg-[#191b1f] text-[#fafaf8]",
              "text-[13px] font-semibold",
              "hover:bg-[#30343b]",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            {busy ? "A verificar acesso..." : "Entrar"}
          </button>
        </form>

        {/* RODAPÉ */}

        <div className="mt-9 flex items-center justify-between border-t border-[#e9e8e4] pt-5">
          <Link
            href="/"
            className={cn(
              "inline-flex items-center gap-1.5",
              "text-[12px] font-medium text-[#777c85]",
              "transition-colors hover:text-[#191b1f]",
            )}
          >
            Voltar à Growy
            <ArrowUpRight size={13} />
          </Link>

          <span className="text-[11px] text-[#a0a3a9]">
            Área privada
          </span>
        </div>
      </div>
    </main>
  );
}
