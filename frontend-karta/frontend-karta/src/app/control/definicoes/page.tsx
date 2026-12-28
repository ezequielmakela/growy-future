"use client";

import { useState } from "react";
import { mediaUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { call } from "../_control/api";
import { useControl } from "../_control/context";
import { Avatar, Card, PageHead, secondary } from "../_control/kit";

export default function ProfilePage() {
  const { profile, setProfile, notify } = useControl();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const upload = async (file?: File) => {
    if (!file) return;
    setError("");
    if (file.size > 3 * 1024 * 1024) return setError("A fotografia tem de ter menos de 3 MB.");
    const data = new FormData();
    data.append("file", file);
    setBusy(true);
    try {
      const res = await call<{ photo_url: string }>("me/photo", { method: "POST", body: data });
      setProfile({ ...profile, photo_url: res.photo_url });
      notify("Fotografia actualizada.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl">
      <PageHead title="Perfil" note="Como apareces no Growy Control." />
      <Card className="p-5">
        <div className="flex items-center gap-4">
          <Avatar name={profile.username} src={profile.photo_url ? mediaUrl(profile.photo_url) : ""} size={64} />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold">{profile.username}</p>
            <p className="text-[13px] text-(--muted)">Equipa Growy</p>
          </div>
        </div>
        <label className={cn(secondary, "mt-5 cursor-pointer focus-within:outline-2 focus-within:outline-(--muted)")}>
          {busy ? "A enviar..." : "Escolher fotografia"}
          <input type="file" disabled={busy} accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
        </label>
        <p role="alert" className="mt-3 text-[13px] font-medium empty:hidden">{error}</p>
      </Card>
    </div>
  );
}
