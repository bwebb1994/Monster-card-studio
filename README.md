# Monster Card Creation Program

This repository now starts the migration from a browser-only handoff tool into a self-contained localhost app for an older Mac running macOS Catalina 10.15.7 with Safari 15.6.1 as the compatibility target.

## Current State Summary

### Existing front end: [`Existing Files/index (19).html`](</w:/Monster Creation API Program/Existing Files/index (19).html>)

What currently works:
- Importing a drawing image into a separate captured image box.
- Starting a webcam and showing the live camera feed in the large drawing area.
- Taking a picture while keeping the live camera visible in the large drawing area.
- Stopping the camera cleanly.
- Separate name and description inputs.
- Separate microphone buttons for name and description.
- Prompt generation with the required sentence about a fantasy trading-card-style image.
- Safari-friendly fallback save flow using separate downloaded `.txt` and image files.

What is still brittle or outdated:
- The page still contains parent handoff instructions instead of direct generation.
- It includes an external JSZip script that is no longer needed in the newer fallback flow.
- The UI text still references Chrome or Edge for best camera support, even though the new target is localhost on Safari.
- `previewPlaceholder` is referenced in JavaScript but there is no matching DOM node. It is harmless now because it is unused, but it shows how easy it is for refactors to drift.
- Folder writing is no longer a real feature. The "Choose Shared Folder" action is now only explanatory text.
- Emoji button labels are mojibaked in the saved file and should be replaced with plain ASCII labels for reliability.

Known Safari-specific workarounds already present:
- The drawing box uses absolute-positioned `video` and `img` elements to avoid split-layout camera rendering.
- The live camera and captured image are intentionally separated into different boxes.
- Placeholder DOM nodes were removed from the drawing and capture regions to prevent ghost slivers.
- Camera controls are overlayed on the live preview instead of participating in the normal box layout.
- Speech recognition keeps a committed base value plus interim text to reduce duplicate appends.
- Saving uses download blobs instead of directory picker APIs.

### Existing print tool: [`Existing Files/YuGiOh Card Print Tool R2.html`](</w:/Monster Creation API Program/Existing Files/YuGiOh Card Print Tool R2.html>)

What already exists:
- Letter page sizing with a 3x3 grid.
- Correct Yu-Gi-Oh card dimensions: `2.25in x 3.25in`.
- Slot picker for nine positions.
- Preview and print flow.
- Optional fit mode for image fill vs contain.

What needs to change for the new app:
- It is currently a separate tool.
- It only handles one pasted image duplicated across selected slots.
- It still uses a visible placeholder element in the single-card preview.
- It is not connected to a saved card library from the main app.

## Architecture Choice

I am recommending **Option B** as the primary architecture:
- Ask OpenAI for polished portrait artwork based on the child's drawing and description.
- Render the final card layout locally in the app with consistent dimensions and repeatable print output.

Reason:
- The print-sheet requirement makes exact card sizing more important than letting the model invent the whole card layout.
- Local rendering gives stable name placement, description layout, and a repeatable card asset for 3x3 sheets.
- It also reduces the chance of unreadable model-generated text inside the printed card.

For this first scaffold, the app already begins that path:
- the backend builds the generation prompt and calls OpenAI using the drawing plus child text
- the frontend renders a consistent card image locally on a canvas
- the backend stores generated artwork, saved final cards, and print-sheet manifests

## Proposed Project Structure

```text
backend/
  app/
    __init__.py
    config.py
    main.py
    models.py
    openai_client.py
    prompting.py
    storage.py
frontend/
  index.html
  styles.css
  app.js
scripts/
  setup_mac.command
  start_monster_card_app.command
app_data/
  db/
  generated/
  logs/
  print_sheets/
  uploads/
Existing Files/
README.md
requirements.txt
.env.example
```

## Reuse vs Rewrite

Reuse directly:
- Safari-safe camera box structure and visibility logic.
- Separate captured image box behavior.
- The speech-recognition pattern that separates committed and interim text.
- The core child prompt rules.
- The print-sheet size constants and 3x3 placement math.

Rewrite or refactor:
- Parent-oriented save workflow.
- Folder picker language and shared-folder UI.
- Placeholder-dependent print preview pieces.
- Standalone print tool shell.
- Browser-only artifact handoff flow.
- Any UI strings that imply external ChatGPT manual steps.

