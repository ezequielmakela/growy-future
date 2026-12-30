#!/usr/bin/env bash
# Actualiza a API que já está no VPS. Como root:
#   cd /srv/growy && git pull --ff-only && bash deploy/actualizar-api.sh
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Corre como root."; exit 1; }
ROOT=$(cd "$(dirname "$0")/.." && pwd)
BACK=$ROOT/growy-os/backend

RUNNING=$(systemctl show -p WorkingDirectory --value growy-api 2>/dev/null || true)
if [ "$RUNNING" != "$BACK" ]; then
  echo "O serviço growy-api não corre a partir de $BACK (encontrei: '${RUNNING:-nenhum}')."
  echo "Manda-me o resultado de:  ss -ltnp | grep -E ':(80|443|8000) '"
  exit 1
fi
PY=$(dirname "$(systemctl cat growy-api | sed -n 's/^ExecStart=\([^ ]*\).*/\1/p' | tail -1)")/python
[ -x "$PY" ] || { echo "Não encontrei o Python do serviço: $PY"; exit 1; }
[ -x /etc/cron.daily/growy-backup ] && /etc/cron.daily/growy-backup && echo "Cópia de segurança feita."

"$PY" -m pip install -q -r "$BACK/requirements.txt" gunicorn
( cd "$BACK" && "$PY" manage.py migrate --noinput && "$PY" manage.py collectstatic --noinput -v0 && "$PY" manage.py seed_demo )
chown -R growy:growy "$BACK"; chmod 640 "$BACK/.env"

# a demo volta ao início de três em três horas
echo "0 */3 * * * growy cd $BACK && $PY manage.py seed_demo >/dev/null 2>&1" > /etc/cron.d/growy-demo
chmod 644 /etc/cron.d/growy-demo

systemctl restart growy-api
sleep 3
HOST=$(sed -n 's/^DJANGO_ALLOWED_HOSTS=\([^,]*\).*/\1/p' "$BACK/.env" | tr -d '\r"')
if curl -fsS "https://$HOST/api/saude" >/dev/null; then
  echo "Actualizado: https://$HOST está no ar."
else
  echo "O servidor não respondeu. Últimas linhas:"; journalctl -u growy-api -n 30 --no-pager; exit 1
fi
echo "Palavras-passe deste servidor:  cd $BACK && $PY manage.py acessos ezequiel marco gabriel"
