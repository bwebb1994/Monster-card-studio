# Mac Handoff

Use this file when opening the project on the kids' Mac in a new Codex session.

## What This Project Is

This is the **Monster Card Creation Program** rebuild.

Goal:
- turn the earlier browser-only prompt handoff tool into a **self-contained local localhost app**
- keep the child-safe Safari-compatible front end
- keep the OpenAI API key on the backend only
- generate monster artwork directly from the child's drawing plus typed/spoken description
- support save, preview, print, and a built-in 3x3 Yu-Gi-Oh-sized print sheet

Hard compatibility target:
- macOS Catalina 10.15.7
- Safari 15.6.1

## What Was Already Done

The Windows-side scaffold is already in place.

Important files:
- [README.md](</\\?\UNC\10.0.1.2\documents\Monsters\Monster Creation API Program\README.md>)
- [backend/app/main.py](</\\?\UNC\10.0.1.2\documents\Monsters\Monster Creation API Program\backend\app\main.py>)
- [backend/app/openai_client.py](</\\?\UNC\10.0.1.2\documents\Monsters\Monster Creation API Program\backend\app\openai_client.py>)
- [backend/app/prompting.py](</\\?\UNC\10.0.1.2\documents\Monsters\Monster Creation API Program\backend\app\prompting.py>)
- [frontend/index.html](</\\?\UNC\10.0.1.2\documents\Monsters\Monster Creation API Program\frontend\index.html>)
- [frontend/app.js](</\\?\UNC\10.0.1.2\documents\Monsters\Monster Creation API Program\frontend\app.js>)
- [frontend/styles.css](</\\?\UNC\10.0.1.2\documents\Monsters\Monster Creation API Program\frontend\styles.css>)
- [scripts/setup_mac.command](</\\?\UNC\10.0.1.2\documents\Monsters\Monster Creation API Program\scripts\setup_mac.command>)
- [scripts/start_monster_card_app.command](</\\?\UNC\10.0.1.2\documents\Monsters\Monster Creation API Program\scripts\start_monster_card_app.command>)

Existing source-reference files:
- [Existing Files/index (19).html](</\\?\UNC\10.0.1.2\documents\Monsters\Monster Creation API Program\Existing Files\index (19).html>)
- [Existing Files/YuGiOh Card Print Tool R2.html](</\\?\UNC\10.0.1.2\documents\Monsters\Monster Creation API Program\Existing Files\YuGiOh Card Print Tool R2.html>)

## Architecture Direction

Current direction is:
- FastAPI backend on `127.0.0.1`
- frontend served by backend on localhost
- backend stores uploads, generated art, rendered cards, and print-sheet layouts under `app_data/`
- OpenAI API key stays in `.env` on the Mac only
- backend calls OpenAI with the child's drawing plus the generated prompt
- frontend renders the final card layout locally for consistent print sizing

Why this direction:
- print precision matters
- local rendering is more repeatable than asking the model to generate the full final card layout with text

## Safari/Catalina Rules To Preserve

Do not break these:
- keep the large Drawing box dedicated to live camera
- keep captured/imported image only in the smaller Captured / Selected Image box
- do not reintroduce placeholder DOM elements inside those image regions
- preserve the Safari-safe absolute-position camera layout pattern
- do not move the API key into frontend code
- do not rely on browser folder-picker or writable-directory APIs
- keep browser communication limited to localhost backend endpoints

## Current Status

Implemented:
- project scaffold
- backend routes
- frontend shell
- local save/library flow
- initial print-sheet integration
- backend-side OpenAI integration scaffold
- setup and launch scripts for Mac

Not yet proven on the real Mac:
- Safari 15.6.1 camera behavior
- Safari speech-recognition behavior
- full localhost launch flow on Catalina
- real OpenAI generation on the target machine
- print accuracy from Safari on the target printer path

## First Things To Do On The Mac

1. Open this project as the workspace root.
2. Read `README.md`.
3. Inspect `backend/`, `frontend/`, `scripts/`, and `Existing Files/`.
4. Verify Python 3.11 is installed on the Mac.
5. Run `./scripts/setup_mac.command`.
6. Put the OpenAI API key into `.env`.
7. Run `./scripts/start_monster_card_app.command`.
8. Test in Safari on `http://127.0.0.1:8000`.

## Recommended Prompt For A New Codex Session On The Mac

Paste this at the start of the new session:

```text
This is the same Monster Card Creation Program project. Read README.md and MAC_HANDOFF.md first, then inspect backend/, frontend/, scripts/, and Existing Files/. Continue from the existing localhost scaffold and help me test and finish this on the kids' Mac. Safari 15.6.1 on macOS Catalina 10.15.7 is the hard target.
```

## Main Testing Checklist On The Mac

- app starts from the `.command` launcher
- browser opens to localhost
- `/health` works
- camera permission prompt appears and succeeds in Safari
- live camera fully fills the large Drawing area
- capture lands only in the smaller image box
- imported images land only in the smaller image box
- no ghost slivers or placeholder artifacts appear
- mic buttons behave as start/stop
- speech does not duplicate text repeatedly
- generate request reaches backend
- OpenAI errors are readable if key/network/model issues happen
- result preview renders
- saved cards appear in library
- print-sheet slot assignment works
- Letter 3x3 print preview remains correctly sized

## If The New Mac Session Needs A Short Summary

This repo began as a Safari-sensitive browser tool for exporting `.txt + image` files for a parent to move into ChatGPT manually. It is now being converted into a local-only localhost application with a backend that owns the OpenAI API key and returns generated results directly to the child-facing app. The most important engineering constraint is preserving the working Safari camera/mic behavior while moving generation, storage, and print-sheet logic into the local app.
