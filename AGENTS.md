# AGENTS.md

Working memory for AI agents in this repo. This file holds the broad scope, not a spec. Details will change. Do not build ahead of the current milestone.

## Product

**Replay** is a local-first AI meeting assistant, similar in spirit to Granola.

> "Every meeting, to go. Notes, recap video and Jira tickets, cooked on your laptop."

- It captures meeting audio from the user's own computer. No bot joins the call.
- The host starts a meeting now or schedules it, and picks the organization members in it. Members get the recording and its summary even if they missed the call, and the host can add people afterwards.
- It transcribes live, on-device, with "Me" (mic) and "Them" (meeting audio) labels.
- The user types rough notes during the meeting.
- After the meeting it produces three outputs:
  1. **Enhanced notes**: the user's notes expanded with transcript context. User text and AI text look different, and every AI line links to its source transcript moment.
  2. **Recap video**: a 60–90 second highlight video with burned-in subtitles and narrated title cards, assembled from real clips (not AI-generated video).
  3. **Jira tickets**: action items checked against the transcript, deduplicated against existing issues, and sent only after the user approves them.

Target users: engineers, PMs and analysts in standups, planning and client calls.

## Principles (hard constraints)

- **Shared with the meeting's members only:** a meeting's recording is uploaded to private storage (Cloudflare R2) and summarized by Gemini, so its members can get both. Only members see a meeting; the bucket is never public, and clients get short-lived presigned URLs. The names of a meeting's invited members go to Gemini with the recording, so the summary can name owners as they were addressed. Transcripts and notes stay on the device. Network calls are limited to Clerk (sign-in), our own API (`apps/web`), R2 (the recording, through presigned URLs), the one-time speech model download from Hugging Face (nothing is sent), and approved ticket content sent to Jira. (This replaced the original "audio never leaves the device, on-device AI only" rule, by the owner's decision.)
- **AI:** meeting summaries come from Gemini through the Vercel AI SDK, on the server only (the key never reaches the desktop app). Live transcription and the later features still aim to run locally on open models.
- **Agentic but supervised:** the agent verifies evidence, rejects hallucinated items, retries invalid output, deduplicates, and waits for human approval before acting.
- **Consent:** show a recording indicator and a consent banner; offer a consent message to paste into the meeting chat; allow deleting raw audio/video after processing. The local recording is deleted once it's uploaded.
- **Resilient pipeline:** each stage caches its output, so a failed stage can be retried without redoing earlier stages.
- **Platforms:** macOS 15 or later on Apple silicon (ScreenCaptureKit records the microphone from macOS 15), 64-bit Windows 10 or 11, and 64-bit x86 Linux with PulseAudio or PipeWire. Every feature must work on all three. Built for 16 GB of RAM. The LLM runs after the meeting, not during, so it does not compete with live transcription.

## Non-goals (MVP)

