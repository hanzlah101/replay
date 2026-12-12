# Replay · Antigravity work log

## 2026-12-12 — Migration handoff

Replay entered the Antigravity handoff at `aafcccb` (v0.1.0 release PR). This entry records the existing project state. No application code or tooling changed during the handoff.

- **Recording** — The Mac host captures microphone and system audio in `apps/desktop/src-tauri/src/recorder.rs`. The desktop coordinates recording and upload retries in `apps/desktop/src/modules/meetings/lib/recorder.ts`.
- **Playback and summaries** — The server stores recordings in private R2 storage and generates notes and spoken recaps with Gemini. Start in `apps/web/src/server/modules/meetings/` for processing and `apps/desktop/src/modules/meetings/` for playback.
- **Transcription** — Onboarding downloads and verifies the Whisper model in `apps/desktop/src-tauri/src/speech_model.rs`. Live transcription remains open. Keep transcripts and personal notes on the device.

For the next session, read [AGENTS.md](AGENTS.md) for project constraints and [README.md](README.md) for setup. Record future Antigravity work here with the date, commit or PR, changes, checks run and any unfinished work. Leave out credentials, meeting content and signed URLs.
