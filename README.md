<p align="center">
  <img src="apps/desktop/brand/app-icon.png" alt="Replay" width="96" height="96" />
</p>

<h1 align="center">Replay</h1>

<p align="center">
  <strong>Every meeting, to go.</strong><br />
  Notes and a spoken recap, cooked on your computer.
</p>

<p align="center">
  A local-first AI meeting assistant for Mac, Windows and Linux. No bot joins the call.
</p>

<p align="center">
  <a href="https://replay.hanzlah.com"><strong>replay.hanzlah.com</strong></a>
  ·
  <a href="https://github.com/hanzlah101/replay/releases/latest">Download</a>
</p>

<p align="center">
  <code>curl -fsSL https://replay.hanzlah.com/install.sh | sh</code> (macOS, Linux)<br />
  <code>irm https://replay.hanzlah.com/install.ps1 | iex</code> (Windows)
</p>

---

Replay records a meeting straight from your computer: your microphone as **Me** and the call's audio as **Them**. When the meeting ends, the recording goes to private storage, an agent writes structured notes from it, and everyone the host invited gets the audio, the notes and a short spoken recap, even if they missed the call.

## Features

- **Records without a bot.** The microphone and system audio are captured on separate tracks (ScreenCaptureKit on macOS, WASAPI loopback on Windows, the PulseAudio monitor on Linux), then mixes them into a compact AAC file (about 14 MB an hour).
- **Start now or schedule.** The host picks the organization members in a meeting and can add people afterwards. A scheduled meeting starts recording by itself at its time while the app is open.
- **Structured notes.** An overview, topics with timestamps, decisions, action items (with owners and due dates only when someone said them) and open questions, always in English whatever was spoken.
- **Spoken recap.** A 60 to 150 word narration of the meeting, read aloud and played on its own waveform.
- **Waveform player.** Click any topic or action item to jump to that moment in the recording. Space plays and pauses.
- **Search and history.** Upcoming and live meetings first, past meetings grouped by day with infinite scroll and title search.
- **Private by default.** Only a meeting's members can see it. The bucket is never public; the app reads recordings through short-lived presigned URLs.
- **Organizations and billing.** Every user works inside an organization. Replay costs $20 a month per organization, everyone in it included.

### Roadmap

| Milestone | Status |
| --- | --- |
| M1 Capture | Done: recording, upload, summaries, spoken recap |
| M2 Transcribe | In progress: the on-device Whisper model downloads during onboarding; live "Me" / "Them" transcription is next |
| M3 Understand | Enhanced notes: your rough notes expanded with transcript context, each AI line linked to its source moment |
| M4 Verify | Evidence checks against the transcript, one retry on invalid output, deduplication |
| M5 Recap video | A 60 to 90 second highlight video with burned-in subtitles, cut from real clips |

## How it works

```mermaid
flowchart LR
  subgraph App["Desktop app (Tauri)"]
    Mic["Microphone (Me)"] --> Rec["Rust recorder"]
    Sys["System audio (Them)"] --> Rec
    Rec --> M4A["audio.m4a + waveform"]
  end

  M4A -- "presigned PUT" --> R2[("Cloudflare R2<br/>private bucket")]
  App -- "oRPC + Clerk token" --> API["API (apps/web)"]
  API --> DB[("Postgres")]
  API -- "recording + member names" --> Gemini["Gemini<br/>notes + narration"]
  Gemini --> API
  API -- "narration WAV" --> R2
  R2 -- "presigned GET" --> App
```

1. **Record.** The host starts the meeting. Rust writes each track to its own WAV, aligned on buffer timestamps.
2. **Finish.** On stop, Rust mixes and encodes the audio, measures the waveform, uploads it to a presigned R2 URL and deletes the local copy once the server confirms. A failed step can be retried without redoing the earlier ones.
3. **Summarize.** The server sends the recording to Gemini and asks for schema-checked notes plus a narration script, then turns the script into speech.
4. **Share.** The meeting moves from `scheduled` to `live`, `processing` and `ready`. Members open it and play the recording and recap from presigned URLs.

### Privacy

Transcripts and your notes stay on your computer. A meeting's recording is uploaded to a private R2 bucket and summarized by Gemini, and only its members can see it. The app talks only to Clerk (sign-in), Replay's own API, R2 (through presigned URLs) and Hugging Face (the one-time speech model download; nothing is sent). The AI key lives on the server and never reaches the desktop app.

While a meeting records, the app shows a red recording light and a consent note reminding the host to tell everyone on the call. The local recording is deleted from the computer once its upload is confirmed.

## Tech stack

