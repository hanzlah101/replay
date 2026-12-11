# AGENTS.md

Working memory for AI agents in this repo. This file holds the broad scope, not a spec. Details will change. Do not build ahead of the current milestone.

## Product

**Replay** is a local-first AI meeting assistant, similar in spirit to Granola.

> "Every meeting, to go. Notes, recap video and Jira tickets, cooked on your laptop."

- It captures meeting audio from the user's own computer. No bot joins the call.
- It transcribes live, on-device, with "Me" (mic) and "Them" (meeting audio) labels.
- The user types rough notes during the meeting.
- After the meeting it produces three outputs:
  1. **Enhanced notes**: the user's notes expanded with transcript context. User text and AI text look different, and every AI line links to its source transcript moment.
  2. **Recap video**: a 60–90 second highlight video with burned-in subtitles and narrated title cards, assembled from real clips (not AI-generated video).
  3. **Jira tickets**: action items checked against the transcript, deduplicated against existing issues, and sent only after the user approves them.

Target users: engineers, PMs and analysts in standups, planning and client calls; also finance and compliance teams that cannot send meeting data to cloud AI.

## Principles (hard constraints)

- **Private:** audio, transcripts and notes never leave the device. The only network call is approved ticket content sent to Jira.
- **On-device AI only:** speech-to-text, LLM and text-to-speech run locally on open models. No paid AI API, ever ($0 AI cost).
- **Offline:** capture, transcription, notes and video work with networking disabled.
- **Agentic but supervised:** the agent verifies evidence, rejects hallucinated items, retries invalid output, deduplicates, and waits for human approval before acting.
- **Consent:** show a recording indicator and a consent banner; offer a consent message to paste into the meeting chat; allow deleting raw audio/video after processing.
- **Resilient pipeline:** each stage caches its output, so a failed stage can be retried without redoing earlier stages.
- **Hardware target:** Apple Silicon Mac with 16 GB RAM. The LLM runs after the meeting, not during, so it does not compete with live transcription.

## Non-goals (MVP)

Cloud sync, accounts, multi-device, meeting bots, trained speaker diarization, AI-generated video, mobile apps.

## Rough pipeline

Capture (mic + meeting audio/video, separate streams) → live local transcription with timestamps and `.srt` → post-meeting local LLM (summary, decisions, action items, highlights as schema-checked JSON) → verifier (evidence quote must exist in the transcript, one retry on invalid output, Jira dedupe) → outputs (enhanced notes, recap video via TTS + FFmpeg, ticket approval screen) → local storage (SQLite).

## Tech direction (not final)

- Shell: Tauri v2 desktop app (Rust core + React webview). This replaces the original "browser tab + localhost Python server" idea; native capture is now in reach.
- Candidate building blocks: whisper.cpp / faster-whisper (STT), Silero VAD, Ollama with a 4–8B Gemma/Qwen-class model (LLM), Kokoro (TTS), FFmpeg (video), SQLite (storage), Jira Cloud REST API (tickets).
- How these are hosted (Rust crates, sidecar binaries, or a local Python service) is still open. Decide per milestone and record the decision here.

## Milestones

M1 Capture → M2 Transcribe → M3 Understand (LLM + enhanced notes) → M4 Verify → M5 Recap video → M6 Ship (Jira approval flow, demo).

Open questions: 4B vs 8B LLM quality/speed; Jira vs GitHub Issues for the demo.

## Repo

Bun monorepo. One app so far.

```
apps/desktop/          Tauri v2 + React 19 + Vite + TypeScript
  src/                 React UI (React Compiler, Tailwind v4, shadcn/ui on Base UI)
  src-tauri/           Rust core
```

Commands (run from the repo root):

- `bun install` — install dependencies
- `bun dev` — run every app's `dev` script side by side in mprocs (`scripts/dev.ts`)
- `bun run build` — run every app's `build` script
- `bun check` / `bun fix` — Ultracite (Oxlint + Oxfmt) lint and format
- `bun typecheck` — TypeScript, root scripts and every app
- `cargo clippy` / `cargo fmt` — Rust, from `apps/desktop/src-tauri`

## Conventions

- Every app in `apps/*` exposes `dev`, `build` and `typecheck` scripts. `bun dev` finds apps by their `dev` script, so a new app needs no mprocs config. Give each app its own dev port (desktop uses 1420 and 1421).
- Use Bun for everything (`bun`, `bunx`); never npm, pnpm or yarn.
- Ultracite owns lint and format. Run `bun fix` before committing (Lefthook runs it on pre-commit). Do not add ESLint, Prettier or Biome.
- React Compiler handles memoization: do not add `useMemo`, `useCallback` or `memo` by hand.
- Arrow-function components and named exports. Import from `src` through the `@/` alias.
- Add UI primitives with `bunx shadcn@latest add <component>` (run in `apps/desktop`); style with Tailwind classes and the theme tokens in `src/index.css`.
- Keep Tauri capabilities least-privilege: add only the permissions a feature needs.
- Never log or commit secrets (for example the Jira API token).
- Keep it simple: no speculative abstractions, no scaffolding for later milestones.
