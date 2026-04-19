from __future__ import annotations

import base64
import io
from dataclasses import dataclass

from .config import Settings

try:
    from openai import OpenAI
except ImportError:  # pragma: no cover - handled at runtime
    OpenAI = None


@dataclass
class GeneratedArtwork:
    image_bytes: bytes
    mime_type: str
    summary: str = ""


class OpenAIArtworkClient:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def configured(self) -> bool:
        return bool(self._settings.openai_api_key and OpenAI is not None)

    def generate_artwork(
        self,
        *,
        prompt: str,
        image_bytes: bytes,
        image_mime: str,
        image_filename: str = "drawing.png",
    ) -> GeneratedArtwork:
        if OpenAI is None:
            raise RuntimeError("The openai package is not installed in this environment.")
        if not self._settings.openai_api_key:
            raise RuntimeError("OPENAI_API_KEY is not configured on the backend.")

        client = OpenAI(api_key=self._settings.openai_api_key)
        upload = io.BytesIO(image_bytes)
        upload.name = _normalize_image_filename(image_filename, image_mime)

        response = client.images.edit(
            model=self._settings.openai_image_model,
            image=upload,
            prompt=prompt,
            size="1024x1536",
            quality="medium",
            background="opaque",
            output_format="png",
            input_fidelity="high",
        )

        encoded_image = None
        data_items = getattr(response, "data", None) or []
        if data_items:
            encoded_image = getattr(data_items[0], "b64_json", None)

        if not encoded_image:
            raise RuntimeError("OpenAI did not return an image payload.")

        return GeneratedArtwork(
            image_bytes=base64.b64decode(encoded_image),
            mime_type="image/png",
            summary="",
        )


def _normalize_image_filename(filename: str, image_mime: str) -> str:
    if "." in filename and filename.rsplit(".", 1)[1]:
        return filename

    extension_map = {
        "image/jpeg": ".jpg",
        "image/jpg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
    }
    extension = extension_map.get(image_mime.lower(), ".png")
    stem = filename.rsplit(".", 1)[0] if filename else "drawing"
    return f"{stem}{extension}"
