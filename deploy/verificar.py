"""
Corre com os dois servidores ligados, antes de uma apresentação:

    python deploy/verificar.py

Verifica:
- Configuração da API no frontend.
- Ligação entre Next.js e Django.
- Rotas de autenticação do Growy Control.
- CORS e CSRF.
- Middleware de sessão.
- Imports do frontend.
- Página /control.
"""

import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent

FRONTEND_DIR = ROOT / "frontend-karta"
BACKEND_DIR = ROOT / "growy-os" / "backend"

FRONT = "http://localhost:3000"

failed = 0


def report(ok: bool, what: str, fix: str = ""):
    global failed

    if not ok:
        failed += 1

    print(f"[{'OK   ' if ok else 'FALHA'}] {what}")

    if not ok and fix:
        print(f"        -> {fix}")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def request_status(
    url: str,
    method: str = "GET",
    origin: str = "",
    extra_headers: dict | None = None,
):
    headers = {}

    if origin:
        headers["Origin"] = origin

    if extra_headers:
        headers.update(extra_headers)

    request = urllib.request.Request(
        url,
        headers=headers,
        method=method,
    )

    try:
        with urllib.request.build_opener(NoRedirect).open(
            request,
            timeout=8,
        ) as response:
            return response.status, response.headers

    except urllib.error.HTTPError as error:
        return error.code, error.headers

    except (OSError, TimeoutError):
        return 0, {}


def read_env_value(path: Path, name: str):
    if not path.exists():
        return None

    content = path.read_text(encoding="utf-8-sig")

    pattern = rf"^\s*(?:export\s+)?{re.escape(name)}\s*=\s*(.*?)\s*$"

    for line in content.splitlines():
        match = re.match(pattern, line)

        if not match:
            continue

        value = match.group(1).strip()

        if value.startswith(("'", '"')):
            quote = value[0]

            if value.endswith(quote):
                value = value[1:-1]
        else:
            value = value.split("#", 1)[0].strip()

        return value

    return None


def api_address() -> str:
    environment_value = os.environ.get("NEXT_PUBLIC_API_URL")

    if environment_value:
        print(
            "Frontend fala com "
            f"{environment_value} (variável de ambiente)"
        )
        return environment_value.rstrip("/")

    # Ordem de prioridade do Next.js em desenvolvimento.
    env_files = (
        ".env.development.local",
        ".env.local",
        ".env.development",
        ".env",
    )

    for name in env_files:
        path = FRONTEND_DIR / name

        value = read_env_value(path, "NEXT_PUBLIC_API_URL")

        if value:
            print(f"Frontend fala com {value} (definido em {name})")
            return value.rstrip("/")

    print(
        "NEXT_PUBLIC_API_URL não está definido; "
        "a assumir http://localhost:8000"
    )

    return "http://localhost:8000"


api = api_address()

parsed_api = urlparse(api)

is_local_api = (
    parsed_api.scheme == "http"
    and parsed_api.hostname in ("localhost", "127.0.0.1")
)

report(
    is_local_api,
    "Frontend configurado para usar o Django local",
    (
        "No frontend-karta/.env.local define "
        "NEXT_PUBLIC_API_URL=http://localhost:8000 "
        "e reinicia o Next.js."
    ),
)


# ---------------------------------------------------------
# 1. Verificar se o Django responde
# ---------------------------------------------------------

status, headers = request_status(
    f"{api}/api/auth/csrf",
    origin=FRONT,
)

report(
    status != 0,
    "O Django responde",
    (
        "Liga-o: cd growy-os/backend && "
        "python manage.py runserver"
    ),
)

if status:

    report(
        status not in (301, 302, 307, 308),
        "Sem redireccionamento inesperado",
        (
            "Verifica DJANGO_DEBUG=1 no ambiente local "
            "e reinicia o Django."
        ),
    )

    report(
        status == 200,
        f"Rota geral de CSRF responde 200 (deu {status})",
        "Confirma a rota /api/auth/csrf no urls.py do Django.",
    )


