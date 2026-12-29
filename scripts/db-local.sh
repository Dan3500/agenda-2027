#!/usr/bin/env bash
# MariaDB local de desarrollo, aislada de cualquier otro MySQL del equipo:
# datos en .mariadb/, puerto 3316 y solo accesible desde este Mac.
set -euo pipefail

BASE="${MARIADB_HOME:-/opt/homebrew/opt/mariadb@12.3}"
DIR="$(cd "$(dirname "$0")/.." && pwd)/.mariadb"
SOCKET="$DIR/s.sock"

running() { "$BASE/bin/mariadb-admin" --no-defaults -S "$SOCKET" ping >/dev/null 2>&1; }

start() {
  if ! running; then launch; fi
  create_databases
  echo "MariaDB local en 127.0.0.1:3316."
}

launch() {
  if [ ! -x "$BASE/bin/mariadbd" ]; then
    echo "Falta MariaDB 12.3. Instálala sin tocar otros MySQL:" >&2
    echo "  brew install --skip-post-install --skip-link mariadb@12.3" >&2
    exit 1
  fi
  if [ ! -d "$DIR/data/mysql" ]; then
    mkdir -p "$DIR"
    "$BASE/bin/mariadb-install-db" --no-defaults --basedir="$BASE" --datadir="$DIR/data" \
      --auth-root-authentication-method=socket --auth-root-socket-user="$(id -un)" \
      --skip-test-db >"$DIR/install.log" 2>&1
  fi
  nohup "$BASE/bin/mariadbd" --no-defaults --basedir="$BASE" --datadir="$DIR/data" \
    --socket="$SOCKET" --pid-file="$DIR/mariadb.pid" --port=3316 --bind-address=127.0.0.1 \
    --character-set-server=utf8mb4 >"$DIR/mariadb.log" 2>&1 </dev/null &
  for _ in $(seq 60); do running && break; sleep 0.25; done
  running || { echo "No ha arrancado. Mira $DIR/mariadb.log" >&2; exit 1; }
}

create_databases() {
  # Contraseña sin valor: este servidor solo escucha en 127.0.0.1.
  "$BASE/bin/mariadb" --no-defaults -S "$SOCKET" -u "$(id -un)" <<'SQL'
CREATE DATABASE IF NOT EXISTS agenda;
CREATE DATABASE IF NOT EXISTS agenda_test;
CREATE DATABASE IF NOT EXISTS agenda_e2e_test;
CREATE USER IF NOT EXISTS 'agenda'@'localhost' IDENTIFIED BY 'agenda';
GRANT ALL ON agenda.* TO 'agenda'@'localhost';
GRANT ALL ON agenda_test.* TO 'agenda'@'localhost';
GRANT ALL ON agenda_e2e_test.* TO 'agenda'@'localhost';
SQL
}

stop() {
  if ! running; then echo "MariaDB local no está en marcha."; return; fi
  "$BASE/bin/mariadb-admin" --no-defaults -S "$SOCKET" -u "$(id -un)" shutdown
  echo "MariaDB local parada."
}

case "${1:-}" in
  start) start ;;
  stop) stop ;;
  *) echo "Uso: $0 start|stop" >&2; exit 2 ;;
esac
