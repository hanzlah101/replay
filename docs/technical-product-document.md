# Replay: technical product document

Version 0.2.1. See [architecture.md](architecture.md) for diagrams.

## 1. Summary

Replay is a desktop meeting assistant for macOS, Windows and Linux. It records a meeting from the host's own computer, with no bot in the call. When the meeting ends, the recording is uploaded to private storage and an agent writes structured notes and a short spoken recap. Everyone the host invited gets the recording, the notes and the recap, even if they missed the call.

Tagline: _Every meeting, to go._

## 2. Problem and users

Meetings produce decisions and action items that are lost when nobody takes notes, and people who miss a call have no good way to catch up. Meeting bots solve this but join the call as a visible participant and need access to the calendar and conferencing account.

**Target users:** engineers, product managers and analysts in standups, planning sessions and client calls.

**Buyer:** a team or company, billed per organization.

## 3. Goals and non-goals

**Goals**

- Record any call (Zoom, Meet, Teams, a phone on speaker) from the host's computer, with no bot.
- Give every invited member the recording and notes, whether or not they attended.
- Notes that are trustworthy: decisions and action items only when someone committed to them, owners and due dates only as said.
- Private by default: only a meeting's members can see it.
- One product on all three desktop platforms.

**Non-goals (current release)**

Meeting bots, mobile apps, multi-device sync, trained speaker diarization, AI-generated video, paid code signing or notarization.

## 4. Features (shipped)

| Feature | Behaviour |
| --- | --- |
| Start now or schedule | The host creates a meeting, picks organization members, and starts it now or at a set time. A scheduled meeting starts recording by itself at its time while the app is open (up to 10 minutes late), and says so in a toast. |
| Recording | The microphone ("Me") and system audio ("Them") are captured on separate tracks, then mixed into one mono AAC file (about 14 MB an hour). A recording light and a consent note remind the host to tell everyone on the call. |
| Upload and cleanup | The recording uploads straight to private storage. The local copy is deleted only after the server confirms the upload, so a failed upload can be retried. |
| Structured notes | An overview, topics with timestamps, decisions, action items (task, owner, due date, moment) and open questions. Always in English, whatever language was spoken. |
| Spoken recap | A 60 to 150 word narration of the meeting, read aloud and played on its own waveform. |
| Waveform player | Click a topic or action item to jump to that moment. Space plays and pauses. Only one player plays at a time. |
| Members | The host adds members before or after the meeting. Members see its status, then get the audio, notes and recap. |
| Home and search | Live and upcoming meetings first, then past meetings grouped by day with infinite scroll. Title search, debounced. |
| Organizations | Every user works inside a Clerk organization; members are managed in Clerk's UI. |
| Billing | $20 a month per organization, everyone included. Without the plan, the app shows a subscribe dialog; only billing admins can subscribe. |
| Install | One command per platform from the website: `curl -fsSL https://replay.hanzlah.com/install.sh \| sh` (macOS, Linux) or `irm https://replay.hanzlah.com/install.ps1 \| iex` (Windows). |

## 5. User flows

**First run:** welcome → permissions (microphone; on macOS also Screen & System Audio Recording) → sign in or sign up → create or pick an organization → subscribe if needed → meetings.

**Host a meeting:** New meeting → title, time, members → Start (or auto-start) → talk → Stop → the app finishes in the background: encode, upload, confirm, delete the local copy → the meeting shows "processing" → notes and recap appear (the page polls every 3 s).

**Member:** open the meeting from the home list → play the recording, read the notes, play the recap.

**Failure:** a failed upload step can be retried from where it stopped. A failed summary can be retried by the host (`meetings.retrySummary`). A summary that a server restart cut off starts again by itself when the API comes back.

## 6. Platform support

| Platform | Requirement | Capture |
| --- | --- | --- |
| macOS | 15 or later, Apple silicon | One ScreenCaptureKit stream with microphone and system audio outputs, on shared timestamps. Excludes Replay's own sound. |
| Windows | 10 or 11, 64-bit | cpal: microphone plus WASAPI loopback of the default output. |
| Linux | x86_64 with PulseAudio or PipeWire | cpal: microphone plus the default output's `.monitor` source. |

**Permissions:** macOS asks for the microphone and Screen & System Audio Recording (the latter applies after a restart; the app offers to relaunch). Windows never prompts, but Settings can switch the microphone off for desktop apps, so the app reads the registry and links to the setting. Linux asks for nothing.

**Target hardware:** 16 GB of RAM.

## 7. Architecture

