#!/usr/bin/env bash
# Carga en producción las metas y los hábitos de 2027. Si ya hay metas, no cambia nada.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/lib/tunel-produccion.sh
echo "== PRODUCCIÓN =="
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/datos-iniciales.mts
