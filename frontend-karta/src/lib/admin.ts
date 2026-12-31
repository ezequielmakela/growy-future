// frontend-karta/src/lib/admin.ts
import * as ApiModule from "./api";
import * as UtilsModule from "./utils";

const apiMod = ApiModule as Record<string, any>;
const utilsMod = UtilsModule as Record<string, any>;

const rawApi =
  apiMod.api ??
  apiMod.default ??
  apiMod.apiFetch ??
  apiMod.request ??
  Object.values(apiMod).find((v) => typeof v === "function") ??
  ((...args: any[]) => fetch(String(args[0])));

export type ApiClient = {
  <T = any>(...args: any[]): Promise<T>;
  get: <T = any>(...args: any[]) => Promise<T>;
  post: <T = any>(...args: any[]) => Promise<T>;
  put: <T = any>(...args: any[]) => Promise<T>;
  patch: <T = any>(...args: any[]) => Promise<T>;
  del: <T = any>(...args: any[]) => Promise<T>;
  delete: <T = any>(...args: any[]) => Promise<T>;
  [key: string]: any;
};

export const api = rawApi as ApiClient;

export const kz: (v: number) => string =
  utilsMod.kz ??
  ((v: number) => `${Math.round(v).toLocaleString("pt-AO")} Kz`);
