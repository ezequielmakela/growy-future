#!/usr/bin/env bash
# Actualiza a API que já está no VPS (serviço growy-backend). Como root:
#   cd /opt/growy && git pull --ff-only && bash deploy/actualizar-api.sh
# Pode correr-se outra vez sempre que houver código novo.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Corre como root."; exit 1; }
UNIT=growy-backend
ROOT=$(cd "$(dirname "$0")/.." && pwd)
BACK=$ROOT/growy-os/backend

RUNNING=$(systemctl show -p WorkingDirectory --value $UNIT)
[ "$RUNNING" = "$BACK" ] || { echo "O serviço $UNIT corre em '${RUNNING:-nenhum}', não em $BACK. Parei."; exit 1; }
RUNAS=$(systemctl show -p User --value $UNIT); RUNAS=${RUNAS:-root}
PY=$(dirname "$(systemctl cat $UNIT | sed -n 's/^ExecStart=\([^ ]*\).*/\1/p' | tail -1)")/python
[ -x "$PY" ] || { echo "Não encontrei o Python do serviço: $PY"; exit 1; }
cd "$BACK"

# segredos só para quem precisa
chgrp "$RUNAS" .env; chmod 640 .env
[ -f .env.backup ] && chmod 600 .env.backup

echo "== 1/4 Pacotes e verificação (nada muda na base de dados)"
"$PY" -m pip install -q -r requirements.txt
if ! runuser -u "$RUNAS" -- "$PY" manage.py check; then
  echo
  echo "O código novo não passou na verificação. NÃO reiniciei: o site continua como estava."
  echo "Manda-me o texto acima (sem palavras-passe)."
  exit 1
fi

echo "== 2/4 Cópia de segurança"
DB=$("$PY" manage.py shell -c "from django.conf import settings; print(settings.DATABASES['default']['NAME'])" | tail -1)
install -d -m 700 /var/backups/growy
COPY=/var/backups/growy/db-$(date +%F-%H%M).sql.gz
( umask 077; mysqldump --single-transaction "$DB" | gzip > "$COPY" )
echo "guardada em $COPY"

echo "== 3/4 Base de dados e demo"
"$PY" manage.py migrate --noinput
"$PY" manage.py collectstatic --noinput -v0
"$PY" manage.py seed_demo
mkdir -p media static; chown -R "$RUNAS": media static
# a demo volta ao início de três em três horas
echo "0 */3 * * * $RUNAS cd $BACK && $PY manage.py seed_demo >/dev/null 2>&1" > /etc/cron.d/growy-demo
chmod 644 /etc/cron.d/growy-demo

echo "== 4/4 Reiniciar"
systemctl restart $UNIT
sleep 4
"$PY" manage.py shell -c "
from django.conf import settings as s
if s.DEBUG: print('ATENÇÃO: DJANGO_DEBUG está ligado no .env do servidor. Põe DJANGO_DEBUG=0.')
if 'https://app.growygrowth.com' not in getattr(s,'CORS_ALLOWED_ORIGINS',[]): print('ATENÇÃO: falta https://app.growygrowth.com em FRONTEND_ORIGINS no .env.')
"
if curl -fsS https://api.growygrowth.com/api/saude >/dev/null; then
  echo "NO AR: https://api.growygrowth.com"
else
  echo "O servidor não respondeu. Últimas linhas:"; journalctl -u $UNIT -n 30 --no-pager; exit 1
fi
echo
echo "Agora cria as palavras-passe deste servidor:"
echo "  cd $BACK && $PY manage.py acessos ezequiel marco gabriel"
