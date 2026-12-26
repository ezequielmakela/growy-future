"use client";

import { useState, type FormEvent } from "react";
import { Upload } from "lucide-react";

import { mediaUrl } from "@/lib/api";
import { setCsrf } from "@/lib/session";
import { cn } from "@/lib/utils";

import { body, call } from "./api";
import {
  Avatar,
  Card,
  CardTitle,
  Field,
  input,
  primary,
  secondary,
} from "./ui";

import type { Profile } from "./types";

const EMPTY = {
  current: "",
  next: "",
  repeat: "",
};

export function Settings({
  profile,
  onPhoto,
  onDone,
}: {
  profile: Profile;
  onPhoto: (url: string) => void;
  onDone: (message: string) => void;
}) {
  const [form, setForm] = useState(EMPTY);

  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");

  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  /* -------------------------------------------------------
     FOTOGRAFIA
  ------------------------------------------------------- */

  const upload = async (file?: File) => {
    if (!file) return;

    setPhotoError("");

    if (file.size > 3 * 1024 * 1024) {
      setPhotoError(
        "A fotografia tem de ter menos de 3 MB.",
      );
      return;
    }

    if (
      ![
        "image/png",
        "image/jpeg",
        "image/webp",
      ].includes(file.type)
    ) {
      setPhotoError(
        "Utiliza uma imagem PNG, JPG ou WEBP.",
      );
      return;
    }

    const data = new FormData();
    data.append("file", file);

    setUploading(true);

    try {
      const res = await call<{ photo_url: string }>(
        "me/photo",
        {
          method: "POST",
          body: data,
        },
      );

      onPhoto(res.photo_url);
      onDone("Fotografia actualizada.");
    } catch (e) {
      setPhotoError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  /* -------------------------------------------------------
     PALAVRA-PASSE
  ------------------------------------------------------- */

  const change = async (e: FormEvent) => {
    e.preventDefault();

    if (form.next !== form.repeat) {
      setError(
        "As palavras-passe novas não são iguais.",
      );
      return;
    }

    setBusy(true);
    setError("");

    try {
      const res = await call<{ csrf: string }>(
        "me/password",
        body({
          current_password: form.current,
          new_password: form.next,
        }),
      );

      setCsrf(res.csrf);
      setForm(EMPTY);

      onDone("Palavra-passe alterada.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const update = (
    key: keyof typeof EMPTY,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const fields = [
    {
      key: "current",
      label: "Palavra-passe actual",
      auto: "current-password",
      min: 1,
    },
    {
      key: "next",
      label: "Nova palavra-passe",
      auto: "new-password",
      min: 10,
    },
    {
      key: "repeat",
      label: "Repetir a nova",
      auto: "new-password",
      min: 10,
    },
  ] as const;

  return (
    <div className="grid max-w-4xl items-start gap-5 lg:grid-cols-[0.85fr_1.15fr]">
      {/* PERFIL */}

      <Card className="p-5 sm:p-6">
        <CardTitle title="Fotografia" />

        <p className="mt-1 text-[12px] leading-5 text-(--muted)">
          Personaliza a imagem associada à tua conta.
        </p>

        <div className="mt-6 flex items-center gap-4">
          <Avatar
            name={profile.username}
            src={
              profile.photo_url
                ? mediaUrl(profile.photo_url)
                : ""
            }
            size={60}
          />

          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">
              {profile.username || "Equipa Growy"}
            </p>

            <p className="mt-1 text-[11px] text-(--muted)">
              Conta interna
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-(--line) pt-5">
          <label
            className={cn(
              secondary,
              "h-10 w-full cursor-pointer rounded-xl",
              "text-[12px]",
              uploading && "pointer-events-none opacity-50",
            )}
          >
            <Upload size={15} />

            {uploading
              ? "A carregar..."
              : "Escolher fotografia"}

            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                void upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>

          {photoError && (
            <p
              role="alert"
              className="mt-3 text-[12px] leading-5 text-(--muted)"
            >
              {photoError}
            </p>
          )}

          <p className="mt-3 text-[11px] leading-5 text-(--muted)">
            JPG, PNG ou WEBP. Máximo de 3 MB.
          </p>
        </div>
      </Card>

      {/* PALAVRA-PASSE */}

      <Card className="p-5 sm:p-6">
        <CardTitle title="Palavra-passe" />

        <p className="mt-1 text-[12px] leading-5 text-(--muted)">
          Altera as credenciais utilizadas para aceder ao painel.
        </p>

        <form
          onSubmit={change}
          className="mt-7 space-y-5"
        >
          {fields.map(({ key, label, auto, min }) => (
            <Field
              key={key}
              label={label}
            >
              <input
                required
                type="password"
                minLength={min}
                autoComplete={auto}
                placeholder=" "
                value={form[key]}
                onChange={(e) =>
                  update(key, e.target.value)
                }
                className={input}
              />
            </Field>
          ))}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-(--line) bg-(--soft) px-3.5 py-3 text-[12px] leading-5"
            >
              {error}
            </p>
          )}

          <div className="border-t border-(--line) pt-5">
            <button
              disabled={busy}
              className={cn(
                primary,
                "!h-11 !w-full !rounded-xl sm:!w-auto",
              )}
            >
              {busy
                ? "A guardar..."
                : "Alterar palavra-passe"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