Cloud sync, multi-device, meeting bots, trained speaker diarization, AI-generated video, mobile apps, paid code signing or notarization (installs go through the site's commands instead).

## Rough pipeline

Capture (mic + meeting audio/video, separate streams) → live local transcription with timestamps and `.srt` → post-meeting local LLM (summary, decisions, action items, highlights as schema-checked JSON) → verifier (evidence quote must exist in the transcript, one retry on invalid output, Jira dedupe) → outputs (enhanced notes, recap video via TTS + FFmpeg, ticket approval screen) → local storage (SQLite).

## Tech direction (not final)

- Shell: Tauri v2 desktop app (Rust core + React webview). This replaces the original "browser tab + localhost Python server" idea; native capture is now in reach.
- Auth: Clerk, through `tauri-plugin-clerk` (see the Auth section).
- Server: `apps/web`, a TanStack Start app that serves the landing page, the install script and the API (oRPC at `/api/rpc`). It stores organization data in Postgres through Drizzle. See the Server section.
- Candidate building blocks: whisper.cpp / faster-whisper (STT), Silero VAD, Ollama with a 4–8B Gemma/Qwen-class model (LLM), Kokoro (TTS), FFmpeg (video), SQLite (storage), Jira Cloud REST API (tickets).
- How these are hosted (Rust crates, sidecar binaries, or a local Python service) is still open. Decide per milestone and record the decision here.
- Recording (decided): ScreenCaptureKit through the `screencapturekit` crate on macOS; cpal on Windows (WASAPI loopback) and Linux (PulseAudio monitor). Mixed in Rust and encoded to AAC in an M4A with `fdk-aac` and `mp4` on every platform. See the Recording section.
- Storage (decided): Cloudflare R2 through its S3 API, signed with `aws4fetch`.
- Summaries (decided): Gemini (`gemini-flash-latest`) through the Vercel AI SDK (`ai` 7 + `@ai-sdk/google`), from the recording itself.
- Spoken recap (decided): Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`, voice `Charon`) through `generateSpeech`, on the server with the same `GEMINI_API_KEY`. No local TTS fallback.
- Waveform player (decided): wavesurfer.js 8, drawn from peaks stored with the meeting, so the audio isn't fetched (the R2 bucket has no CORS rule) until it plays.
- Speech model (decided): whisper.cpp's `ggml-large-v3-turbo-q8_0.bin` (874 MB), downloaded once during onboarding into `<app data>/models/`. See `src-tauri/src/speech_model.rs`.

## Milestones

M1 Capture → M2 Transcribe → M3 Understand (LLM + enhanced notes) → M4 Verify → M5 Recap video → M6 Ship (Jira approval flow, demo).

Open questions: 4B vs 8B LLM quality/speed; Jira vs GitHub Issues for the demo.

## Repo

Bun monorepo.

```
compose.yaml           local services: Postgres 18 (host port 5433)
deploy/                production on the VM: compose.yaml (Postgres, migrate, API, Caddy), Caddyfile
.github/workflows/     ci, deploy-api (main → VM), release-desktop (tag → GitHub release for macOS, Windows, Linux)
apps/desktop/          Tauri v2 + React 19 + Vite + TypeScript
  src/                 React UI (React Compiler, Tailwind v4, shadcn/ui on Base UI)
  src-tauri/           Rust core
apps/web/              TanStack Start: landing page and API (port 3001)
  drizzle/             SQL migrations from drizzle-kit, committed
  src/routes/          index (landing), install[.]sh.ts, install[.]ps1.ts and download.$id.ts (install), api/rpc.$.ts (oRPC handler)
  src/modules/landing/ the landing page: pages/, components/ (one per section), lib/demo-meeting.ts (the sample meeting, with tests), landing.constants.ts
  src/install/         install.sh (macOS, Linux) and install.ps1 (Windows), served at /install.sh and /install.ps1
  public/              logo.svg (favicon), favicon.ico, apple-touch-icon.png, og.jpg (share card), images/ (WebP artwork)
  src/server/          server only: env, db (client, schema), orpc.ts (protectedOS, clerk), router.ts (AppRouter), storage.ts (R2), modules/<name>/{<name>.schemas.ts, <name>.router.ts}; meetings also has meetings.summary.ts (Gemini)
```

### Desktop source layout

TanStack Router, file-based and code-split. Route files are thin; each feature's code is one folder in `src/modules/`.

```
src/
  main.tsx               theme, AuthProvider, QueryClientProvider, App
  app.tsx                RouterProvider; reruns route guards and clears cached queries when the session or organization changes
  router.ts              router and its context ({ auth: Clerk })
  routeTree.gen.ts       generated by the router plugin, committed, never edited
  routes/                thin: beforeLoad + component, imported from a module
    __root.tsx           requireSetup: welcome screens on first run, then recording permissions, before anything else
    welcome.tsx          first run only: what Replay does
    permissions.tsx      blocks until the microphone and screen & system audio recording are granted
    speech-model.tsx     blocks until the Whisper model is downloaded and checked
    (auth)/              route.tsx = requireGuest + AuthLayout; sign-in, sign-up, forgot-password
    (app)/               route.tsx = requireOrganization + AppLayout; index (meetings), meetings/$id (one meeting)
    create-organization.tsx  requireSession; create or pick an organization
  modules/
    auth/
      auth.constants.ts  password and code lengths, OAuth callback URL
      auth.schemas.ts    zod schemas for every auth form
      pages/             one component per route; picks the step (e.g. password, then second factor)
      components/        one form per file, plus layout, provider and shared fields
      lib/               plain logic, no React: Clerk loading, guards, Clerk error mapping, second factor, social sign-in
    common/components/   root layout (window drag strip), app shell (app-layout), splash, art panel, tile fan
    common/hooks/        use-is-fullscreen (on macOS the toolbar drops the window controls' gap in full screen)
    common/lib/          orpc.ts (API client: `api`, `orpc` query helpers), query-client.ts
    meetings/            pages/ load data and hand it to a view in components/ (meetings-view, meeting-view), so views render from props alone. Home: live banner, an "Up next" rail and past meetings as rows grouped by day (infinite scroll), with the search box in its header; the meeting page: header and host actions, the recording's status panel, the waveform player (hooks/use-meeting-player.ts) with topic chapters, the summary, outcomes and people; the new, edit, share and cancel dialogs; the search provider (in AppLayout, so the query survives a visit to a meeting); lib/recorder.ts wraps the Rust recording commands and runs start and finish in the background; lib/format.ts and lib/topics.ts are plain helpers with `node:test` tests
    onboarding/          welcome, permissions and speech model pages; lib/ wraps the Rust permission and model commands, the model download store and the guards
    organizations/       create-organization page, its form and the list of existing memberships
    billing/             the subscribe dialog (Clerk's `<PricingTable for="organization" />`), shown by AppLayout
  components/
    ui/                  shadcn / Base UI primitives, and form.tsx (fields bound to TanStack Form)
    icons/               brand marks, one per file
  hooks/                 React hooks only (use-app-form.ts)
  lib/                   app-wide helpers with no React (utils.ts: cn; platform.ts: IS_MACOS)
```

- A new page: add its route file to the group whose guard it needs, and its page component to its module.
- A module holds only the folders it needs. Create a folder when its first file arrives.
- Validation lives in `<module>.schemas.ts`, never inline in a form. Input the API checks too comes from the server's schema (`@server/modules/<name>/<name>.schemas`), so client and server validate alike. Magic numbers the schemas or UI share go in `<module>.constants.ts`.
- Hooks live in `hooks/` (or a module's `hooks/`), plain helpers in `lib/`. Never a hook in `lib/`.
- Import every file by its own path through `@/`. No barrel `index.ts` files. `@server/*` points at `apps/web/src/server`: import only types, `*.schemas.ts` and `*.constants.ts` from it.
- Module-scope constants are SCREAMING_CASE (`SOCIAL_PROVIDERS`).
- Forms: `useAppForm` (`hooks/use-app-form.ts`) with zod `onDynamic` validation and `revalidateLogic()`; Clerk calls run in `onSubmitAsync` and return `formErrors(...)`. Render `form.AppForm` → `Form` → `form.AppField` → `TextFormField` / `PasswordFormField` → `FormError` → `FormSubmit` (`components/ui/form.tsx`). Fields read their state from context; never pass value or error props.

Commands (run from the repo root):

- `bun install` — install dependencies
- `bun dev` — run every app's `dev` script side by side in mprocs (`scripts/dev.ts`). The web app's starts Postgres (`docker compose up`) and applies migrations first; Docker must be running.
- `bun run build` — run every app's `build` script
- `bun check` / `bun fix` — Ultracite (Oxlint + Oxfmt) lint and format
- `bun typecheck` — TypeScript, root scripts and every app
- `bun test` — unit tests (`*.test.ts`, `node:test`), from `apps/web` or `apps/desktop`
- `cargo clippy` / `cargo fmt` — Rust, from `apps/desktop/src-tauri`
- `bun run db:generate` / `db:migrate` / `db:studio` — Drizzle, from `apps/web`. Change `src/server/db/schema.ts`, then generate a migration (`--name <what>`) and commit it.

## Conventions

- Every app in `apps/*` exposes `dev`, `build` and `typecheck` scripts. `bun dev` finds apps by their `dev` script, so a new app needs no mprocs config. Give each app its own dev port (desktop uses 1420 and 1421, web 3001, Postgres 5433).
- Use Bun for everything (`bun`, `bunx`); never npm, pnpm or yarn.
- Ultracite owns lint and format. Run `bun fix` before committing (Lefthook runs it on pre-commit). Do not add ESLint, Prettier or Biome.
- React Compiler handles memoization: do not add `useMemo`, `useCallback` or `memo` by hand.
- Arrow-function components and named exports. Import from `src` through the `@/` alias.
- Keep Tauri capabilities least-privilege: add only the permissions a feature needs.
- Never log or commit secrets (for example the Jira API token).
- Keep it simple: no speculative abstractions, no scaffolding for later milestones.

## Onboarding and permissions

All paths below are in `apps/desktop`.

- **Order:** welcome (first run on this computer, flag `onboarded` in localStorage) → permissions → speech model → sign-in → organization → app. The root guard (`src/modules/onboarding/lib/guards.ts`) checks permissions on every navigation, and `App` reruns it when the window regains focus, so access revoked in System Settings later sends a signed-in user back to `/permissions`. That screen polls every second and moves on by itself once both are granted.
- **Permissions:** the microphone ("Me") and, on macOS, Screen & System Audio Recording ("Them" and the recap clips). No camera. Windows never prompts a desktop app, but Settings can switch the microphone off for it (then it records silence): `permissions.rs` reads the three switches under `CapabilityAccessManager\ConsentStore\microphone` in the registry (device, user, `NonPackaged` desktop apps; no value means on) and reports `denied` if any is off, and the screen links to `ms-settings:privacy-microphone`. System audio needs no permission on Windows, and Linux has neither, so those report granted and the screen shows only the microphone row on Windows and never on Linux. On macOS, `src-tauri/src/permissions.rs` reads them through AVFoundation and CoreGraphics and opens the right System Settings pane. macOS can't tell "never asked" from "denied" for screen recording and shows its prompt only once, so the webview remembers having asked (`screen-recording-requested`); after that the button opens System Settings too. It still asks macOS first every time: that prompts again after a `tccutil reset` (which the flag can't see) and is what lists the app in System Settings. A screen recording grant only applies after a restart (`relaunch` command, or macOS's own "Quit & Reopen").
- **Speech model:** `src-tauri/src/speech_model.rs` downloads whisper.cpp's large-v3-turbo (8-bit, 874 MB) from a pinned Hugging Face revision into `<app data>/models/`. It writes to a `.part` file, resumes it with an HTTP range request, and renames it into place only after its SHA-256 matches, so a file at the final path is the checked model (`speech_model_status` checks its size). The download runs on its own task: a second `download_speech_model` call (a reloaded page) joins it and takes over the progress channel. The root guard sends anyone without the model to `/speech-model`, which starts the download by itself and moves on when it's ready. In the webview, `lib/speech-model.ts` holds one download app-wide; read it with `useSpeechModel()`. Changing the model means a new URL, size and hash together.
- **Plists:** `src-tauri/Info.plist` holds `NSMicrophoneUsageDescription` (Tauri embeds it in dev builds too). `src-tauri/Entitlements.plist` adds `com.apple.security.device.audio-input`, which a signed build's hardened runtime needs.
- **Dev builds:** `tauri dev` runs an unbundled binary, so macOS asks for and lists the permissions under the terminal that started it, not Replay. Reset with `tccutil reset Microphone` / `tccutil reset ScreenCapture`.

## Recording

All paths below are in `apps/desktop`.

- **Capture:** `src-tauri/src/recorder.rs` picks a `capture` module per platform; each delivers the microphone ("Me") and the system audio ("Them") to its own float WAV in `<app data>/recordings/<meeting id>/`, aligned in time; a gap longer than 50 ms is filled with silence.
  - macOS (`recorder/macos.rs`): one ScreenCaptureKit stream (macOS 15+) with both as outputs, stamped with shared timestamps. System audio is 48 kHz and excludes Replay's own sound. Video frames are 2×2 at 1 fps and dropped.
  - Windows and Linux (`recorder/cpal.rs`): two cpal streams, owned by one thread (cpal's streams aren't `Send` everywhere). Windows records the default output through WASAPI loopback, which sends nothing during silence; Linux records the default output's `<sink>.monitor` through cpal's PulseAudio host (PipeWire serves the same protocol). Buffers are placed by when they arrive, since the two streams share no clock.
- **Stop:** `stop_recording` resamples a track that isn't 48 kHz (linear, in Rust), mixes both into one mono track, encodes it to AAC-LC at 32 kbps with `fdk-aac` (built from source by `fdk-aac-sys`) into an M4A written by `mp4` (`audio.m4a`, about 14 MB an hour; no file is left if encoding fails), writes `waveform.json` (the length and up to 1000 loudness peaks, 0–1, scaled to the 95th percentile and square-rooted so speech fills the height) and deletes the WAVs. `upload_recording` PUTs the file to a presigned URL from Rust (no CORS) and returns the waveform; `discard_recording` deletes the folder once the server has confirmed the upload, so a failed upload can be retried. `recording_state` says whether this computer is recording a meeting, holds a saved recording, or neither. One recording at a time.
- **Webview:** `src/modules/meetings/lib/recorder.ts` runs start (record, then `meetings.start`) and finish (stop, `meetings.end`, `meetings.uploadUrl`, upload, `meetings.uploaded` with the waveform, discard) in the background, in one store per meeting read with `useMeetingActivity()`. Finish skips the steps already done, so retrying after a failure picks up where it stopped. The meeting page polls every 3 s while a meeting is live or processing.
- **Host only:** whoever created the meeting records it on their computer. Members see its status and get the audio and summary afterwards.
- **Auto-start:** `hooks/use-auto-start.ts` (mounted in `AppLayout`) starts the host's next scheduled meeting at its time with the same `startMeeting` as the Start button, and says so in a toast. Only while the app is open, at most `AUTO_START_GRACE_MS` (10 min, `meetings.constants.ts`) late, never while another of theirs is live, and never again after a failed start (Start retries). The scheduled panel says when it will start by itself.

## Desktop pitfalls

Learned shipping Rehearse (`hanzlah101/rehearse`) on all three platforms. Most only show in release builds: `tauri dev` ignores bundle settings (signing, minimum version, entitlements) and macOS asks for permissions on behalf of the terminal, so build a release bundle before tagging.

- **macOS identity:** permissions follow the code signature. Keep the stable self-signed certificate (Deployment); never ship an unsigned bundle (no sealed resources: macOS calls a downloaded copy "damaged", with no way past it). `NSMicrophoneUsageDescription` (`Info.plist`) must stay, or asking for the microphone crashes the app; the `com.apple.security.device.audio-input` entitlement must stay, or the hardened runtime records silence.
- **Secrets on disk:** the Clerk session lives in `tauri-plugin-store`'s file, not the Keychain or a keyring: the Keychain re-prompts after every ad-hoc-signed update, and many Linux desktops have no Secret Service, so saving failed and so did sign-in.
- **Windows microphone:** no prompt, but Settings can turn it off for desktop apps and the app then records silence; check it (Permissions) instead of assuming access. Keep `windows_subsystem = "windows"` in `main.rs`, or a console window opens beside the app.
- **Windows installers:** NSIS only. An MSI's version must be numeric, so a prerelease version (`0.2.0-beta.1`) breaks the build; `bundle.targets` is listed, never `"all"`.
- **Linux webview:** WebKitGTK plays AAC only with GStreamer's plugins (the `.deb`/`.rpm` recommend them, the AppImage bundles them). Its user agent can claim to be Safari on macOS, so platform checks use `__REPLAY_OS__`, never the user agent.
- **Linux audio:** system audio is the default output's monitor through the PulseAudio protocol, which PipeWire also serves; a bare ALSA system can't record "Them".
- **Webview origins:** `tauri://localhost` on macOS and Linux, `http://tauri.localhost` on Windows, whose IPC is `http://ipc.localhost` (keep it in the CSP's `connect-src`). API calls go through `tauri-plugin-http` (Rust), so origins never meet CORS.
- **Native code:** every C/C++ dependency (today `fdk-aac`) must compile on all three; CI builds and tests Rust on each. When whisper.cpp arrives, x86 release builds need `GGML_NATIVE=OFF` with `GGML_AVX`/`AVX2`/`FMA`/`F16C` on, or it's tuned to the CI runner's AVX-512 and crashes users' CPUs.

## Auth

Clerk handles sign-in. All paths below are in `apps/desktop`.

- **Why the plugin:** the packaged app runs on the `tauri://` origin, where webview cookies don't work. `tauri-plugin-clerk` (community, 0.1.x) sends Clerk's requests through Rust (`tauri-plugin-http`) using Clerk's Native API, and keeps the session in `tauri-plugin-store` across restarts. Native API must stay enabled for the Clerk app (Dashboard → Native applications).
- **Provider:** `src/modules/auth/components/auth-provider.tsx` loads Clerk once with `initClerk({ telemetry: false })` and wraps the app in `ClerkProvider` (shadcn theme from `@clerk/ui`). It shows the splash while loading and an error if Clerk can't connect. Clerk's routing options (`CLERK_ROUTING` in `lib/clerk.ts`: `routerPush`, `afterSignOutUrl`, `taskUrls`) go to `initClerk` too, because `ClerkProvider` doesn't pass its own to an instance that's already loaded; without them Clerk navigates with `window.location` and reloads the app. Use `@clerk/react` hooks and components (`useAuth`, `useUser`, `<Show>`) anywhere below it. The signed-in header (`modules/common/components/app-layout.tsx`) holds the `OrganizationSwitcher` and the `UserButton`.
- **Screens:** custom sign-in (password, then a second factor), sign-up (email code) and password reset on Clerk's Core 3 hooks (`useSignIn` / `useSignUp`), in `src/modules/auth/`. Clerk's prebuilt `<SignIn>` isn't used.
- **Keys:** `apps/desktop/.env.local` (git-ignored, written by `bunx clerk@latest init` / `env pull`) holds `VITE_CLERK_PUBLISHABLE_KEY`. `src-tauri/build.rs` embeds it at compile time. `CLERK_SECRET_KEY` belongs only in `apps/web/.env.local` (see `apps/web/.env.example`), never in the desktop app.
- **Network allowlist:** the CSP in `tauri.conf.json` and the `http:default` scope in `capabilities/default.json` allow only Clerk's development host (`*.clerk.accounts.dev`). The `http:default` scope also allows the local API (`http://localhost:3001`) and the production one (`https://replay.hanzlah.com`, plus `https://34-10-169-211.sslip.io` for v0.1.0). The CSP's `media-src` allows `*.r2.cloudflarestorage.com`, so the meeting page plays recordings from presigned URLs. For production, add the production Clerk host to both, and the API's host to the scope (and set `VITE_API_URL`).
- **Social sign-in** (Google, GitHub, LinkedIn): providers refuse the webview, so `modules/auth/lib/social-sign-in.ts` runs Clerk's native OAuth flow through the system browser. `src-tauri/src/oauth.rs` (`sign_in_with_browser`) opens the provider and listens on `127.0.0.1:1422/oauth-callback` for Clerk's redirect; the `rotating_token_nonce` it returns completes the sign-in, and a new user's sign-in transfers to a sign-up. A production instance must allowlist that URL (Dashboard → Native applications).
- **Organizations:** every user works inside one. Organizations are on with "membership required" (`force_organization_selection`), so a session without an active organization is _pending_ (task `choose-organization`): `clerk.session` is set but `isSignedIn` is false. The guards in `modules/auth/lib/guards.ts` read `session` and `organization`. `(app)` needs both, `/create-organization` needs a session, and `(auth)` needs no session. `App` reruns them when either ID changes. `goHome` and `taskUrls` send a pending session to `/create-organization`. Returning users keep their last active organization. The switcher's "Create organization" opens our page; managing members uses Clerk's modal. Clerk is the source of truth for organizations and members; our database stores only their IDs.
- **Billing:** Replay is paid only: $20 a month per organization, everyone in it included, through Clerk Billing (organization billing on; plan `replay`, `REPLAY_PLAN = "org:replay"` in `apps/web/src/server/modules/billing/billing.constants.ts`; Clerk's automatic free plan `free_org` is hidden). Without the plan (`has({ plan: REPLAY_PLAN })`, from the session token's claims), `AppLayout` shows the home page's skeleton under `SubscribeDialog`, which can't be closed, and fetches nothing. There an admin (`org:sys_billing:manage`) subscribes in Clerk's checkout drawer; anyone else is told to ask an admin or switch organizations. When `useSubscription` sees the plan active, the dialog reloads the session so the token carries it, and the app opens. `App`'s Clerk listener also compares `isSubscribed`, so cached data is dropped when the plan changes. The dialog isn't modal in Base UI's sense, because a modal dialog would make Clerk's checkout drawer (portaled outside it) inert. Cancelling and invoices live in the organization profile's Billing tab (Clerk's). The development instance uses Clerk's shared test gateway (card 4242 4242 4242 4242); production needs a Stripe account connected in the dashboard. Checkout loads Stripe in the webview, so the CSP allows `js.stripe.com`, `hooks.stripe.com`, `api.stripe.com`, `m.stripe.network` and `*.stripe.com` images.
- **Limits:** magic links don't work.
- **Clerk app:** `app_3NLlPEbGE1ue8qJgPDMmQbHrdnY` (development instance only so far).

## Landing page

All paths below are in `apps/web`.

- **Install:** the page offers one way in, a command, never an installer link (the builds aren't signed or notarized, and a browser download gets Gatekeeper's or SmartScreen's warning). `InstallCommand` shows it in tabs (macOS, Windows, Linux) opened on the visitor's OS, each with a one-line hint; requirements (macOS 15+ on Apple silicon, 64-bit Windows, x86_64 Linux) are checked by the scripts, not listed on the page. `curl -fsSL <site>/install.sh | sh` (macOS, Linux): `src/install/install.sh` on macOS checks for macOS 15+ on Apple silicon, downloads `/download/macos`, mounts it, copies `Replay.app` to /Applications and opens it; on x86_64 Linux it installs `/download/linux-deb` with apt, `/download/linux-rpm` with dnf or zypper, or else puts `/download/linux-appimage` in `~/.local/bin`. `irm <site>/install.ps1 | iex` (Windows): `src/install/install.ps1` downloads `/download/windows` (the NSIS setup) and runs it. curl and `Invoke-WebRequest` don't mark downloads, so neither warning shows. `/download/<id>` (`routes/download.$id.ts`, ids and file endings in `DOWNLOADS`, `landing.constants.ts`) redirects to the latest GitHub Release's file, or the releases page if there is none. Copy says Replay runs on Mac, Windows and Linux generically and sparingly (the meta description, one FAQ answer, the install tabs, the footer); elsewhere it says "your computer".
- **Site URL:** `VITE_SITE_URL` (default `http://localhost:3001`) fills the install command, the script and the share card's absolute URLs. Set it in production.
- **Look:** light and dark. Tokens live in `src/styles.css` (Tailwind v4): base values in `:root` (light) and `.dark`, Tailwind names in `@theme inline`; components never hard-code colors. An inline head script (`modules/landing/lib/theme.ts`, run from `routes/__root.tsx`) sets `.dark` before first paint from the saved choice (`theme` in localStorage) or the system's, and keeps following the system while nothing is saved. The header's toggle flips it with a view transition: the new theme blooms from the button as a feathered circle (a radial-gradient mask on `::view-transition-new(root)`) that comes into focus from a slight blur, 900 ms. Bricolage Grotesque for headings, Inter for text, as in the desktop app. Their `@font-face` rules live in `styles.css` (latin and latin-ext files from Fontsource, `font-display: block`), not Fontsource's CSS, whose `swap` painted the hero in three fonts on one load; `routes/__root.tsx` preloads both latin files, and `server.ts` serves `/assets/*` (content-hashed) with a year's immutable cache. Buttons are the desktop app's (`src/components/ui/button.tsx`, its `default`, `outline` and `ghost` variants and skeuo shadows); links take its look through `buttonVariants`. Panels (`surface`) are the desktop Card's look. The shadcn lint rules apply: dynamic values go through CSS custom properties (`h-(--peak)`), not inline styles; em-sized pieces of display type get a utility in `styles.css`.
- **Motion:** Motion (`motion/react`), under `MotionConfig reducedMotion="user"`. The hero's load sequence is CSS (`animate-rise`, staggered with `--delay`) so it plays before hydration; below the fold, sections reveal once in view through `RevealGroup` / `RevealItem` (`components/reveal.tsx`) and the `reveal` / `stagger` variants in `lib/motion.ts`. Reveal elements carry `data-reveal`, which `@media (scripting: none)` shows without JavaScript. Scroll-linked values reach classes as CSS variables (`rotate-x-(--tilt)`). The hero's app window tilts flat as the page scrolls, with notes floating past (xl only); its demo starts playing once in view. Feature tiles play their drawing once in view. Reduced motion keeps fades and drops movement, autoplay and tickers.
- **Sections:** hero with the install command and a working miniature of a meeting page (play, seek, topics, notes tabs), a scroll-drawn "how it works" (`signal-paths.tsx`, motion `useScroll` + `pathLength`; static under reduced motion), features, privacy (what leaves the computer), pricing ($20 a month per organization, everyone included, as in Billing; `PRICE_PER_MONTH`), FAQ, closing install. Copy must describe only what ships; future features stay in the FAQ's "What's coming next?".
- **Artwork:** generated images converted to WebP with `cwebp`, with a 1200px variant each for small screens: a dark version (black field, blended with `screen`) and a `-light` one (white field, `multiply`), swapped by `ThemedArt`. The blend sits on `ThemedArt`'s own wrapper, and the section around it needs a background (`bg-ink`), or the blend has nothing to mix with. The share card is `og.jpg` (1200×630).

## Server

All paths below are in `apps/web`.

- **Stack:** TanStack Start (Vite), oRPC (`RPCHandler` at `/api/rpc`), Drizzle with `postgres-js`, `snake_case` columns. Postgres 18 runs in Docker (`compose.yaml` at the repo root, `postgres:18.2-alpine3.23`); IDs default to Postgres's native `uuidv7()`.
- **Env:** `src/server/env.ts` validates `DATABASE_URL`, `VITE_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `GEMINI_API_KEY` and the R2 settings (`R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`) with zod; see `.env.example`. `vite.config.ts` and `drizzle.config.ts` load `.env` / `.env.local` with Vite's `loadEnv`, because `bun run` doesn't pass env files to Node tools. `src/server/**` never reaches a browser bundle (Start's import protection), except `*.schemas.ts`.
- **Auth:** every procedure but public ones uses `protectedOS` (`src/server/orpc.ts`). The desktop sends its Clerk session token as a bearer token; Clerk's `authenticateRequest` verifies it. It also requires the organization's Replay plan (`has({ plan: REPLAY_PLAN })`) and otherwise throws `PAYMENT_REQUIRED` (402); the desktop's oRPC client then reloads the Clerk session, so the app shows the subscribe dialog. A procedure reads and writes only the token's active organization (`context.organizationId`), never an organization the client names.
- **Desktop client:** `modules/common/lib/orpc.ts` sends requests through `tauri-plugin-http` (Rust, so no CORS) to `VITE_API_URL` (default `http://localhost:3001`). Its type comes from `AppRouter`, so desktop's `tsc` also typechecks the server code.
- **Meetings:** a meeting moves scheduled → live → processing → ready (or failed, when the summary couldn't be written); only a scheduled one can be cancelled. `meeting_members` lists who can see it: the host (`createdBy`) and everyone they added, each checked against Clerk to be in the organization. Every procedure finds the meeting only if the caller is a member (otherwise `NOT_FOUND`), and only the host can update, cancel, start, end or upload. Title and time change only while it's scheduled; members change any time before it's cancelled. Status moves are conditional updates, so two racing calls can't both make the same move.
- **Audio:** the bucket is private. `src/server/storage.ts` signs requests to R2's S3 API with `aws4fetch` (region `auto`): `meetings.uploadUrl` returns a presigned PUT (1 h) for `<org>/meetings/<id>.m4a`, `meetings.uploaded` checks the object exists (HEAD) before recording its key, and stores the waveform in `meetings.waveform` (jsonb), and `meetings.get` returns a presigned GET (6 h) as `audioUrl`. The bucket needs no CORS rule: uploads go through Rust and the `<audio>` element doesn't need CORS.
- **Summary:** after the upload, `meetings.summary.ts` sends the recording to Gemini's Files API (`uploadFile`) and asks `gemini-flash-latest` for schema-checked notes, then marks the meeting ready or failed. The stored shape (`MeetingSummary`) is `spokenLanguage`, `overview`, `topics` (title, points, start), `decisions`, `actionItems` (task, owner, due, moment) and `openQuestions`; each moment is seconds into the recording, or null. The prompt follows Gemini's guidance: XML-tagged system instructions, the audio first and the task last. Notes are always in English whatever was spoken; a decision or action item needs an explicit commitment; owners and due dates only as said, never guessed from the invite list; timestamps are `MM:SS` and are dropped when past the recording's end (`meetings.timestamps.ts`). The model-facing zod schema is ordered for generation (overview last), since `@ai-sdk/google` sends it as `responseJsonSchema`. The model also writes `narration`, a 60–150 word script for the ear (not stored); Gemini TTS reads it and the WAV goes to `<org>/meetings/<id>.narration.wav`, its key in `meetings.narrationKey` and its outline in `meetings.narrationWaveform` (`meetings.waveform.ts` reads the WAV the way the recorder measures peaks), and `meetings.get` returns a presigned `narrationUrl`. A failed narration only logs: the meeting is still marked ready, without one. The meeting page ends with a Recap section (`meeting-recap.tsx`) that plays it on its own waveform; `useMeetingPlayer` lets one player play at a time, so either pauses the other. It runs in the server process, not a queue: a restart mid-summary leaves the meeting processing. `meetings.retrySummary` tries a failed one again.
- **Lists:** both show only the caller's meetings, take an optional title `query` (case-insensitive `ILIKE`, wildcards escaped) and return `MeetingListItem`s (overview, length, a 28-bar outline, member IDs). `meetings.upcoming` returns live then scheduled meetings, soonest first (at most 50). `meetings.list` returns the rest, newest first by `coalesce(started_at, scheduled_for)` then ID, paginated with a keyset cursor `{ at, id }`, not offsets, as `{ items, nextCursor, total }` (`total` counts every match, across pages). The desktop reads them in `useMeetingLists`: upcoming polls while one is live, the past list (`useInfiniteQuery`) polls while one is processing and loads the next page when a trigger under it scrolls near view.
- **Search:** the home page's search box (`MeetingSearch`) updates on every keystroke; the list searches for the value debounced by `SEARCH_DEBOUNCE_MS` and keeps the previous results on screen while the next ones load.
- **OAuth:** social sign-in stays on the desktop's loopback listener (`127.0.0.1:1422`), the standard for native apps. The web app is not in that flow.

## Deployment

- **Versions:** semver, one number for the whole repo, in `apps/*/package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json` together. Release by tagging `main` with `v<version>` (first: `v0.1.0`); the release workflow fails if the tag and `tauri.conf.json` differ.
- **CI** (`ci.yml`, every PR and push to main): `bun check`, `bun typecheck`, both apps' `bun test`, and `cargo fmt --check` / `cargo clippy -D warnings` / `cargo test` on macOS, Windows and Linux.
- **API** (`deploy-api.yml`, on push to main touching the web app, `deploy/` or the lockfile, or by hand): builds `apps/web/Dockerfile` (Bun; `vite build`, then `server.ts` serves `dist/client` and hands the rest to Start's fetch handler), with `VITE_SITE_URL=https://$API_HOST` as a build argument (Vite bakes it in), pushes `ghcr.io/hanzlah101/replay-web:<sha>`, copies `deploy/` to the VM, sets `IMAGE` in its `.env`, and runs `docker compose pull && up -d`. The `migrate` service (`scripts/migrate.ts`, drizzle-orm's migrator, since drizzle-kit is a dev dependency) applies new migrations before the API starts. The job then waits for a 401 from `https://$API_HOST/api/rpc`.
- **VM:** Compute Engine `replay-api` (e2-small, Debian 12, `us-central1-a`) in GCP project `gdp-event-juxhfl`, static IP `34.10.169.211`, firewall rules `replay-allow-http(s)`. The site and API are at `https://replay.hanzlah.com` (a CNAME at Namecheap to `34-10-169-211.sslip.io`, which resolves to the IP). Caddy gets Let's Encrypt certificates for `API_HOST` and for `34-10-169-211.sslip.io`, which the v0.1.0 desktop app still calls; drop that name once no one runs v0.1.0. Secrets live only in `/opt/replay/.env` (mode 600, user `deploy`): the variables in `apps/web/.env.example` except `DATABASE_URL` (compose builds it), plus `API_HOST`, `IMAGE` and `POSTGRES_PASSWORD`. Postgres data is the `postgres` Docker volume. SSH: `ssh -i ~/.ssh/replay-deploy deploy@34.10.169.211`.
- **GitHub settings:** variables `API_HOST`, `DEPLOY_HOST`, `DEPLOY_USER`, `VITE_CLERK_PUBLISHABLE_KEY`; secret `DEPLOY_SSH_KEY`.
- **Desktop** (`release-desktop.yml`, on a `v*` tag): creates a draft release, builds with `tauri-action` on macOS (Apple silicon: `.dmg`), Windows (x64: NSIS `-setup.exe` only) and Linux (x86_64 on Ubuntu 22.04: `.deb`, `.rpm`, `.AppImage` with GStreamer bundled), all with `VITE_API_URL=https://$API_HOST`, uploads each to the draft, and publishes it once all three built (not a prerelease: the site's `/download/<id>` reads GitHub's latest release, which skips drafts and prereleases). macOS builds are signed with a self-signed certificate (below), or ad-hoc (`signingIdentity: "-"`) without it, never notarized; Windows builds aren't signed. The install commands avoid both warnings. Linux packages recommend the GStreamer plugins (`gstreamer1.0-plugins-good`, `-libav`) WebKitGTK needs to play AAC. The API host must also be in the `http:default` scope (`capabilities/default.json`).
- **macOS signing certificate** (free, once): macOS keys the microphone and Screen & System Audio Recording grants to the code signature, and an ad-hoc signature changes with every build, so without this every update asks again (and screen recording needs a restart). Create it in your own terminal and add the secrets `MACOS_SIGNING_CERTIFICATE` (base64 of the `.p12`) and `MACOS_SIGNING_CERTIFICATE_PASSWORD`; the release workflow imports it into a temporary keychain and passes its hash as `APPLE_SIGNING_IDENTITY` (Tauri's `APPLE_CERTIFICATE` only resolves Apple-issued names). Keep the `.p12` and password in a password manager: a new certificate makes macOS ask once more.
  ```sh
  openssl req -x509 -newkey rsa:2048 -days 3650 -nodes -keyout replay-signing.key -out replay-signing.crt -subj "/CN=Replay" \
    -addext "keyUsage=critical,digitalSignature" -addext "extendedKeyUsage=critical,codeSigning" -addext "basicConstraints=critical,CA:false"
  openssl pkcs12 -export -keypbe PBE-SHA1-3DES -certpbe PBE-SHA1-3DES -macalg sha1 -inkey replay-signing.key -in replay-signing.crt -out replay-signing.p12
  base64 -i replay-signing.p12 | pbcopy
  ```
- **v0 limits:** Clerk's development instance (and its test Billing gateway); production shares the R2 bucket with development (keys are per organization and meeting, so they don't collide).

## UI

All paths below are in `apps/desktop/src`.

- **Tokens:** every color, gradient stop, shadow and animation is a token in `index.css`. Base values live in `:root` and `.dark`; Tailwind names live in `@theme inline`. Components never hard-code colors: add a token instead. Derive shades from base tokens with `color-mix(in oklab, ...)` (see `--color-primary-highlight` / `-shade`) so they follow light and dark.
- **Theme:** `next-themes` owns it. `ThemeProvider` in `main.tsx` sets the `.dark` class on `<html>`, follows the system by default, saves the choice under the `theme` storage key and turns transitions off while switching (`disableTransitionOnChange`). Read and change it with `useTheme()` (`resolvedTheme`, `setTheme`); never toggle the class by hand. `main.tsx` also applies the saved theme before the first render, because next-themes only applies it in an effect in a client-only app: keep that in sync if the storage key or attribute changes.
- **Components** live in `components/ui`. Add one with `bunx shadcn@latest add <component>` (run in `apps/desktop`), then convert it to an arrow function and restyle it to match. Keep shadcn's variant names (`default`, `secondary`, `outline`, `ghost`, `link`, `destructive`) so other shadcn components that use them keep working; add new variants beside them.
- **Call sites** pick variants; they do not restyle a component's colors with classes (`@shadcn/lint` blocks this). Need a new look? Add a variant to the component.
- **Button style** (Untitled UI inspired, skeuomorphic):
  - Filled variants use a top-to-bottom gradient (`bg-linear-to-b/oklab from-*-highlight to-*-shade`) and `shadow-skeuo-solid`. Light variants use `shadow-skeuo`.
  - Borders are inset rings (`inset-ring`), not `border`, so every variant has the same size.
  - Hover fades in a sheen on the `after:` layer (opacity transition), because gradients cannot transition.
  - Press scales to 97% over 200 ms ease-out. Only filled variants add the inset `shadow-skeuo-pressed`; light variants (secondary, outline, destructive outline) do not.
  - Busy buttons use the `loading` prop: it shows the spinner, keeps the width and the accessible name, and blocks presses.
- **Spinner** (`components/ui/spinner.tsx`): macOS-style bars turning in steps. The bar count in `spinner.tsx` must match `steps(...)` in `--animate-spinner` (currently 12 bars, 0.7 s per turn). It inherits `currentColor` and takes a size class.
- **Icons:** Hugeicons (`@hugeicons/react` + `@hugeicons/core-free-icons`). A Vite plugin (`vite.config.ts`) rewrites icon imports to per-icon modules, so only icons in use are bundled. Brand marks are SVG components in `components/icons/`, colored with `--brand-*` tokens. Inside a button, mark icons `data-icon="inline-start"` or `"inline-end"` so padding adjusts. Icon-only buttons need an `aria-label`.
- **Motion:** animate only in response to the user (hover, press, open); the spinner and the skeleton pulse are the exceptions. Loading lists show skeletons that match the real item's size (see `MeetingRowSkeleton`, which shares its columns with `MeetingRow`), not a spinner. Respect `motion-reduce`.
- **Title bar:** on macOS the window hides its title bar (`titleBarStyle: "Overlay"`); the traffic lights float over the app toolbar, which leaves room for them and is a `data-tauri-drag-region`. Screens without a toolbar get a fixed drag strip from `RootLayout`. Windows and Linux keep their native title bar, so both are macOS-only (`IS_MACOS`, `lib/platform.ts`, from `window.__REPLAY_OS__`, which Rust sets before the page loads). Dragging needs `core:window:allow-start-dragging`.
- **Browser surfaces:** `accent-color`, `caret-color` and `::selection` follow the primary; no overscroll bounce.
- **Player:** wavesurfer draws in a shadow root; its hover line and label are styled through `.waveform ::part(...)` in `index.css`. Canvas colors are read from hidden elements' text color and reapplied when the theme class changes. Space plays and pauses anywhere outside a control.
- **Cards and dialogs:** `Card` (`size` default, `sm`, or `flush` for edge-to-edge row lists) uses the outline button's surface (gradient, inset ring, `shadow-skeuo`). `Dialog` floats on `shadow-overlay` over a `scrim` backdrop. The popup is a column capped at the window's height: `DialogHeader` and `DialogFooter` stay put and only `DialogBody` (a fading `ScrollArea`) scrolls. A dialog form puts its `<Form id>` in the body and its `FormSubmit form={id}` in the footer.
- **Checkbox:** an input-like well that fills with the primary gradient (faded in on `before:`, `shadow-check`) and draws its tick in; unchecking only fades the tick.
- **Toasts:** Base UI Toast (`components/ui/toast.tsx`): one `toastManager`, mounted by `ToastProvider` in `main.tsx`, bottom right, above dialogs. `FormAlert` (and so `FormError`) shows a form's or request's error as an error toast instead of inline, so it's seen wherever the form has scrolled; it renders nothing and closes its toast when the form goes away. Field errors stay under their fields.
- **Copy:** never name the AI vendor on screen (Gemini, Google): the UI says "the agent". The "Google" sign-in button is the only exception.
- **Easing:** `--ease-out` in `index.css` replaces Tailwind's default with a strong curve (`cubic-bezier(0.23, 1, 0.32, 1)`); never `ease-in` on UI.
- **Scrolling lists:** `ScrollArea` (Base UI) fades its edges where content hides past them (the `scroll-fade` utility in `index.css`); `variant="inset"` frames a list. Cap it with `max-h-*`.
- **Form motion:** `FormReveal` opens or closes a form row (height and margin together); `FormSubmit` slides between labels when its text changes. `style` may set CSS custom properties (`src/css-properties.d.ts`) for classes like `w-(--name-w)`.
- **Dates:** `DateTimePicker` (`components/ui/date-time-picker.tsx`) and `Calendar` are React Aria Components styled like the rest: a segmented input (type or arrow-key each part) with a calendar button, and a popover holding the calendar, a time field and Done. `DateTimeFormField` binds one to a `datetime-local` string field. `DialogContent` wraps its body in React Aria's `UNSAFE_PortalProvider`, so React Aria overlays render into the dialog (its focus trap and outside-press handling count them as inside), and the body scrolls instead of the popup so they aren't clipped.
