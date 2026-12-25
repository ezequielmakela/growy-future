#!/usr/bin/env bash
# Depois de um git push:  bash /srv/growy/growy-os/backend/deploy/atualizar.sh
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
BACK=$ROOT/growy-os/backend; FRONT=$ROOT/frontend-karta
[ -x /etc/cron.daily/growy-backup ] && /etc/cron.daily/growy-backup
git -c safe.directory="$ROOT" -C "$ROOT" pull --ff-only
rm -f "$FRONT/.env.local"
"$ROOT/venv/bin/pip" install -q -r "$BACK/requirements.txt"
( cd "$BACK" && "$ROOT/venv/bin/python" manage.py migrate --noinput && "$ROOT/venv/bin/python" manage.py collectstatic --noinput -v0 )
( cd "$FRONT" && { [ -f package-lock.json ] && npm ci || npm install; } && npm run build )
chown -R growy:growy "$ROOT"; chmod 640 "$BACK/.env"
systemctl restart growy-api growy-web
echo "Actualizado."
