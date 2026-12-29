#!/usr/bin/env bash
# Migra la base de datos de producción desde el Mac: enseña lo pendiente, pide
# confirmación, hace un backup y aplica las migraciones por un túnel SSH.
set -euo pipefail
cd "$(dirname "$0")/.."

source scripts/lib/tunel-produccion.sh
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
