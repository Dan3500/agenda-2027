#!/usr/bin/env bash
# Crea en tu Mac la pareja de claves de los backups.
# La privada pasa por el portapapeles a tu gestor de contraseñas: ni se muestra
# ni se guarda en disco. La pública se guarda junto a este script.
set -euo pipefail
umask 077

# El openssl de macOS (LibreSSL) no admite este cifrado. Este llega con mariadb@12.3.
OPENSSL="${OPENSSL_BIN:-/opt/homebrew/opt/openssl@4/bin/openssl}"
[ -x "$OPENSSL" ] || { echo "Falta OpenSSL: brew install openssl@4" >&2; exit 1; }

CERT="$(cd "$(dirname "$0")" && pwd)/clave-publica.crt"
if [ -e "$CERT" ]; then
  echo "Ya existe $CERT. Si la cambias, guarda también la clave antigua:" >&2
  echo "sin ella no podrás abrir las copias anteriores." >&2
  exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
pem() { printf -- '-----BEGIN PRIVATE KEY-----\n%s\n-----END PRIVATE KEY-----\n' "$(printf '%s' "$1" | fold -w 64)"; }

KEY="$("$OPENSSL" genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 | sed '/-----/d' | tr -d '\n')"
"$OPENSSL" req -new -x509 -key <(pem "$KEY") -subj "/CN=agenda-backup" -days 36500 -out "$TMP/cert"

printf '%s' "$KEY" | pbcopy
unset KEY
echo "La clave privada está en el portapapeles."
echo "1. Abre la app Contraseñas y crea la entrada «Clave backups agenda»."
echo "2. Pégala como contraseña y guarda."
echo "3. Cópiala desde la entrada ya guardada, para comprobar que está bien."
printf 'Pégala aquí y pulsa Enter (no se verá): '
IFS= read -rs SAVED
echo

echo "prueba" | "$OPENSSL" cms -encrypt -binary -outform DER -aes256 -out "$TMP/prueba" \
  -recip "$TMP/cert" -keyopt ecdh_kdf_md:sha256
if [ "$("$OPENSSL" cms -decrypt -binary -inform DER -in "$TMP/prueba" -inkey <(pem "$SAVED") 2>/dev/null)" != "prueba" ]; then
  echo "Esa clave no abre las copias. No se ha guardado nada: vuelve a ejecutar el script." >&2
  exit 1
fi

cp "$TMP/cert" "$CERT"
chmod 644 "$CERT"
printf '' | pbcopy
echo "Correcto: la clave guardada funciona. Clave pública en $CERT"
