"""
Liga tudo de uma vez, na raiz do projecto e com o .venv activo:

  python deploy/ligar.py          só neste computador  (http://localhost:3000)
  python deploy/ligar.py rede     também no telemóvel, na mesma rede Wi-Fi

Não é preciso mexer nos .env: os endereços são definidos aqui.
Confirma primeiro a base de dados; Ctrl+C desliga os dois servidores.
"""

import os
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACK = ROOT / "growy-os" / "backend"
FRONT = ROOT / "frontend-karta"


def open_port(port: int) -> bool:
    with socket.socket() as s:
        s.settimeout(1)
        return s.connect_ex(("127.0.0.1", port)) == 0


def lan_ip() -> str:
    """Endereço deste computador na rede (não envia nada)."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
        except OSError:
            sys.exit("Não há rede. Liga o Wi-Fi ou corre sem 'rede'.")


def main():
    lan = "rede" in sys.argv[1:]
    host = lan_ip() if lan else "localhost"
    env = dict(os.environ, NEXT_PUBLIC_API_URL=f"http://{host}:8000")
    if lan:
        env["DJANGO_ALLOWED_HOSTS"] = f"localhost,127.0.0.1,{host}"
        env["FRONTEND_ORIGINS"] = f"http://localhost:3000,http://{host}:3000"
    if not open_port(3306):
        sys.exit("A base de dados está desligada. Abre o XAMPP, carrega em Start no MySQL e volta a correr.")
    for port, who in ((8000, "Django"), (3000, "Next")):
        if open_port(port):
            sys.exit(f"A porta {port} já está ocupada: fecha o {who} que ficou aberto noutro terminal.")

    if subprocess.run([sys.executable, "manage.py", "check"], cwd=BACK, env=env).returncode:
        sys.exit("O Django encontrou um erro. Envia-me o texto acima.")

    # no telemóvel o modo de desenvolvimento não é fiável: corre a versão final
    if lan:
        print("A preparar o site (um a dois minutos)...")
        if subprocess.run("npm run build", cwd=FRONT, shell=True, env=env).returncode:
            sys.exit("O site não compilou. Envia-me o texto acima.")
    web = "npm run start -- -H 0.0.0.0" if lan else "npm run dev"
    api = [sys.executable, "manage.py", "runserver"] + (["0.0.0.0:8000"] if lan else [])
    running = [
        subprocess.Popen(api, cwd=BACK, env=env),
        subprocess.Popen(web, cwd=FRONT, shell=True, env=env),
    ]
    print(f"\n  Abre: http://{host}:3000   (Ctrl+C para desligar)\n")
    try:
        while all(p.poll() is None for p in running):
            time.sleep(1)
        print("Um dos servidores parou. Vê a mensagem acima.")
    except KeyboardInterrupt:
        print("\nA desligar...")
    finally:
        for p in running:
            if p.poll() is None:
                if sys.platform == "win32":
                    subprocess.run(["taskkill", "/F", "/T", "/PID", str(p.pid)], capture_output=True)
                else:
                    p.terminate()


if __name__ == "__main__":
    main()
