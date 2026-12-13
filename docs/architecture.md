# Replay architecture

How Replay's pieces fit together as of v0.2.1. The diagrams are Mermaid, so GitHub renders them.

## System overview

```mermaid
flowchart LR
  subgraph Computer["Host's computer"]
    direction TB
    subgraph Desktop["Desktop app (Tauri v2)"]
      UI["React webview<br/>TanStack Router + Query"]
      Rust["Rust core<br/>recorder, permissions, OAuth"]
      UI <-- "invoke / channels" --> Rust
    end
    Mic["Microphone (Me)"] --> Rust
    Sys["System audio (Them)"] --> Rust
    Disk[("App data<br/>recordings/")]
    Rust <--> Disk
  end

  subgraph Cloud["Replay server (GCP VM)"]
    direction TB
    Caddy["Caddy<br/>TLS"] --> API["apps/web<br/>TanStack Start + oRPC"]
    API --> PG[("Postgres 18")]
  end

  Clerk["Clerk<br/>auth, organizations, billing"]
  R2[("Cloudflare R2<br/>private bucket")]
  Gemini["Gemini<br/>notes + TTS"]

  UI -- "sign-in (Native API, via Rust)" --> Clerk
  UI -- "oRPC + Clerk session token" --> Caddy
  API -- "verify token, plan, members" --> Clerk
  Rust -- "presigned PUT" --> R2
  UI -- "presigned GET (audio element)" --> R2
  API -- "sign URLs, HEAD, write narration" --> R2
  API -- "recording + member names" --> Gemini
```

Every network call from the desktop goes through Rust (`tauri-plugin-http` or `reqwest`), so no request meets CORS. The only exception is the `<audio>` element, which plays presigned R2 URLs and needs no CORS either.

## Components

| Component | Where | Role |
| --- | --- | --- |
| Webview | `apps/desktop/src` | React 19 UI. Routes are thin; each feature is a folder in `src/modules/`. |
| Rust core | `apps/desktop/src-tauri/src` | Capture, mixing and AAC encoding (`recorder.rs`), permissions (`permissions.rs`), browser OAuth (`oauth.rs`). |
| API | `apps/web/src/server` | oRPC at `/api/rpc`. Every procedure is `protectedOS`: Clerk token, active organization, Replay plan. |
| Landing site | `apps/web/src/modules/landing`, `src/routes` | Marketing page, `/install.sh`, `/install.ps1`, `/download/<id>` redirects to the latest GitHub release. |
| Database | Postgres 18, Drizzle | `meetings` and `meeting_members`. Organizations and users live in Clerk; only their IDs are stored. |
| Object storage | Cloudflare R2 | `<org>/meetings/<id>.m4a` and `<org>/meetings/<id>.narration.wav`. Never public. |
| AI | Gemini via Vercel AI SDK | `gemini-flash-latest` writes the notes; `gemini-3.8-flash-tts` (voice Charon) reads the recap. Server only. |

## Desktop internals

```mermaid
flowchart TB
  subgraph Webview["Webview (React)"]
    Routes["routes/<br/>__root → welcome, permissions<br/>(auth) → sign-in, sign-up, forgot-password<br/>create-organization<br/>(app) → meetings, meetings/$id"]
    Modules["modules/<br/>auth, onboarding, organizations,<br/>billing, meetings, common"]
    Store["meetings/lib/recorder.ts<br/>one background store per meeting"]
    Client["common/lib/orpc.ts<br/>typed from AppRouter"]
    Routes --> Modules --> Store
    Modules --> Client
  end

  subgraph Core["Rust core"]
    Cmds["Tauri commands<br/>start_recording, stop_recording,<br/>upload_recording, discard_recording,<br/>recording_state, permissions,<br/>request_microphone, request_screen,<br/>open_privacy_settings, relaunch,<br/>sign_in_with_browser"]
    Capture{"capture module"}
    Mac["macos.rs<br/>ScreenCaptureKit (macOS 15+)"]
    Cpal["cpal.rs<br/>WASAPI loopback (Windows)<br/>PulseAudio monitor (Linux)"]
    Encode["resample → mix mono →<br/>fdk-aac 32 kbps → mp4 (M4A)<br/>+ waveform.json"]
    Cmds --> Capture
    Capture --> Mac
    Capture --> Cpal
    Mac --> Encode
    Cpal --> Encode
  end

  Store -- invoke --> Cmds
  Client -- "tauri-plugin-http" --> API["API"]
```

### Route guards

```mermaid
flowchart LR
  Start(["Navigation"]) --> W{"Onboarded?"}
  W -- no --> Welcome["/welcome"]
  W -- yes --> P{"Permissions granted?"}
  P -- no --> Perm["/permissions"]
  P -- yes --> S{"Clerk session?"}
  S -- no --> Auth["(auth) sign-in"]
  S -- yes --> O{"Active organization?"}
  O -- no --> Org["/create-organization"]
  O -- yes --> B{"Replay plan?"}
  B -- no --> Pay["App shell + SubscribeDialog"]
  B -- yes --> App["(app) meetings"]
```