## How the Print Sheet Is Merged

The new app includes a first-class print-sheet view that:
- loads saved rendered card images from the local results library
- lets the user assign saved cards into any of the 9 sheet slots
- previews the exact Letter layout in-browser
- prints the sheet from the same localhost app

This replaces the old "paste one image and duplicate it" workflow with a saved-card library workflow.

## Catalina and Safari Compatibility Notes

- `localhost` is the default delivery path because camera and microphone permissions are more dependable there than from raw `file://` pages.
- The backend binds to `127.0.0.1` only.
- The frontend avoids directory picker APIs and depends on ordinary downloads plus server-managed storage.
- Camera preview keeps live video isolated in the large drawing box.
- The UI removes placeholder elements from media boxes to avoid Safari slivers.
- Browser caching confusion is reduced because the app is served by the local backend instead of opening loose files directly.

## Python Recommendation for macOS Catalina

Recommendation:
- Use Python `3.11.x` for the first deployment on the old Mac.

Why:
- It is a conservative choice for third-party package compatibility on older machines.
- Official Python.org macOS installers continue to support Catalina-class systems, and current Python.org macOS guidance indicates modern installers support macOS 10.15 Catalina and later.

Sources:
- Python macOS docs: https://docs.python.org/3.11/using/mac.html
- Python macOS release listings: https://www.python.org/downloads/macos/

Inference:
- Even though newer installers may also work on Catalina, `3.11.x` is the lower-risk starting point for this app because the dependency stack here is small and well-supported on 3.11.

## Setup on the Kids' Mac

### 1. Install Python

- Install Python `3.11.x` from Python.org on the Mac.
- Confirm it is available as `python3` or `python3.11`.

### 2. Create the virtual environment

Run:

```bash
cd /path/to/Monster\ Card\ Creation\ Program
./scripts/setup_mac.command
```

This script:
- creates `.venv`
- installs Python dependencies
- creates app data folders
- copies `.env.example` to `.env` if needed

### 3. Configure the OpenAI API key

Edit `.env` and set:

```bash
OPENAI_API_KEY=sk-...
```

Security rules:
- Never place the API key in `frontend/app.js`, `frontend/index.html`, or any other browser-served file.
- Keep `.env` local to the Mac.
- Do not print the key in logs.

### 4. Start the app

Run:

```bash
./scripts/start_monster_card_app.command
```

This starts the FastAPI server on `http://127.0.0.1:8000` and opens the browser automatically.

### 5. Camera and microphone permissions on Catalina

- Open the app through `http://127.0.0.1:8000`.
- In Safari, allow camera and microphone access when prompted.
- If permissions were denied earlier, check:
  - `System Preferences -> Security & Privacy -> Camera`
  - `System Preferences -> Security & Privacy -> Microphone`
- Also review Safari website permissions if needed after loading the localhost site.

## Restart Process for a Parent

- Double-click `scripts/start_monster_card_app.command`.
- If the browser says the page cannot be opened, reopen the script or check the Terminal window for a clear startup error.
- If dependencies were never installed, run `scripts/setup_mac.command` once first.

## Migration Plan

1. Preserve the proven Safari camera and microphone UX from the existing HTML.
2. Move prompt building, generation, saving, and stored results into a localhost backend.
3. Replace manual `.txt + image` parent handoff with direct OpenAI generation.
4. Render final printable card assets locally for consistent dimensions.
5. Merge the print-sheet tool into the saved-card workflow.
6. Keep separate-file fallback exports available only as a backup, not the main path.

## Scaffold Status

This scaffold now includes:
- FastAPI localhost backend
- child-facing frontend served by the backend
- storage folders for uploads, generated artwork, final cards, and print sheets
- health, generate, save-result, result listing, and print-sheet endpoints
- local launch scripts for the older Mac

OpenAI integration has been started conservatively:
- backend-only key handling
- prompt builder with the required sentence
- image-plus-text request path
- graceful failure if the key is missing or generation is unavailable

The next implementation pass should focus on:
- testing the camera and speech flow in actual Safari 15.6.1 on Catalina
- refining the local card renderer visuals
- validating the OpenAI image request format end-to-end on the target Mac
- adding lightweight automated tests for prompt and storage behavior
