"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { call } from "./api";
import type { Period, Profile } from "./types";

interface Control {
  profile: Profile;
  setProfile: (p: Profile) => void;
  notify: (message: string) => void;
  notice: string;
  period: Period;
  setPeriod: (p: Period) => void;
  tick: number;
  refresh: () => void;
  busy: boolean;
  updatedAt: string | null;
  cache: Map<string, unknown>;
  track: (delta: 1 | -1, ok?: boolean) => void;
}

const Context = createContext<Control | null>(null);

export function useControl() {
  const value = useContext(Context);
  if (!value) throw new Error("useControl fora do ControlProvider");
  return value;
}

export function ControlProvider({ initialProfile, children }: { initialProfile: Profile; children: ReactNode }) {
  const [profile, setProfile] = useState(initialProfile);
  const [notice, notify] = useState("");
  const [period, setPeriod] = useState<Period>("month");
  const [tick, setTick] = useState(0);
  const [pending, setPending] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [cache] = useState(() => new Map<string, unknown>());

  const refresh = useCallback(() => setTick((t) => t + 1), []);
  const track = useCallback((delta: 1 | -1, ok?: boolean) => {
    setPending((p) => Math.max(0, p + delta));
    if (ok) setUpdatedAt(new Date().toISOString());
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => notify(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  return (
    <Context.Provider value={{ profile, setProfile, notify, notice, period, setPeriod, tick, refresh, busy: pending > 0, updatedAt, cache, track }}>
      {children}
    </Context.Provider>
  );
}

/*
 * Lê um endpoint. Mostra logo o que já tinha e actualiza por trás.
 * "stamp" muda quando o botão actualizar traz dados: serve de key para recontar do zero.
 */
export function useData<T>(path: string) {
  const { tick, cache, track } = useControl();
  const [state, setState] = useState<{ path: string; data: T | null; error: string; stamp: number }>(() => ({
    path,
    data: (cache.get(path) as T) ?? null,
    error: "",
    stamp: tick,
  }));
  const [version, setVersion] = useState(0);
  const seen = useRef(tick);

  useEffect(() => {
    let active = true;
    const manual = seen.current !== tick;
    seen.current = tick;
    track(1);
    call<T>(path)
      .then((data) => {
        cache.set(path, data);
        track(-1, true);
        if (active) setState((s) => ({ path, data, error: "", stamp: manual ? tick : s.stamp }));
      })
      .catch((e: Error) => {
        track(-1);
        /* os valores anteriores ficam no ecrã */
        if (active) setState((s) => ({ ...s, path, data: (cache.get(path) as T) ?? s.data, error: e.message }));
      });
    return () => {
      active = false;
    };
  }, [path, tick, version, cache, track]);

  const fresh = state.path === path;
  return {
    data: fresh ? state.data : ((cache.get(path) as T) ?? state.data),
    error: fresh ? state.error : "",
    loading: !fresh,
    stamp: state.stamp,
    reload: useCallback(() => setVersion((v) => v + 1), []),
  };
}