Permissions are checked again whenever the window regains focus, so access revoked in system settings sends the user back to `/permissions`.

## Meeting lifecycle

```mermaid
stateDiagram-v2
  [*] --> scheduled: meetings.create
  scheduled --> cancelled: meetings.cancel
  scheduled --> live: meetings.start
  live --> processing: meetings.end
  processing --> ready: summary written
  processing --> failed: summary failed
  failed --> processing: meetings.retrySummary
  ready --> [*]
  cancelled --> [*]
```

Only the host moves a meeting. Each move is a conditional `UPDATE`, so two racing calls can't both make it.

## Recording to summary

```mermaid
sequenceDiagram
  autonumber
  actor Host
  participant W as Webview
  participant R as Rust core
  participant A as API
  participant S as R2
  participant G as Gemini

  Host->>W: Start (or auto-start at the scheduled time)
  W->>R: start_recording(meetingId)
  R-->>W: recording (two float WAVs, aligned)
  W->>A: meetings.start
  Host->>W: Stop
  W->>R: stop_recording
  R-->>W: audio.m4a + waveform.json written, WAVs deleted
  W->>A: meetings.end (live → processing)
  W->>A: meetings.uploadUrl
  A-->>W: presigned PUT (1 h)
  W->>R: upload_recording(url)
  R->>S: PUT audio.m4a
  R-->>W: waveform
  W->>A: meetings.uploaded(waveform)
  A->>S: HEAD object
  A-->>W: ok
  W->>R: discard_recording (local copy deleted)
  A->>G: Files API upload + structured notes request
  G-->>A: MeetingSummary + narration script
  A->>G: TTS (narration)
  G-->>A: WAV
  A->>S: PUT narration.wav
  A->>A: status → ready (or failed)
  W->>A: meetings.get (polls every 3 s)
  A-->>W: summary, presigned audioUrl and narrationUrl (6 h)
```

Finish skips steps already done, so a failed upload is retried from where it stopped. The summary runs in the API process, not a queue. A restart cuts a running summary off, so when the API starts again it resumes, one at a time, every meeting that is still `processing` with its audio uploaded. The recording is already in R2, so nothing is uploaded twice.

## Data model

```mermaid
erDiagram
  meetings ||--o{ meeting_members : "visible to"
  meetings {
    uuid id PK "uuidv7()"
    text organization_id "Clerk org ID"
    text created_by "Clerk user ID (host)"
    text title
    meeting_status status
    timestamptz scheduled_for
    timestamptz started_at
    timestamptz ended_at
    text audio_key "R2 key"
    jsonb waveform
    jsonb summary "MeetingSummary"
    text narration_key "R2 key"
    jsonb narration_waveform
    timestamptz created_at
  }
  meeting_members {
    uuid meeting_id PK, FK
    text user_id PK "Clerk user ID"
  }
```

## Trust boundaries

- **Desktop → API:** a Clerk session token as a bearer token. The API verifies it with `authenticateRequest`, requires the organization's `org:replay` plan (402 otherwise), and reads only `context.organizationId`, never an organization the client names.
- **Meeting access:** every procedure finds a meeting only if the caller is in `meeting_members` (otherwise `NOT_FOUND`). Members are checked against Clerk to belong to the organization.
- **Storage:** the bucket is private. Clients get presigned URLs only: PUT for 1 hour, GET for 6 hours.
- **Secrets:** `CLERK_SECRET_KEY`, `GEMINI_API_KEY` and the R2 keys live only on the server. The desktop embeds only the Clerk publishable key.
- **Desktop allowlist:** the CSP in `tauri.conf.json` and the `http:default` scope in `capabilities/default.json` list every host the app may reach.

## Deployment

```mermaid
flowchart LR
  Dev["git push main"] --> CI["ci.yml<br/>lint, typecheck, tests,<br/>cargo on 3 OSes"]
  Dev --> DeployAPI["deploy-api.yml"]
  DeployAPI --> GHCR[("ghcr.io/hanzlah101/replay-web")]
  DeployAPI -- "scp deploy/ + compose up" --> VM
  subgraph VM["GCP VM replay-api"]
    Caddy2["Caddy"] --> Web["replay-web"]
    Migrate["migrate"] --> PG2[("Postgres")]
    Web --> PG2
  end
  GHCR --> VM

  Tag["git tag v*"] --> Release["release-desktop.yml"]
  Release --> Builds["macOS .dmg (signed, self-signed cert)<br/>Windows NSIS setup<br/>Linux .deb, .rpm, .AppImage"]
  Builds --> GHR[("GitHub release")]
  GHR -- "/download/&lt;id&gt; redirect" --> Site["replay.hanzlah.com<br/>install.sh, install.ps1"]
```
