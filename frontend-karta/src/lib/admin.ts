// frontend-karta/src/lib/admin.ts
import * as ApiModule from "./api";
import * as UtilsModule from "./utils";

const apiMod = ApiModule as Record<string, any>;
const utilsMod = UtilsModule as Record<string, any>;

const resolved =
  apiMod.api ??
  apiMod.default ??
  apiMod.apiFetch ??
  apiMod.request ??
  Object.values(apiMod).find((v) => typeof v === "function");

export const api: any = resolved;

export const kz: (v: number) => string =
  utilsMod.kz ??
  ((v: number) => `${Math.round(v).toLocaleString("pt-AO")} Kz`);
