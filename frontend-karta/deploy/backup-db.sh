#!/usr/bin/env bash
# Cópia diária da base de dados. Uso: backup-db.sh NOME_DA_BASE
# A palavra-passe fica em /root/.my.cnf (chmod 600), nunca neste ficheiro.
set -euo pipefail
umask 077

DB="${1:?Falta o nome da base de dados}"
DIR="${BACKUP_DIR:-/var/backups/growy}"
KEEP_DAYS=14
FILE="$DIR/$DB-$(date +%F-%H%M).sql.gz"

mkdir -p "$DIR"
trap 'rm -f "$FILE.part"' EXIT
mysqldump --single-transaction --quick --no-tablespaces "$DB" | gzip > "$FILE.part"
gzip -t "$FILE.part"
mv "$FILE.part" "$FILE"
find "$DIR" -name "$DB-*.sql.gz" -mtime +"$KEEP_DAYS" -delete
echo "Cópia feita: $FILE"
