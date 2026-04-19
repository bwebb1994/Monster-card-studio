#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"
LOCAL_STATE_DIR="${HOME}/.monster_card_studio"
VENV_DIR="${LOCAL_STATE_DIR}/venv"

if [ ! -x "$VENV_DIR/bin/python" ] || [ ! -f "$VENV_DIR/bin/activate" ]; then
  echo "The virtual environment does not exist yet."
  echo "Run ./scripts/setup_mac.command first."
  exit 1
fi

source "$VENV_DIR/bin/activate"
mkdir -p app_data/logs

HOST="${MONSTER_CARD_HOST:-127.0.0.1}"
PORT="${MONSTER_CARD_PORT:-8000}"
LOG_FILE="app_data/logs/server.log"

python -m uvicorn backend.app.main:app --host "$HOST" --port "$PORT" >>"$LOG_FILE" 2>&1 &
SERVER_PID=$!

cleanup() {
  if kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    kill "$SERVER_PID"
  fi
}

trap cleanup EXIT

for _ in $(seq 1 20); do
  if ! kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    echo "The local server stopped before it became ready."
    echo "Recent log output:"
    tail -n 40 "$LOG_FILE"
    exit 1
  fi

  if python -c 'import sys, urllib.request; url = f"http://{sys.argv[1]}:{sys.argv[2]}/health"; urllib.request.urlopen(url, timeout=1)' "$HOST" "$PORT" >/dev/null 2>&1; then
    break
  fi

  sleep 1
done

if ! python -c 'import sys, urllib.request; url = f"http://{sys.argv[1]}:{sys.argv[2]}/health"; urllib.request.urlopen(url, timeout=1)' "$HOST" "$PORT" >/dev/null 2>&1; then
  echo "The local server did not pass the /health check in time."
  echo "Recent log output:"
  tail -n 40 "$LOG_FILE"
  exit 1
fi

open "http://$HOST:$PORT/"

echo "Monster Card Studio is running at http://$HOST:$PORT/"
echo "Leave this Terminal window open while the kids use the app."
echo "Server log: $LOG_FILE"

wait "$SERVER_PID"
