"""
Corre uma vez, na pasta do backend:  python ../../deploy/aplicar.py
Acerta os ficheiros que são teus sem os substituir. Guarda cópia .bak. Pode correr-se várias vezes.
"""

import re
import sys
import textwrap
from pathlib import Path


def save(path: Path, old: str, new: str, what: str):
    if new == old:
        print(f"ok, sem alterações: {path}")
        return
    try:
        compile(new, str(path), "exec")
    except SyntaxError as e:
        print(f"NÃO ALTERADO {path}: linha {e.lineno}: {e.msg}. Envia-me este ficheiro.")
        return
    path.with_suffix(".py.bak").write_text(old, encoding="utf-8")
    path.write_text(new, encoding="utf-8")
    print(f"corrigido: {path} ({what})")


def read(name: str):
    path = Path(name)
    if not path.exists():
        print(f"não encontrei {name}")
        return None, ""
    return path, path.read_text(encoding="utf-8-sig")


if not Path("manage.py").exists():
    sys.exit("Corre isto dentro da pasta do backend (onde está o manage.py).")

path, text = read("karta/security.py")
if path:
    save(path, text, textwrap.dedent(text).lstrip(" \t\r\n"), "indentação")

path, text = read("core/settings.py")
if path:
    new = text
    if "karta.middleware.AppSessionMiddleware" not in new:
        found = re.search(r"""["']django\.contrib\.sessions\.middleware\.SessionMiddleware["']""", new)
        if found:
            indent = new[new.rfind("\n", 0, found.start()) + 1 : found.start()]
            glue = ",\n" + indent if indent.isspace() or not indent else ", "
            new = new[: found.start()] + '"karta.middleware.AppSessionMiddleware"' + glue + new[found.start():]
        else:
            print("ATENÇÃO: não encontrei o SessionMiddleware no settings.py. Envia-me a lista MIDDLEWARE.")
    if "CSRF_USE_SESSIONS" not in new:
        new = new.rstrip() + "\n\n# cada sessão (restaurante e Control) tem o seu token CSRF\nCSRF_USE_SESSIONS = True\n"
    extra = {
        "SESSION_COOKIE_HTTPONLY": "True",
        "SESSION_COOKIE_AGE": "60 * 60 * 24 * 14",
        "SESSION_COOKIE_SECURE": "not DEBUG",
        "CSRF_COOKIE_SECURE": "not DEBUG",
        "SECURE_CONTENT_TYPE_NOSNIFF": "True",
        "X_FRAME_OPTIONS": '"DENY"',
    }
    missing = [f"{key} = {value}" for key, value in extra.items() if not re.search(rf"^\s*{key}\s*=", new, re.M)]
    if missing and re.search(r"^DEBUG\s*=", new, re.M):
        new = new.rstrip() + "\n\n# cookies e cabeçalhos\n" + "\n".join(missing) + "\n"
    save(path, text, new, "sessões separadas e cookies protegidos")

path, text = read("karta/api/team.py")
if path and "Papel inválido." not in text and "payload.role" in text and "HttpError" in text:
    new = re.sub(
        r"^([ \t]*)(user = _new_user\()",
        r'\1if payload.role not in ("manager", "kitchen"):\n\1    raise HttpError(400, "Papel inválido.")\n\1\2',
        text,
        count=1,
        flags=re.M,
    )
    save(path, text, new, "só gerente ou cozinha podem ser convidados")

# cópias que ficaram de um zip extraído na pasta errada: saem do caminho, nada é apagado
import shutil

ROOT = Path(__file__).resolve().parent.parent
JUNK = [
    ("frontend-karta/frontend-karta", "src"),
    ("frontend-karta/growy-os", "backend"),
    ("frontend-karta/deploy", "aplicar.py"),
    ("frontend-karta/src/components/landing/Shot.tsx", ""),
    ("frontend-karta/src/components/landing/Promises.tsx.bak", ""),
]
for relative, mark in JUNK:
    source = ROOT / relative
    if not source.exists() or (mark and not (source / mark).exists()):
        continue
    target = ROOT / "_antigo" / relative
    while target.exists():
        target = target.with_name(target.name + "_")
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(source), str(target))
    print(f"arrumado: {relative} -> _antigo/")

ignore = ROOT / ".gitignore"
lines = ignore.read_text(encoding="utf-8").splitlines() if ignore.exists() else []
missing = [rule for rule in ("_antigo/", "*.bak", ".env", ".env.*") if rule not in lines]
if missing:
    ignore.write_text("\n".join(lines + missing) + "\n", encoding="utf-8")
    print("gitignore: " + ", ".join(missing))
