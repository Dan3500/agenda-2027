#!/usr/bin/env bash
# Migra la base de datos de producción desde el Mac: enseña lo pendiente, pide
# confirmación, hace un backup y aplica las migraciones por un túnel SSH.
# La contraseña se lee del servidor y solo existe en memoria mientras dura.
set -euo pipefail
cd "$(dirname "$0")/.."

ENV_FILE='domains/agenda.danielsoltero.com/hbuilds/config/.env'
SOCKET="$(mktemp -d)/tunel"

ssh -n -f -N -M -S "$SOCKET" -o ExitOnForwardFailure=yes -L 127.0.0.1:3307:127.0.0.1:3306 agenda
trap 'ssh -S "$SOCKET" -O exit agenda 2>/dev/null; rm -rf "$(dirname "$SOCKET")"' EXIT

url="$(ssh -n -S "$SOCKET" agenda "sed -n 's/^DATABASE_URL=//p' $ENV_FILE | tail -n 1" | tr -d "\"'\r")"
DATABASE_URL="${url/@127.0.0.1:3306\//@127.0.0.1:3307/}"
if [ "$DATABASE_URL" = "$url" ]; then
  echo "DATABASE_URL de producción no apunta a 127.0.0.1:3306. No se ha cambiado nada." >&2
  exit 1
fi
export DATABASE_URL
migrate() { node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/migrate.mts "$@"; }

echo "== PRODUCCIÓN =="
pending="$(migrate --pendientes)"
echo "$pending"
case "$pending" in *Pendientes:*) ;; *) exit 0 ;; esac
if [ "${1:-}" = "--pendientes" ]; then exit 0; fi

printf 'Escribe "migrar" para hacer un backup y aplicarlas: '
IFS= read -r answer
if [ "$answer" != "migrar" ]; then echo "Cancelado. No se ha cambiado nada."; exit 1; fi

ssh -n -S "$SOCKET" agenda '/bin/bash ~/agenda-backup/backup.sh'
migrate
