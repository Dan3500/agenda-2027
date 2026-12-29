# Se carga con `source`. Abre un túnel SSH a la base de datos de producción y
# exporta DATABASE_URL. La contraseña se lee del servidor y solo existe en
# memoria mientras dura el script.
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
