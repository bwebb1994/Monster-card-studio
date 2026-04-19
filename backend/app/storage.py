from __future__ import annotations

import base64
import json
import mimetypes
from datetime import datetime
from pathlib import Path
from typing import Optional
from uuid import uuid4

from .config import Settings
from .models import CardRecord, PrintSheetRecord


def ensure_storage(settings: Settings) -> None:
    for directory in (
        settings.uploads_dir,
        settings.generated_dir,
        settings.print_sheets_dir,
        settings.logs_dir,
        settings.db_dir,
    ):
        directory.mkdir(parents=True, exist_ok=True)

    if not settings.cards_db_path.exists():
        settings.cards_db_path.write_text("[]", encoding="utf-8")
    if not settings.sheets_db_path.exists():
        settings.sheets_db_path.write_text("[]", encoding="utf-8")


def _load_json_records(path: Path) -> list[dict]:
    if not path.exists():
        return []
    text = path.read_text(encoding="utf-8").strip()
    if not text:
        return []
    return json.loads(text)


def _save_json_records(path: Path, records: list[dict]) -> None:
    path.write_text(json.dumps(records, indent=2), encoding="utf-8")


def _public_path(path: Path, settings: Settings) -> str:
    relative = path.relative_to(settings.generated_dir.parent).as_posix()
    return f"/app-data/{relative}"


def create_card_record(
    settings: Settings,
    *,
    monster_name: str,
    monster_description: str,
    prompt: str,
    source_image_bytes: bytes,
    source_filename: str,
    source_mime: str,
) -> CardRecord:
    card_id = uuid4().hex
    extension = Path(source_filename).suffix.lower() or mimetypes.guess_extension(source_mime) or ".png"
    source_path = settings.uploads_dir / f"{card_id}{extension}"
    source_path.write_bytes(source_image_bytes)

    record = CardRecord(
        id=card_id,
        created_at=datetime.utcnow(),
        monster_name=monster_name.strip(),
        monster_description=monster_description.strip(),
        prompt=prompt,
        source_image_path=_public_path(source_path, settings),
        source_image_mime=source_mime,
        status="uploaded",
    )

    records = _load_json_records(settings.cards_db_path)
    records.append(record.model_dump(mode="json"))
    _save_json_records(settings.cards_db_path, records)
    return record


def update_card_record(
    settings: Settings,
    card_id: str,
    *,
    generated_art_bytes: Optional[bytes] = None,
    rendered_card_bytes: Optional[bytes] = None,
    error_message: Optional[str] = None,
    status: Optional[str] = None,
) -> CardRecord:
    records = _load_json_records(settings.cards_db_path)
    updated: Optional[dict] = None

    for record in records:
        if record["id"] != card_id:
            continue

        if generated_art_bytes is not None:
            art_path = settings.generated_dir / f"{card_id}_art.png"
            art_path.write_bytes(generated_art_bytes)
            public_art_path = _public_path(art_path, settings)
            record["generated_art_path"] = public_art_path
            if not record.get("rendered_card_path"):
                record["rendered_card_path"] = public_art_path

        if rendered_card_bytes is not None:
            rendered_path = settings.generated_dir / f"{card_id}_card.png"
            rendered_path.write_bytes(rendered_card_bytes)
            record["rendered_card_path"] = _public_path(rendered_path, settings)

        if error_message is not None:
            record["error_message"] = error_message

        if status is not None:
            record["status"] = status

        updated = record
        break

    if updated is None:
        raise KeyError(f"Card record not found: {card_id}")

    _save_json_records(settings.cards_db_path, records)
    return CardRecord.model_validate(updated)


def list_cards(settings: Settings) -> list[CardRecord]:
    records = _load_json_records(settings.cards_db_path)
    parsed = [CardRecord.model_validate(item) for item in records]
    return sorted(parsed, key=lambda item: item.created_at, reverse=True)


def get_card(settings: Settings, card_id: str) -> CardRecord:
    for record in list_cards(settings):
        if record.id == card_id:
            return record
    raise KeyError(f"Card record not found: {card_id}")


def persist_rendered_card_from_data_url(settings: Settings, card_id: str, data_url: str) -> CardRecord:
    prefix = "base64,"
    if prefix not in data_url:
        raise ValueError("Expected a base64 data URL for the rendered card image.")
    encoded = data_url.split(prefix, 1)[1]
    rendered_bytes = base64.b64decode(encoded)
    return update_card_record(settings, card_id, rendered_card_bytes=rendered_bytes, status="ready")


def mark_card_ready(settings: Settings, card_id: str) -> CardRecord:
    return update_card_record(settings, card_id, status="ready")


def create_print_sheet(settings: Settings, slots: list[Optional[str]]) -> PrintSheetRecord:
    record = PrintSheetRecord(
        id=uuid4().hex,
        created_at=datetime.utcnow(),
        slots=slots,
    )
    records = _load_json_records(settings.sheets_db_path)
    records.append(record.model_dump(mode="json"))
    _save_json_records(settings.sheets_db_path, records)
    return record
