from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

from .config import ROOT_DIR, get_settings
from .models import (
    GenerateResponse,
    HealthResponse,
    PrintSheetRequest,
    SaveResultRequest,
)
from .openai_client import OpenAIArtworkClient
from .prompting import build_generation_prompt
from .storage import (
    create_card_record,
    create_print_sheet,
    ensure_storage,
    get_card,
    list_cards,
    mark_card_ready,
    persist_rendered_card_from_data_url,
    update_card_record,
)


settings = get_settings()
ensure_storage(settings)
artwork_client = OpenAIArtworkClient(settings)

app = FastAPI(title=settings.app_title)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[f"http://{settings.host}:{settings.port}", "http://127.0.0.1:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

frontend_dir = ROOT_DIR / "frontend"
frontend_asset_version = max(
    int((frontend_dir / "index.html").stat().st_mtime),
    int((frontend_dir / "styles.css").stat().st_mtime),
    int((frontend_dir / "app.js").stat().st_mtime),
)
app.mount("/assets", StaticFiles(directory=frontend_dir), name="assets")
app.mount("/app-data", StaticFiles(directory=settings.generated_dir.parent), name="app-data")


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        app_title=settings.app_title,
        openai_configured=artwork_client.configured(),
    )


@app.get("/api/results")
def api_results():
    return {"cards": [card.model_dump(mode="json") for card in list_cards(settings)]}


@app.get("/api/results/{card_id}")
def api_result(card_id: str):
    try:
        card = get_card(settings, card_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return card.model_dump(mode="json")


@app.post("/api/generate", response_model=GenerateResponse)
async def generate(
    monster_name: str = Form(""),
    monster_description: str = Form(...),
    drawing_image: UploadFile = File(...),
):
    description = monster_description.strip()
    if not description:
        raise HTTPException(status_code=400, detail="Please enter a monster description.")

    image_bytes = await drawing_image.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Please import or capture a drawing image.")

    image_mime = drawing_image.content_type or "image/png"
    if not image_mime.startswith("image/"):
        raise HTTPException(status_code=400, detail="The uploaded file must be an image.")

    prompt = build_generation_prompt(monster_name, description)
    record = create_card_record(
        settings,
        monster_name=monster_name,
        monster_description=description,
        prompt=prompt,
        source_image_bytes=image_bytes,
        source_filename=drawing_image.filename or "drawing.png",
        source_mime=image_mime,
    )

    try:
        artwork = artwork_client.generate_artwork(
            prompt=prompt,
            image_bytes=image_bytes,
            image_mime=image_mime,
            image_filename=drawing_image.filename or "drawing.png",
        )
        record = update_card_record(
            settings,
            record.id,
            generated_art_bytes=artwork.image_bytes,
            status="art-generated",
        )
    except Exception as exc:
        record = update_card_record(
            settings,
            record.id,
            error_message=str(exc),
            status="generation-error",
        )
        raise HTTPException(
            status_code=502,
            detail=(
                "Artwork generation failed. Check the backend API key, internet connection, "
                "or OpenAI availability, then try again."
            ),
        ) from exc

    return GenerateResponse(
        result_id=record.id,
        prompt=prompt,
        artwork_url=record.generated_art_path,
        card=record,
    )


@app.post("/api/save-result")
def save_result(payload: SaveResultRequest):
    try:
        if payload.image_data_url:
            record = persist_rendered_card_from_data_url(settings, payload.result_id, payload.image_data_url)
        else:
            record = mark_card_ready(settings, payload.result_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {"card": record.model_dump(mode="json")}


@app.post("/api/print-sheets/render")
def render_print_sheet(payload: PrintSheetRequest):
    sheet = create_print_sheet(settings, payload.slots)
    return {"print_sheet": sheet.model_dump(mode="json")}


@app.get("/")
def root():
    html = (frontend_dir / "index.html").read_text(encoding="utf-8")
    html = html.replace("/assets/styles.css", f"/assets/styles.css?v={frontend_asset_version}")
    html = html.replace("/assets/app.js", f"/assets/app.js?v={frontend_asset_version}")
    return HTMLResponse(content=html)
