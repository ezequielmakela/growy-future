"""
Corre com os dois servidores ligados, antes de uma apresentação:
    python deploy/verificar.py          (na raiz do projecto)
Diz o que está bem e, se algo falhar, o que fazer.
"""

import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONT = "http://localhost:3000"
failed = 0


def report(ok: bool, what: str, fix: str = ""):
    global failed
    failed += not ok
    print(f"[{'OK   ' if ok else 'FALHA'}] {what}")
    if not ok and fix:
        print(f"        -> {fix}")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def get(url: str, origin: str = ""):
    request = urllib.request.Request(url, headers={"Origin": origin} if origin else {})
    try:
        with urllib.request.build_opener(NoRedirect).open(request, timeout=8) as r:
            return r.status, r.headers
    except urllib.error.HTTPError as e:
        return e.code, e.headers
    except OSError:
        return 0, {}


def api_address() -> str:
    for name in (".env.local", ".env.development.local", ".env.development", ".env"):
        path = ROOT / "frontend-karta" / name
        if path.exists():
            found = re.search(r"^NEXT_PUBLIC_API_URL\s*=\s*['\"]?([^'\"\s]+)", path.read_text(encoding="utf-8-sig"), re.M)
            if found:
                print(f"Frontend fala com {found.group(1)} (definido em {name})")
                return found.group(1).rstrip("/")
    print("NEXT_PUBLIC_API_URL não está definido; a assumir http://localhost:8000")
    return "http://localhost:8000"


api = api_address()

report("127.0.0.1" not in api, "Endereço da API usa o mesmo nome do site", "No frontend-karta/.env.local usa http://localhost:8000 (não 127.0.0.1) e reinicia o npm.")

status, headers = get(f"{api}/api/auth/csrf", FRONT)
report(status != 0, "O Django responde", "Liga-o: cd growy-os/backend && python manage.py runserver. Se der erro, copia-me o erro.")
if status:
    report(status not in (301, 302), "Sem redireccionamento para HTTPS", "No growy-os/backend/.env põe DJANGO_DEBUG=1 (só no teu computador) e reinicia.")
    report(status == 200, f"Rota de sessão responde 200 (deu {status})", "Vê o terminal do Django: a linha do erro diz o que falta.")
    report(headers.get("Access-Control-Allow-Origin") in (FRONT, "*"), "O Django aceita pedidos do site (CORS)", f"No settings/.env inclui {FRONT} em CORS_ALLOWED_ORIGINS e CSRF_TRUSTED_ORIGINS.")
    report(headers.get("Access-Control-Allow-Credentials") == "true", "O Django aceita o cookie de sessão", "CORS_ALLOW_CREDENTIALS = True no settings.py.")
    status, _ = get(f"{api}/api/control/auth/csrf", FRONT)
    report(status == 200, "Sessão separada do Growy Control", "Instala o zip mais recente e reinicia o Django.")

settings = ROOT / "growy-os" / "backend" / "core" / "settings.py"
if settings.exists():
    report("AppSessionMiddleware" in settings.read_text(encoding="utf-8-sig"), "settings.py preparado", "Na pasta do backend: python ../../deploy/aplicar.py")

src = ROOT / "frontend-karta" / "src"
missing = set()
for file in src.rglob("*.ts*"):
    for target in re.findall(r"""(?:from|import)\s+["']@/([^"']+)["']""", file.read_text(encoding="utf-8-sig")):
        if not any((src / (target + end)).is_file() for end in ("", ".ts", ".tsx", "/index.ts", "/index.tsx")):
            missing.add(target)
if src.exists():
    report(not missing, "Todos os ficheiros importados existem", "Faltam: " + ", ".join(sorted(missing)) + ". Manda-me esta linha.")

status, _ = get(f"{FRONT}/entrar")
report(status == 200, "O site responde", "Liga-o: cd frontend-karta && npm run dev (porta 3000).")

print("\nTudo pronto." if not failed else f"\n{failed} ponto(s) a resolver antes de mostrar.")
sys.exit(1 if failed else 0)