# ---------------------------------------------------------
# 2. Verificar autenticação do Growy Control
# ---------------------------------------------------------

control_csrf_status, control_csrf_headers = request_status(
    f"{api}/api/control/auth/csrf",
    origin=FRONT,
)

report(
    control_csrf_status == 200,
    (
        "Rota de CSRF do Growy Control responde 200 "
        f"(deu {control_csrf_status})"
    ),
    (
        "Confirma a rota /api/control/auth/csrf "
        "no urls.py do backend."
    ),
)


# Verificar CORS na resposta do endpoint do Control.

if control_csrf_status:

    report(
        control_csrf_headers.get("Access-Control-Allow-Origin")
        in (FRONT, "*"),
        "O Django aceita pedidos do frontend (CORS)",
        (
            f"Adiciona {FRONT} a CORS_ALLOWED_ORIGINS "
            "no settings.py."
        ),
    )

    report(
        control_csrf_headers.get("Access-Control-Allow-Credentials")
        == "true",
        "O Django aceita cookies de sessão",
        "Define CORS_ALLOW_CREDENTIALS = True no settings.py.",
    )


# Verificar se a rota de login existe.
# GET pode devolver 405 quando a rota existe mas só aceita POST.

login_status, login_headers = request_status(
    f"{api}/api/control/auth/login",
    method="GET",
    origin=FRONT,
)

login_route_exists = login_status in (
    200,
    204,
    400,
    401,
    403,
    405,
)

report(
    login_route_exists,
    (
        "Rota de login do Growy Control existe "
        f"(resposta {login_status})"
    ),
    (
        "A rota POST /api/control/auth/login não foi encontrada. "
        "Verifica os urls.py do Django."
    ),
)


# ---------------------------------------------------------
# 3. Verificar middleware de sessão
# ---------------------------------------------------------

settings = BACKEND_DIR / "core" / "settings.py"

if settings.exists():

    settings_content = settings.read_text(encoding="utf-8-sig")

    report(
        "AppSessionMiddleware" in settings_content,
        "settings.py preparado para sessões do Growy Control",
        (
            "Na raiz do projecto, executa: "
            "python growy-os/backend/manage.py check"
        ),
    )

else:

    report(
        False,
        "Ficheiro core/settings.py encontrado",
        "Confirma a localização do backend.",
    )


# ---------------------------------------------------------
# 4. Verificar imports do frontend
# ---------------------------------------------------------

src = FRONTEND_DIR / "src"

missing = set()

if src.exists():

    for file in src.rglob("*.ts*"):

        try:
            content = file.read_text(encoding="utf-8-sig")
        except OSError:
            continue

        imports = re.findall(
            r"""(?:from|import)\s+["']@/([^"']+)["']""",
            content,
        )

        for target in imports:

            possible_files = (
                "",
                ".ts",
                ".tsx",
                ".js",
                ".jsx",
                "/index.ts",
                "/index.tsx",
            )

            if not any(
                (src / (target + extension)).is_file()
                for extension in possible_files
            ):
                missing.add(target)

    report(
        not missing,
        "Todos os ficheiros importados existem",
        "Faltam: " + ", ".join(sorted(missing)),
    )

else:

    report(
        False,
        "Pasta src do frontend encontrada",
        "Confirma a pasta frontend-karta/src.",
    )


# ---------------------------------------------------------
# 5. Verificar página do Growy Control
# ---------------------------------------------------------

status, _ = request_status(f"{FRONT}/control")

report(
    status == 200,
    f"Página /control responde (deu {status})",
    (
        "Liga o frontend: cd frontend-karta && npm run dev "
        "(porta 3000)."
    ),
)


# ---------------------------------------------------------
# 6. Resultado final
# ---------------------------------------------------------

print()

if failed == 0:
    print("Tudo pronto. Verificações concluídas sem falhas.")

else:
    print(
        f"{failed} ponto(s) a resolver antes de apresentar."
    )

sys.exit(1 if failed else 0)