- **Desktop:** Tauri v2. A Rust core handles capture, encoding, permissions, uploads and browser OAuth; a React 19 webview (TanStack Router, Query and Form, Tailwind v4, shadcn/ui on Base UI) handles the UI.
- **Server:** `apps/web`, a TanStack Start app serving the landing page, install scripts and an oRPC API at `/api/rpc`. Postgres 18 through Drizzle.
- **Auth and billing:** Clerk (Native API through `tauri-plugin-clerk`, organizations, Clerk Billing).
- **Storage:** Cloudflare R2, signed with `aws4fetch`.
- **AI:** Gemini through the Vercel AI SDK, server only.

### 7.1 API

All procedures need a Clerk session token, an active organization and the Replay plan.

| Procedure | Who | What |
| --- | --- | --- |
| `meetings.upcoming` | member | Live, then scheduled meetings, soonest first (up to 50). Optional title query. |
| `meetings.list` | member | Past meetings, newest first, keyset cursor `{ at, id }`, returns `{ items, nextCursor, total }`. |
| `meetings.get` | member | One meeting with summary, waveform and presigned `audioUrl` / `narrationUrl` (6 h). |
| `meetings.create` | any | New scheduled meeting; the caller becomes host. |
| `meetings.update` | host | Title and time while scheduled; members until cancelled. |
| `meetings.cancel` | host | Scheduled → cancelled. |
| `meetings.start` | host | Scheduled → live. |
| `meetings.end` | host | Live → processing. |
| `meetings.uploadUrl` | host | Presigned PUT (1 h) for `<org>/meetings/<id>.m4a`. |
| `meetings.uploaded` | host | Confirms the object exists (HEAD), stores its key and waveform, starts the summary. |
| `meetings.retrySummary` | host | Failed → processing, runs the summary again. |

### 7.2 Data

- `meetings`: id (`uuidv7()`), organization, host, title, status, scheduled/started/ended times, audio key, waveform, summary (jsonb), narration key and waveform.
- `meeting_members`: (meeting, user) pairs. The host is always a member.
- Organizations and users live in Clerk; only their IDs are stored.

### 7.3 Summary pipeline

1. Upload the recording to Gemini's Files API.
2. Ask `gemini-flash-latest` for schema-checked JSON: topics, decisions, action items, open questions, overview, spoken language and a narration script. The invited members' names are sent as context for spelling, never as evidence.
3. Drop timestamps past the recording's end.
4. Read the narration with `gemini-3.8-flash-tts` (voice Charon), store the WAV in R2 with its waveform.
5. Mark the meeting ready. A failed narration only logs; a failed summary marks the meeting failed.

## 8. Privacy and security

- Only a meeting's members can see it; any other caller gets `NOT_FOUND`.
- The R2 bucket is private; clients get short-lived presigned URLs only.
- Each request reads only the token's active organization, never one the client names.
- Server secrets (Clerk secret key, Gemini key, R2 keys) never reach the desktop app.
- The desktop allowlists every host it may reach (CSP and HTTP scope).
- What leaves the computer: the recording (to R2, then Gemini) and members' names (to Gemini). Nothing else.
- The local recording is deleted once its upload is confirmed.
- Consent: a recording light and a reminder to tell everyone on the call.

## 9. Release and operations

- **Versioning:** one semver for the repo, in every `package.json`, `Cargo.toml` and `tauri.conf.json`.
- **CI:** lint, typecheck and unit tests, plus `cargo fmt`, `clippy` and `test` on macOS, Windows and Linux.
- **API deploy:** every push to `main` that touches the web app builds a Docker image, pushes it to GHCR and runs it on a GCP VM behind Caddy (Let's Encrypt), with migrations applied first.
- **Desktop release:** a `v*` tag builds macOS (`.dmg`, self-signed so permissions survive updates), Windows (NSIS setup) and Linux (`.deb`, `.rpm`, `.AppImage`) and publishes a GitHub release. The site's install commands fetch the latest release.

## 10. Known limits

- Clerk runs on its development instance, with a test billing gateway.
- The summary runs in the API process, not a job queue. Interrupted summaries resume when the API restarts, which relies on a single API process.
- One recording at a time per computer, and only the host's computer records.
- macOS builds aren't notarized and Windows builds aren't signed; installs go through the site's commands.

## 11. Roadmap

- Live transcription on the device, with "Me" and "Them" labels.
- Enhanced notes: the user's typed notes expanded with transcript context, each AI line linked to its source moment.
- Verification: evidence quotes checked against the transcript, one retry on invalid output, deduplication.
- Recap video: a 60 to 90 second highlight video with burned-in subtitles, cut from the real recording.
