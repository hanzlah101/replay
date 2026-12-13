# Replay · Antigravity development log

## v0.1.0 · Build history

Replay runs the meeting interface and audio capture on macOS. The web app serves the API that manages access, recordings and summaries. The entries below follow the Git history from sign-in through release.

### 01 · Desktop shell and sign-in

Built the React interface inside Tauri with file-based routes, shared form controls and a waveform app icon. Added email sign-in, registration, password reset and second-factor verification. Google, GitHub and LinkedIn open in the system browser and return through a local callback.

The packaged webview cannot rely on browser cookies. Clerk requests go through Rust and the session survives restarts. See [auth](apps/desktop/src/modules/auth/) and [the OAuth listener](apps/desktop/src-tauri/src/oauth.rs).

Commits `cedba9d`, `b3f5e77`, `7aef9f7`, `e597b70`.

### 02 · First launch and organizations

Added the welcome screen and macOS permission checks. Replay asks macOS for screen recording access before opening Settings so the app appears in the permissions list. After sign-in, users create or select an organization before opening meetings.

Commits `98220de`, `21ee75d`, `745aaf9`, `b6aa64b`.

### 03 · Web app, database and meeting search

Set up TanStack Start in [apps/web](apps/web/) with an [oRPC endpoint](apps/web/src/routes/api/rpc.$.ts), Clerk authentication and a [Drizzle schema](apps/web/src/server/db/schema.ts) backed by Postgres. The server reads the active organization from the session. The public [landing route](apps/web/src/routes/index.tsx) is still empty in this release.

Connected the desktop home screen to the API with TanStack Query. Upcoming meetings appear first. Past meetings load by cursor as the user scrolls. Search keeps the previous results visible while the next request runs.

Commits `5266ac1`, `e47dbc8`, `9d0677e`, `ee3c83b`.

### 04 · Speech model setup

Added a resumable Whisper model download to onboarding. The downloader (`speech_model.rs`) checked the SHA-256 digest before moving the file into place. Nothing read the model, so the step was removed after v0.2.0. Live transcription remains open.

Commits `b6df105`, `80f6cc5`.

### 05 · Recording, sharing and playback

Added scheduling, automatic start and host controls. The [native recorder](apps/desktop/src-tauri/src/recorder.rs) captures microphone and system audio separately, aligns the tracks and produces an AAC recording and waveform. The [desktop upload flow](apps/desktop/src/modules/meetings/lib/recorder.ts) retains the local recording until the server confirms the upload, so a failed upload can be retried.

The [meetings API](apps/web/src/server/modules/meetings/) checks membership before returning private R2 playback links. Gemini generates notes, decisions, action items and a spoken recap. A failed narration leaves the written summary available. The [meeting page](apps/desktop/src/modules/meetings/) connects topic timestamps to waveform playback.

Commits `6977fea`, `45e231d`, `737d536`.

### 06 · Billing and release

Added organization subscriptions through Clerk. The desktop checks the plan before loading meeting data and the API enforces the same requirement. Fixed sign-out and organization switching so both work without a webview reload.

Packaged the web server and migrations for [deployment](deploy/). Added [workflows](.github/workflows/) for PR checks, API deployment from main and tagged Apple Silicon releases.

Commits `f97d672`, `7e80b34`, `1f43d22`, `3a062aa`. Release PR [#9](https://github.com/hanzlah101/replay/pull/9).

## Continuing development in Antigravity

Read [AGENTS.md](AGENTS.md) for project constraints and [README.md](README.md) for setup. With Docker running, use `bun install` and `bun dev` from the root. Run `bun check` and `bun typecheck` from the root and `bun test` in each affected app. For native changes, run `cargo fmt --check` and `cargo clippy` in `apps/desktop/src-tauri`.

Append each new entry with its date, commit or PR, behavior changed, checks run and remaining work. Keep credentials, signed URLs and meeting content out of this log.
