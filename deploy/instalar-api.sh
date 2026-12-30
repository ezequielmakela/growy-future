#!/usr/bin/env bash
# Instala (ou actualiza) só a API num VPS Ubuntu 24.04. O site fica na Vercel.
# Como root, com o projecto em /srv/growy:
#   bash /srv/growy/deploy/instalar-api.sh api.growygrowth.com app.growygrowth.com teu@email.com
# Para actualizar:  git -C /srv/growy pull   e correr outra vez.
set -euo pipefail
[ $# -eq 3 ] || { echo "Uso: $0 DOMINIO_API DOMINIO_SITE EMAIL"; exit 1; }
[ "$(id -u)" = 0 ] || { echo "Corre como root."; exit 1; }
API=$1; APP=$2; EMAIL=$3
ROOT=$(cd "$(dirname "$0")/.." && pwd)
BACK=$ROOT/growy-os/backend
case $ROOT in /root*) echo "Põe o projecto em /srv/growy, não em /root."; exit 1;; esac
[ -f "$BACK/requirements.txt" ] || { echo "Falta $BACK/requirements.txt"; exit 1; }
ls "$BACK"/karta/migrations/0*.py >/dev/null 2>&1 || { echo "Faltam as migrações no git."; exit 1; }
getent hosts "$API" >/dev/null || { echo "O DNS de $API ainda não aponta para este servidor."; exit 1; }

echo "== 1/5 Pacotes"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq python3-venv python3-dev build-essential pkg-config libmariadb-dev mariadb-server nginx certbot python3-certbot-nginx curl ufw openssl
id growy >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin growy

echo "== 2/5 Base de dados e .env"
systemctl enable --now mariadb
if [ ! -f "$BACK/.env" ]; then
  PASS=$(openssl rand -hex 24)
  mysql -e "CREATE DATABASE IF NOT EXISTS growy_db CHARACTER SET utf8mb4;
            CREATE USER IF NOT EXISTS 'growy'@'localhost' IDENTIFIED BY '$PASS';
            ALTER USER 'growy'@'localhost' IDENTIFIED BY '$PASS';
            GRANT ALL ON growy_db.* TO 'growy'@'localhost'; FLUSH PRIVILEGES;"
  ( umask 077; cat > "$BACK/.env" <<ENV
DJANGO_SECRET_KEY=$(openssl rand -hex 48)
DJANGO_DEBUG=0
DJANGO_ALLOWED_HOSTS=$API
FRONTEND_ORIGINS=https://$APP
DJANGO_ADMIN_PATH=gestao-$(openssl rand -hex 4)/
COOKIE_DOMAIN=
NINJA_NUM_PROXIES=1
DB_NAME=growy_db
DB_USER=growy
DB_PASSWORD=$PASS
DB_HOST=localhost
DB_PORT=3306
ENV
  )
fi
ADMIN=$(grep '^DJANGO_ADMIN_PATH=' "$BACK/.env" | cut -d= -f2)

echo "== 3/5 Django"
[ -d "$ROOT/venv" ] || python3 -m venv "$ROOT/venv"
"$ROOT/venv/bin/pip" install -q -r "$BACK/requirements.txt" gunicorn
mkdir -p "$BACK/media" "$BACK/static"
( cd "$BACK" && "$ROOT/venv/bin/python" manage.py migrate --noinput \
  && "$ROOT/venv/bin/python" manage.py collectstatic --noinput -v0 \
  && "$ROOT/venv/bin/python" manage.py seed_demo )
chown -R growy:growy "$BACK"
chmod 755 "$ROOT"; chmod 640 "$BACK/.env"

echo "== 4/5 Serviço e Nginx"
cat > /etc/systemd/system/growy-api.service <<UNIT
[Unit]
Description=Growy API
After=network.target mariadb.service

[Service]
User=growy
WorkingDirectory=$BACK
ExecStart=$ROOT/venv/bin/gunicorn core.wsgi:application --bind 127.0.0.1:8000 --workers 1 --threads 8
Restart=always
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable growy-api >/dev/null 2>&1
systemctl restart growy-api

cat > /etc/nginx/sites-available/growy-api <<NGINX
server {
    listen 80;
    server_name $API;
    client_max_body_size 8m;
    server_tokens off;

    location /static/ { alias $BACK/static/; expires 7d; }
    location /media/  { alias $BACK/media/; expires 7d; add_header X-Content-Type-Options nosniff; }
    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
NGINX
ln -sf /etc/nginx/sites-available/growy-api /etc/nginx/sites-enabled/growy-api
nginx -t && systemctl reload nginx

echo "== 5/5 HTTPS, firewall e cópia diária"
ufw allow OpenSSH >/dev/null; ufw allow 'Nginx Full' >/dev/null; ufw --force enable >/dev/null
certbot --nginx -d "$API" -m "$EMAIL" --agree-tos --non-interactive --redirect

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

echo
curl -fsS "https://$API/api/saude" && echo "  <- API no ar"
echo "Painel técnico: https://$API/$ADMIN  (guarda este endereço)"
echo "Agora cria os acessos:"
echo "  cd $BACK && $ROOT/venv/bin/python manage.py acessos ezequiel marco gabriel"
