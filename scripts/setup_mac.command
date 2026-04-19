#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"
LOCAL_STATE_DIR="${HOME}/.monster_card_studio"
VENV_DIR="${LOCAL_STATE_DIR}/venv"
PIP_CACHE_DIR="${LOCAL_STATE_DIR}/pip-cache"

PYTHON_BIN=""
if command -v python3.11 >/dev/null 2>&1; then
  PYTHON_BIN="python3.11"
elif command -v python3 >/dev/null 2>&1; then
  PYTHON_BIN="python3"
else
  echo "Python 3 was not found. Install Python 3.11 from python.org first."
  exit 1
fi

echo "Using $PYTHON_BIN"

PYTHON_VERSION="$("$PYTHON_BIN" -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')"
case "$PYTHON_VERSION" in
  3.11|3.12|3.13|3.14)
    ;;
  *)
    echo "This app is tested for Python 3.11 through 3.14. Found $PYTHON_VERSION."
    echo "Install Python 3.11 from python.org on the Mac, then run setup again."
    exit 1
    ;;
esac

if [ "$PYTHON_VERSION" = "3.14" ]; then
  echo "Python 3.14 detected. Proceeding, but if a package install fails, install Python 3.11 and rerun setup."
fi

mkdir -p "$LOCAL_STATE_DIR" "$PIP_CACHE_DIR"

if [ ! -x "$VENV_DIR/bin/python" ] || [ ! -f "$VENV_DIR/bin/activate" ]; then
  echo "Creating fresh virtual environment in $VENV_DIR"
  rm -rf "$VENV_DIR"
  "$PYTHON_BIN" -m venv --copies "$VENV_DIR"
fi

echo "Activating virtual environment"
source "$VENV_DIR/bin/activate"
echo "Upgrading pip"
export PIP_CACHE_DIR
python -m pip install --upgrade pip
echo "Installing Python packages"
python -m pip install -r requirements.txt

echo "Creating app data folders"
mkdir -p app_data/db app_data/generated app_data/logs app_data/print_sheets app_data/uploads

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "Created .env from .env.example. Add your OpenAI API key before generating cards."
fi

echo
echo "Setup complete."
echo "Virtual environment: $VENV_DIR"
echo "Next step:"
echo "  1. Edit .env and add OPENAI_API_KEY"
echo "  2. Run ./scripts/start_monster_card_app.command"
