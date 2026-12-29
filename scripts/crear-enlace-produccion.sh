#!/usr/bin/env bash
# Crea en producción un enlace de un solo uso para registrar una passkey.
# Uso: npm run enlace:produccion -- Nombre   (el nombre solo hace falta la primera vez)
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/lib/tunel-produccion.sh
export APP_ORIGIN="https://agenda.danielsoltero.com"
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/crear-enlace.mts "$@"
