#!/usr/bin/env bash
# Copia diaria cifrada de la base de datos. Se ejecuta en Hostinger, por cron.
# Solo lee la base de datos. Nada se escribe en disco sin cifrar.
set -euo pipefail
umask 077

BASE="${AGENDA_BACKUP_DIR:-$HOME/agenda-backup}"
ENV_FILE="${AGENDA_ENV_FILE:-$HOME/domains/agenda.danielsoltero.com/hbuilds/config/.env}"
REPO="$BASE/repo"
FILE="$(date -u +%F).sql.gz.cms"

trap 'echo "$(date -u +%FT%TZ) ERROR: la copia ha fallado (línea $LINENO)" >&2' ERR

# Evita dos copias a la vez.
exec 9>"$BASE/.lock"
flock -n 9

# Lee una variable del .env sin ejecutarlo, quitando las comillas si las hay.
env_value() {
  local value
  value="$(sed -n "s/^$1=//p" "$ENV_FILE" | tail -n 1)"
  value="${value%$'\r'}"
  case "$value" in
    \"*\") value="${value#\"}"; value="${value%\"}" ;;
    \'*\') value="${value#\'}"; value="${value%\'}" ;;
  esac
  if [ -z "$value" ]; then echo "Falta $1 en el .env" >&2; return 1; fi
  printf '%s' "$value"
}

DB_HOST="$(env_value DB_HOST)"
DB_PORT="$(env_value DB_PORT)"
DB_NAME="$(env_value DB_NAME)"
DB_USER="$(env_value DB_USER)"
# Por variable y no como argumento, para que no salga en la lista de procesos.
MYSQL_PWD="$(env_value DB_PASSWORD)"
export MYSQL_PWD

export GIT_SSH_COMMAND="ssh -i $BASE/github_deploy -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$BASE/known_hosts"

git -C "$REPO" fetch --quiet origin main
git -C "$REPO" reset --quiet --hard origin/main

TMP="$(mktemp "$BASE/.copia.XXXXXX")"
trap 'rm -f "$TMP"' EXIT

mariadb-dump --no-defaults --host="$DB_HOST" --port="$DB_PORT" --protocol=tcp --user="$DB_USER" \
  --skip-ssl-verify-server-cert --single-transaction --quick --triggers --default-character-set=utf8mb4 "$DB_NAME" |
  gzip -n |
  openssl cms -encrypt -binary -outform DER -aes256 \
    -recip "$BASE/clave-publica.crt" -keyopt ecdh_kdf_md:sha256 -out "$TMP"
unset MYSQL_PWD

mv "$TMP" "$REPO/$FILE"
git -C "$REPO" add -- "$FILE"
git -C "$REPO" -c user.name="agenda-backup" -c user.email="agenda-backup@localhost" \
  commit --quiet -m "Copia $FILE"
git -C "$REPO" push --quiet origin HEAD:main

echo "$(date -u +%FT%TZ) OK: $FILE ($(wc -c <"$REPO/$FILE" | tr -d ' ') bytes)"