| Area | Choice |
| --- | --- |
| Desktop shell | [Tauri v2](https://tauri.app) (Rust core + React webview) |
| UI | React 19, React Compiler, TanStack Router, TanStack Query, TanStack Form, Tailwind CSS v4, shadcn/ui on Base UI, React Aria, wavesurfer.js |
| Capture | ScreenCaptureKit (`screencapturekit` crate) on macOS, cpal on Windows and Linux; `fdk-aac` + `mp4` for AAC |
| Speech model | whisper.cpp `ggml-large-v3-turbo-q8_0.bin` (874 MB), on-device |
| Server | [TanStack Start](https://tanstack.com/start), [oRPC](https://orpc.unnoq.com) at `/api/rpc` |
| Database | Postgres 18 with [Drizzle ORM](https://orm.drizzle.team) |
| Storage | Cloudflare R2 through its S3 API, signed with `aws4fetch` |
| AI | Gemini (`gemini-flash-latest`) and Gemini TTS through the [Vercel AI SDK](https://ai-sdk.dev) |
| Auth and billing | [Clerk](https://clerk.com) (organizations, Clerk Billing) via `tauri-plugin-clerk` |
| Tooling | Bun workspaces, Ultracite (Oxlint + Oxfmt), Lefthook, mprocs |

## Requirements

- One of:
  - macOS 15 or later on Apple silicon (ScreenCaptureKit records the microphone from macOS 15)
  - 64-bit Windows 10 or 11
  - 64-bit x86 Linux with PulseAudio or PipeWire

  16 GB of RAM is the target.

- [Bun](https://bun.sh) 1.4 or later
- [Rust](https://rustup.rs) (stable) and [Tauri's prerequisites](https://tauri.app/start/prerequisites/) for your platform
- [Docker](https://www.docker.com), for the local Postgres
- Accounts for [Clerk](https://clerk.com), [Cloudflare R2](https://developers.cloudflare.com/r2/) and a [Gemini API key](https://aistudio.google.com/apikey)

## Getting started

### 1. Install

```sh
git clone https://github.com/hanzlah101/replay.git
cd replay
bun install
```

### 2. Configure Clerk

Create a Clerk application, then in its dashboard:

- Enable **Native applications** (Native API). The desktop app needs it.
- Turn on **Organizations** with membership required.
- Turn on **Billing** for organizations and create a plan with the key `replay`.

### 3. Configure the API

```sh
cp apps/web/.env.example apps/web/.env.local
```

Fill in `apps/web/.env.local`:

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Local Postgres. The default matches `compose.yaml`. |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `CLERK_SECRET_KEY` | Clerk secret key. Server only, never the desktop app. |
| `GEMINI_API_KEY` | Google AI Studio API key |
| `R2_ENDPOINT` | `https://<account id>.r2.cloudflarestorage.com`, without the bucket |
| `R2_BUCKET` | Bucket name (private, no CORS rule needed) |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | An R2 API token with Object Read & Write on the bucket |

### 4. Configure the desktop app

```sh
cd apps/desktop
bunx clerk@latest env pull   # writes VITE_CLERK_PUBLISHABLE_KEY to .env.local
```

The Rust build embeds that key at compile time. Set `VITE_API_URL` there too if the API isn't at `http://localhost:3001`.

### 5. Run

Start Docker, then from the repo root:

```sh
bun dev
```

This runs every app side by side in mprocs. The web app starts Postgres, applies migrations and serves the API on port 3001; the desktop app opens Replay.

On first launch Replay walks you through:

1. A short welcome.
2. **Permissions:** the microphone, and on macOS Screen & System Audio Recording too. macOS applies a screen recording grant only after a restart, and Replay offers to relaunch. Windows only checks that the microphone is switched on in Settings; Linux asks for nothing.
3. **Speech model:** a one-time 874 MB download, resumable and checked by SHA-256.
4. Sign in, then create or pick an organization and subscribe.

> **Dev builds on macOS:** `tauri dev` runs an unbundled binary, so macOS lists the permissions under the terminal that started it, not Replay. Reset them with `tccutil reset Microphone` and `tccutil reset ScreenCapture`.
>
> **Test payments:** the development Clerk instance uses a test gateway. Use card `4242 4242 4242 4242`.

## Project structure

```
compose.yaml              local Postgres 18 (host port 5433)
apps/
  desktop/                Tauri v2 + React 19 + Vite
    src/
      routes/             thin, file-based routes (TanStack Router)
      modules/            one folder per feature: auth, meetings, onboarding,
                          organizations, billing, common
      components/ui/      shadcn / Base UI primitives
    src-tauri/src/
      recorder.rs         capture per platform, mixing, AAC, waveform, upload
      speech_model.rs     Whisper model download and checks
      permissions.rs      microphone and screen recording access
      oauth.rs            social sign-in through the system browser
  web/                    TanStack Start: landing page and API (port 3001)
    drizzle/              SQL migrations, committed
    src/server/
      orpc.ts             protected procedures (Clerk token, plan check)
      router.ts           AppRouter
      storage.ts          R2 presigned URLs
      db/                 Drizzle client and schema
      modules/            meetings (lifecycle, summary, narration), billing
scripts/dev.ts            runs every app's dev script in mprocs
```

## Commands

Run from the repo root unless noted.

| Command | What it does |
| --- | --- |
| `bun dev` | Run every app in development |
| `bun run build` | Build every app (`tauri build` for desktop) |
| `bun check` / `bun fix` | Lint and format with Ultracite |
| `bun typecheck` | TypeScript across the repo |
| `bun test` | Unit tests (`node:test`), from `apps/web` or `apps/desktop` |
| `cargo clippy` / `cargo fmt` | Rust lint and format, from `apps/desktop/src-tauri` |
| `bun run db:generate --name <what>` | New migration from `schema.ts`, from `apps/web` |
| `bun run db:migrate` / `bun run db:studio` | Apply migrations / open Drizzle Studio, from `apps/web` |

## Contributing

- Use Bun for everything. Never npm, pnpm or yarn.
- Ultracite owns lint and format. Lefthook runs `ultracite fix` on staged files before each commit.
- React Compiler handles memoization: no hand-written `useMemo`, `useCallback` or `memo`.
- Change the database by editing `apps/web/src/server/db/schema.ts`, generating a migration and committing it.
- Keep Tauri capabilities least-privilege, and never commit secrets.

[`AGENTS.md`](AGENTS.md) holds the full design notes and conventions: the recording pipeline, auth, the server, the UI system and the decisions behind them.
