#!/usr/bin/env bash
# Descarga una copia y la restaura en la MariaDB LOCAL, en la base agenda_restore.
# Nunca toca producción. Uso: scripts/backup/restaurar.sh [AAAA-MM-DD]
set -euo pipefail
umask 077

# El openssl de macOS (LibreSSL) no admite este cifrado. Este llega con mariadb@12.3.
OPENSSL="${OPENSSL_BIN:-/opt/homebrew/opt/openssl@4/bin/openssl}"
[ -x "$OPENSSL" ] || { echo "Falta OpenSSL: brew install openssl@4" >&2; exit 1; }

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BASE="${MARIADB_HOME:-/opt/homebrew/opt/mariadb@12.3}"
REPO="${AGENDA_BACKUP_REPO:-Dan3500/agenda-backups}"
DAY="${1:-}"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
pem() { printf -- '-----BEGIN PRIVATE KEY-----\n%s\n-----END PRIVATE KEY-----\n' "$(printf '%s' "$1" | fold -w 64)"; }

if [ -z "$DAY" ]; then
  DAY="$(gh api "repos/$REPO/contents" --jq '[.[].name | select(endswith(".sql.gz.cms"))] | max // ""')"
  DAY="${DAY%.sql.gz.cms}"
fi
case "$DAY" in
  [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]) ;;
  *) echo "No hay copias, o la fecha no tiene el formato AAAA-MM-DD." >&2; exit 1 ;;
esac

echo "Descargando la copia del ${DAY}..."
gh api "repos/$REPO/contents/$DAY.sql.gz.cms" -H "Accept: application/vnd.github.raw" >"$TMP/copia"

printf 'Pega la clave de «Clave backups agenda» y pulsa Enter (no se verá): '
IFS= read -rs KEY
echo

"$ROOT/scripts/db-local.sh" start
sql() { "$BASE/bin/mariadb" --no-defaults -S "$ROOT/.mariadb/s.sock" -u "$(id -un)" "$@"; }

# Primero se comprueba que se abre entera; solo entonces se restaura.
decrypt() { "$OPENSSL" cms -decrypt -binary -inform DER -in "$TMP/copia" -inkey <(pem "$KEY") | gunzip; }
if ! decrypt 2>/dev/null | tail -n 1 | grep -q '^-- Dump completed'; then
  echo "No se puede abrir la copia: clave incorrecta o archivo incompleto." >&2
  exit 1
fi

sql -e "DROP DATABASE IF EXISTS agenda_restore; CREATE DATABASE agenda_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
decrypt | sql agenda_restore

echo "Restaurada en la base local agenda_restore. Filas por tabla:"
sql -N -e "SELECT table_name FROM information_schema.tables WHERE table_schema='agenda_restore' ORDER BY 1" |
  while IFS= read -r table; do
    printf '  %s: %s\n' "$table" "$(sql -N -e "SELECT COUNT(*) FROM agenda_restore.\`$table\`" </dev/null)"
  done
