import { API } from "@/lib/api";

/* quando algo falha, dizer o que está em baixo em vez de culpar a palavra-passe */
export async function whyOffline(): Promise<string> {
  try {
    const res = await fetch(`${API}/api/saude`, { cache: "no-store" });
    if (res.status === 404) return "O servidor está desactualizado: falta publicar a última versão no VPS.";
    if (res.status === 503) return "A base de dados está desligada. Liga o MySQL e tenta outra vez.";
    return "O servidor respondeu com erro. Vê o terminal do Django.";
  } catch {
    return "O servidor está desligado, ou não há internet.";
  }
}
