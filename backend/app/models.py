from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    app_title: str
    openai_configured: bool


class CardRecord(BaseModel):
    id: str
    created_at: datetime
    monster_name: str = ""
    monster_description: str
    prompt: str
    source_image_path: str
    source_image_mime: str
    generated_art_path: Optional[str] = None
    rendered_card_path: Optional[str] = None
    status: str = "draft"
    error_message: Optional[str] = None


class GenerateResponse(BaseModel):
    result_id: str
    prompt: str
    artwork_url: Optional[str] = None
    card: CardRecord


class SaveResultRequest(BaseModel):
    result_id: str
    image_data_url: Optional[str] = None


class PrintSheetRequest(BaseModel):
    slots: list[Optional[str]] = Field(min_length=9, max_length=9)


class PrintSheetRecord(BaseModel):
    id: str
    created_at: datetime
    slots: list[Optional[str]]
