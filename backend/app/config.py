from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


ROOT_DIR = Path(__file__).resolve().parents[2]
APP_DATA_DIR = ROOT_DIR / "app_data"


@dataclass(frozen=True)
class Settings:
    app_title: str
    host: str
    port: int
    openai_api_key: str
    openai_image_model: str
    uploads_dir: Path
    generated_dir: Path
    print_sheets_dir: Path
    logs_dir: Path
    db_dir: Path
    cards_db_path: Path
    sheets_db_path: Path


def _load_dotenv() -> None:
    env_path = ROOT_DIR / ".env"
    if not env_path.exists():
        return

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())


def get_settings() -> Settings:
    _load_dotenv()

    uploads_dir = APP_DATA_DIR / "uploads"
    generated_dir = APP_DATA_DIR / "generated"
    print_sheets_dir = APP_DATA_DIR / "print_sheets"
    logs_dir = APP_DATA_DIR / "logs"
    db_dir = APP_DATA_DIR / "db"

    return Settings(
        app_title=os.getenv("MONSTER_CARD_APP_TITLE", "Monster Card Studio"),
        host=os.getenv("MONSTER_CARD_HOST", "127.0.0.1"),
        port=int(os.getenv("MONSTER_CARD_PORT", "8000")),
        openai_api_key=os.getenv("OPENAI_API_KEY", ""),
        openai_image_model=os.getenv("OPENAI_IMAGE_MODEL", "gpt-image-1.5"),
        uploads_dir=uploads_dir,
        generated_dir=generated_dir,
        print_sheets_dir=print_sheets_dir,
        logs_dir=logs_dir,
        db_dir=db_dir,
        cards_db_path=db_dir / "cards.json",
        sheets_db_path=db_dir / "print_sheets.json",
    )
