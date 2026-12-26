"use client";

import { useState, type FormEvent } from "react";
import { mediaUrl } from "@/lib/api";
import { setCsrf } from "@/lib/session";
import { cn } from "@/lib/utils";
import { body, call } from "./api";
import { Avatar, Card, CardTitle, Field, input, primary, secondary } from "./ui";
import type { Profile } from "./types";

const EMPTY = { current: "", next: "", repeat: "" };

export function Settings({ profile, onPhoto, onDone }: { profile: Profile; onPhoto: (url: string) => void; onDone: (m: string) => void }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [busy, setBusy] = useState(false);

  const upload = async (file?: File) => {
    if (!file) return;
    setPhotoError("");
    if (file.size > 3 * 1024 * 1024) return setPhotoError("A fotografia tem de ter menos de 3 MB.");
    const data = new FormData();
    data.append("file", file);
    try {
      const res = await call<{ photo_url: string }>("me/photo", { method: "POST", body: data });
      onPhoto(res.photo_url);
      onDone("Fotografia actualizada.");
    } catch (e) {
      setPhotoError((e as Error).message);
    }
  };

  const change = async (e: FormEvent) => {
    e.preventDefault();
    if (form.next !== form.repeat) return setError("As palavras-passe novas não são iguais.");
    setBusy(true);
    setError("");
    try {
      const res = await call<{ csrf: string }>("me/password", body({ current_password: form.current, new_password: form.next }));
      setCsrf(res.csrf);
      setForm(EMPTY);
      onDone("Palavra-passe alterada.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const fields = [["current", "Palavra-passe actual", "current-password"], ["next", "Nova palavra-passe", "new-password"], ["repeat", "Repetir a nova", "new-password"]] as const;

  return (
    <div className="max-w-xl space-y-4">
      <Card className="p-5">
        <CardTitle title="Fotografia" />
        <div className="mt-2 flex items-center gap-4">
          <Avatar name={profile.username} src={profile.photo_url ? mediaUrl(profile.photo_url) : ""} size={64} />
          <label className={cn(secondary, "cursor-pointer focus-within:outline-2 focus-within:outline-(--muted)")}>
            Escolher fotografia
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
          </label>
        </div>
        <p role="alert" className="mt-3 text-[13px] font-medium empty:hidden">{photoError}</p>
      </Card>
      <Card className="p-5">
        <CardTitle title="Palavra-passe" />
        <form onSubmit={change} className="mt-2 space-y-4">
          {fields.map(([key, label, auto]) => (
            <Field key={key} label={label}>
              <input required type="password" minLength={key === "current" ? 1 : 10} autoComplete={auto} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={input} />
            </Field>
          ))}
          <p role="alert" className="text-[13px] font-medium empty:hidden">{error}</p>
          <button disabled={busy} className={primary}>{busy ? "A guardar..." : "Alterar palavra-passe"}</button>
        </form>
      </Card>
    </div>
  );
}
