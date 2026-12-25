#!/usr/bin/env bash
# Instala o Growy OS num VPS Ubuntu 24.04 novo.
# Uso (como root, com o projecto clonado em /srv/growy):
#   bash /srv/growy/growy-os/backend/deploy/instalar-vps.sh app.growygrowth.com teu@email.com 2449XXXXXXXX
set -euo pipefail
[ $# -eq 3 ] || { echo "Uso: $0 DOMINIO EMAIL WHATSAPP(244...)"; exit 1; }
[ "$(id -u)" = 0 ] || { echo "Corre como root."; exit 1; }
DOMAIN=$1; EMAIL=$2; WHATSAPP=$3
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../../.." && pwd)
BACK=$ROOT/growy-os/backend; FRONT=$ROOT/frontend-karta
case $ROOT in /root*) echo "Põe o projecto em /srv/growy, não em /root."; exit 1;; esac
[ -f "$FRONT/package.json" ] || { echo "Não encontrei $FRONT/package.json"; exit 1; }
ls "$BACK"/karta/migrations/0*.py >/dev/null 2>&1 || { echo "Faltam as migrações no git (karta/migrations)."; exit 1; }

echo "== 1/6 Pacotes"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq python3-venv python3-dev build-essential pkg-config libmariadb-dev mariadb-server nginx certbot python3-certbot-nginx curl ufw
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -qq nodejs
fi
id growy >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin growy

echo "== 2/6 Base de dados e .env"
systemctl enable --now mariadb
if [ ! -f "$BACK/.env" ]; then
  PASS=$(openssl rand -hex 24)
  mysql -e "CREATE DATABASE IF NOT EXISTS growy_db CHARACTER SET utf8mb4;
            CREATE USER IF NOT EXISTS 'growy'@'localhost' IDENTIFIED BY '$PASS';
            ALTER USER 'growy'@'localhost' IDENTIFIED BY '$PASS';
            GRANT ALL ON growy_db.* TO 'growy'@'localhost'; FLUSH PRIVILEGES;"
  cat > "$BACK/.env" <<ENV
DJANGO_SECRET_KEY=$(openssl rand -hex 48)
DJANGO_DEBUG=0
DJANGO_ALLOWED_HOSTS=$DOMAIN
FRONTEND_ORIGINS=https://$DOMAIN
DJANGO_ADMIN_PATH=gestao-$(openssl rand -hex 4)/
COOKIE_DOMAIN=
NINJA_NUM_PROXIES=1
DB_NAME=growy_db
DB_USER=growy
DB_PASSWORD=$PASS
DB_HOST=localhost
DB_PORT=3306
ENV
fi
ADMIN=$(grep '^DJANGO_ADMIN_PATH=' "$BACK/.env" | cut -d= -f2)

echo "== 3/6 Backend"
[ -d "$ROOT/venv" ] || python3 -m venv "$ROOT/venv"
"$ROOT/venv/bin/pip" install -q -r "$BACK/requirements.txt" gunicorn
mkdir -p "$BACK/media" "$BACK/static"
( cd "$BACK" && "$ROOT/venv/bin/python" manage.py migrate --noinput \
  && "$ROOT/venv/bin/python" manage.py collectstatic --noinput -v0 \
  && "$ROOT/venv/bin/python" manage.py seed_demo )

echo "== 4/6 Frontend"
printf 'NEXT_PUBLIC_API_URL=https://%s\nNEXT_PUBLIC_WHATSAPP_NUMBER=%s\n' "$DOMAIN" "$WHATSAPP" > "$FRONT/.env.production.local"
rm -f "$FRONT/.env.local"   # o ficheiro do computador apontaria para localhost
( cd "$FRONT" && { [ -f package-lock.json ] && npm ci || npm install; } && npm run build )

echo "== 5/6 Serviços"
chown -R growy:growy "$ROOT"
chmod 755 "$ROOT"; chmod 640 "$BACK/.env"
unit() { # nome pasta comando
cat > /etc/systemd/system/$1.service <<UNIT
[Unit]
Description=$1
After=network.target mariadb.service

[Service]
User=growy
WorkingDirectory=$2
Environment=NODE_ENV=production
ExecStart=$3
Restart=always
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT
}
unit growy-api "$BACK" "$ROOT/venv/bin/gunicorn core.wsgi:application --bind 127.0.0.1:8000 --workers 1 --threads 8"
unit growy-web "$FRONT" "$(command -v npm) run start -- -H 127.0.0.1 -p 3000"
systemctl daemon-reload
systemctl enable growy-api growy-web
systemctl restart growy-api growy-web

cp "$HERE/proxy.conf" /etc/nginx/growy-proxy.conf
sed -e "s|__DOMAIN__|$DOMAIN|g" -e "s|__ROOT__|$ROOT|g" -e "s|__ADMIN__|$ADMIN|g" "$HERE/nginx.conf" > /etc/nginx/sites-available/growy
ln -sf /etc/nginx/sites-available/growy /etc/nginx/sites-enabled/growy
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "== 6/6 HTTPS, firewall e cópia diária"
ufw allow OpenSSH >/dev/null; ufw allow 'Nginx Full' >/dev/null; ufw --force enable >/dev/null
certbot --nginx -d "$DOMAIN" -m "$EMAIL" --agree-tos --non-interactive --redirect

install -d -m 700 /var/backups/growy
cat > /etc/cron.daily/growy-backup <<CRON
#!/bin/sh
set -e
umask 077
mysqldump --single-transaction growy_db | gzip > /var/backups/growy/db-\$(date +%F).sql.gz
tar -czf /var/backups/growy/media-\$(date +%F).tar.gz -C "$BACK" media
find /var/backups/growy -type f -mtime +14 -delete
CRON
chmod 755 /etc/cron.daily/growy-backup

echo "== Conta da Growy (escolhe nome e palavra-passe)"
( cd "$BACK" && runuser -u growy -- "$ROOT/venv/bin/python" manage.py createsuperuser )
echo
echo "NO AR: https://$DOMAIN/entrar"
echo "Painel técnico: https://$DOMAIN/$ADMIN  (guarda este endereço)"
