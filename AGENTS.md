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

- **Private:** audio, transcripts and notes never leave the device. Network calls are limited to Clerk (sign-in), our own API (`apps/web`) for organization-shared metadata such as meeting titles and times, the one-time speech model download from Hugging Face (nothing is sent), and approved ticket content sent to Jira. Never send audio, transcripts or notes to the API.
- **On-device AI only:** speech-to-text, LLM and text-to-speech run locally on open models. No paid AI API, ever ($0 AI cost).
- **Agentic but supervised:** the agent verifies evidence, rejects hallucinated items, retries invalid output, deduplicates, and waits for human approval before acting.
- **Consent:** show a recording indicator and a consent banner; offer a consent message to paste into the meeting chat; allow deleting raw audio/video after processing.
- **Resilient pipeline:** each stage caches its output, so a failed stage can be retried without redoing earlier stages.
- **Hardware target:** Apple Silicon Mac with 16 GB RAM. The LLM runs after the meeting, not during, so it does not compete with live transcription.

## Non-goals (MVP)

Cloud sync, multi-device, meeting bots, trained speaker diarization, AI-generated video, mobile apps.

## Rough pipeline

Capture (mic + meeting audio/video, separate streams) → live local transcription with timestamps and `.srt` → post-meeting local LLM (summary, decisions, action items, highlights as schema-checked JSON) → verifier (evidence quote must exist in the transcript, one retry on invalid output, Jira dedupe) → outputs (enhanced notes, recap video via TTS + FFmpeg, ticket approval screen) → local storage (SQLite).

## Tech direction (not final)

- Shell: Tauri v2 desktop app (Rust core + React webview). This replaces the original "browser tab + localhost Python server" idea; native capture is now in reach.
- Auth: Clerk, through `tauri-plugin-clerk` (see the Auth section).
- Server: `apps/web`, a TanStack Start app that serves the landing page, the install script and the API (oRPC at `/api/rpc`). It stores organization data in Postgres through Drizzle. See the Server section.
- Candidate building blocks: whisper.cpp / faster-whisper (STT), Silero VAD, Ollama with a 4–8B Gemma/Qwen-class model (LLM), Kokoro (TTS), FFmpeg (video), SQLite (storage), Jira Cloud REST API (tickets).
- How these are hosted (Rust crates, sidecar binaries, or a local Python service) is still open. Decide per milestone and record the decision here.
- Speech model (decided): whisper.cpp's `ggml-large-v3-turbo-q8_0.bin` (874 MB), downloaded once during onboarding into `<app data>/models/`. See `src-tauri/src/speech_model.rs`.

## Milestones

M1 Capture → M2 Transcribe → M3 Understand (LLM + enhanced notes) → M4 Verify → M5 Recap video → M6 Ship (Jira approval flow, demo).

Open questions: 4B vs 8B LLM quality/speed; Jira vs GitHub Issues for the demo.

## Repo

Bun monorepo.

```
compose.yaml           local services: Postgres 18 (host port 5433)
apps/desktop/          Tauri v2 + React 19 + Vite + TypeScript
  src/                 React UI (React Compiler, Tailwind v4, shadcn/ui on Base UI)
  src-tauri/           Rust core
apps/web/              TanStack Start: landing page and API (port 3001)
  drizzle/             SQL migrations from drizzle-kit, committed
  src/routes/          index (landing), install[.]sh.ts and download.ts (install), api/rpc.$.ts (oRPC handler)
  src/modules/landing/ the landing page: pages/, components/ (one per section), lib/demo-meeting.ts (the sample meeting, with tests), landing.constants.ts
  src/install/         install.sh, served at /install.sh
  public/              logo.svg (favicon), favicon.ico, apple-touch-icon.png, og.jpg (share card), images/ (WebP artwork)
  src/server/          server only: env, db (client, schema), orpc.ts (protectedOS), router.ts (AppRouter), modules/<name>/{<name>.schemas.ts, <name>.router.ts}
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
    (app)/               route.tsx = requireOrganization + AppLayout; index (meetings)
    create-organization.tsx  requireSession; create or pick an organization
  modules/
    auth/
      auth.constants.ts  password and code lengths, OAuth callback URL
      auth.schemas.ts    zod schemas for every auth form
      pages/             one component per route; picks the step (e.g. password, then second factor)
      components/        one form per file, plus layout, provider and shared fields
      lib/               plain logic, no React: Clerk loading, guards, Clerk error mapping, second factor, social sign-in
    common/components/   app shell (app-layout), splash, art panel, tile fan
    common/lib/          orpc.ts (API client: `api`, `orpc` query helpers), query-client.ts
    meetings/            home: the organization's meetings as cards (infinite scroll), or an empty state; the new-meeting dialog; the toolbar's search box and its provider (in AppLayout)
    onboarding/          welcome, permissions and speech model pages; lib/ wraps the Rust permission and model commands, the model download store and the guards
    organizations/       create-organization page, its form and the list of existing memberships
  components/
    ui/                  shadcn / Base UI primitives, and form.tsx (fields bound to TanStack Form)
    icons/               brand marks, one per file
  hooks/                 React hooks only (use-app-form.ts)
  lib/                   app-wide helpers with no React (utils.ts: cn)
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

- **Order:** welcome (first run on this Mac, flag `onboarded` in localStorage) → permissions → speech model → sign-in → organization → app. The root guard (`src/modules/onboarding/lib/guards.ts`) checks permissions on every navigation, and `App` reruns it when the window regains focus, so access revoked in System Settings later sends a signed-in user back to `/permissions`. That screen polls every second and moves on by itself once both are granted.
- **Permissions:** the microphone ("Me") and Screen & System Audio Recording ("Them" and the recap clips). No camera. `src-tauri/src/permissions.rs` reads them through AVFoundation and CoreGraphics and opens the right System Settings pane. macOS can't tell "never asked" from "denied" for screen recording and shows its prompt only once, so the webview remembers having asked (`screen-recording-requested`); after that the button opens System Settings too. It still asks macOS first every time: that prompts again after a `tccutil reset` (which the flag can't see) and is what lists the app in System Settings. A screen recording grant only applies after a restart (`relaunch` command, or macOS's own "Quit & Reopen").
- **Speech model:** `src-tauri/src/speech_model.rs` downloads whisper.cpp's large-v3-turbo (8-bit, 874 MB) from a pinned Hugging Face revision into `<app data>/models/`. It writes to a `.part` file, resumes it with an HTTP range request, and renames it into place only after its SHA-256 matches, so a file at the final path is the checked model (`speech_model_status` checks its size). The download runs on its own task: a second `download_speech_model` call (a reloaded page) joins it and takes over the progress channel. The root guard sends anyone without the model to `/speech-model`, which starts the download by itself and moves on when it's ready. In the webview, `lib/speech-model.ts` holds one download app-wide; read it with `useSpeechModel()`. Changing the model means a new URL, size and hash together.
- **Plists:** `src-tauri/Info.plist` holds `NSMicrophoneUsageDescription` (Tauri embeds it in dev builds too). `src-tauri/Entitlements.plist` adds `com.apple.security.device.audio-input`, which a signed build's hardened runtime needs.
- **Dev builds:** `tauri dev` runs an unbundled binary, so macOS asks for and lists the permissions under the terminal that started it, not Replay. Reset with `tccutil reset Microphone` / `tccutil reset ScreenCapture`.

## Auth

Clerk handles sign-in. All paths below are in `apps/desktop`.

- **Why the plugin:** the packaged app runs on the `tauri://` origin, where webview cookies don't work. `tauri-plugin-clerk` (community, 0.1.x) sends Clerk's requests through Rust (`tauri-plugin-http`) using Clerk's Native API, and keeps the session in `tauri-plugin-store` across restarts. Native API must stay enabled for the Clerk app (Dashboard → Native applications).
- **Provider:** `src/modules/auth/components/auth-provider.tsx` loads Clerk once with `initClerk({ telemetry: false })` and wraps the app in `ClerkProvider` (shadcn theme from `@clerk/ui`). It shows the splash while loading and an error if Clerk can't connect. Use `@clerk/react` hooks and components (`useAuth`, `useUser`, `<Show>`) anywhere below it. The signed-in header (`modules/common/components/app-layout.tsx`) holds the `OrganizationSwitcher` and the `UserButton`.
- **Screens:** custom sign-in (password, then a second factor), sign-up (email code) and password reset on Clerk's Core 3 hooks (`useSignIn` / `useSignUp`), in `src/modules/auth/`. Clerk's prebuilt `<SignIn>` isn't used.
- **Keys:** `apps/desktop/.env.local` (git-ignored, written by `bunx clerk@latest init` / `env pull`) holds `VITE_CLERK_PUBLISHABLE_KEY`. `src-tauri/build.rs` embeds it at compile time. `CLERK_SECRET_KEY` belongs only in `apps/web/.env.local` (see `apps/web/.env.example`), never in the desktop app.
- **Network allowlist:** the CSP in `tauri.conf.json` and the `http:default` scope in `capabilities/default.json` allow only Clerk's development host (`*.clerk.accounts.dev`). The `http:default` scope also allows the local API (`http://localhost:3001`). For production, add the production Clerk host to both, and the API's host to the scope (and set `VITE_API_URL`).
- **Social sign-in** (Google, GitHub, LinkedIn): providers refuse the webview, so `modules/auth/lib/social-sign-in.ts` runs Clerk's native OAuth flow through the system browser. `src-tauri/src/oauth.rs` (`sign_in_with_browser`) opens the provider and listens on `127.0.0.1:1422/oauth-callback` for Clerk's redirect; the `rotating_token_nonce` it returns completes the sign-in, and a new user's sign-in transfers to a sign-up. A production instance must allowlist that URL (Dashboard → Native applications).
- **Organizations:** every user works inside one. Organizations are on with "membership required" (`force_organization_selection`), so a session without an active organization is _pending_ (task `choose-organization`): `clerk.session` is set but `isSignedIn` is false. The guards in `modules/auth/lib/guards.ts` read `session` and `organization`. `(app)` needs both, `/create-organization` needs a session, and `(auth)` needs no session. `App` reruns them when either ID changes. `goHome` and `taskUrls` send a pending session to `/create-organization`. Returning users keep their last active organization. The switcher's "Create organization" opens our page; managing members uses Clerk's modal. Clerk is the source of truth for organizations and members; our database stores only their IDs.
- **Limits:** magic links don't work.
- **Clerk app:** `app_3NLlPEbGE1ue8qJgPDMmQbHrdnY` (development instance only so far).

## Landing page

All paths below are in `apps/web`.

- **Install:** the page offers one way in, `curl -fsSL <site>/install.sh | sh`, never a disk image link. `src/install/install.sh` checks for macOS 15+ on Apple silicon, downloads `/download` (which redirects to the latest GitHub Release's `_aarch64.dmg`, or the releases page if there is none), mounts it, copies `Replay.app` to /Applications and opens it. curl doesn't mark the download, so Gatekeeper doesn't block it. Releases are published on GitHub by hand.
- **Site URL:** `VITE_SITE_URL` (default `http://localhost:3001`) fills the install command, the script and the share card's absolute URLs. Set it in production.
- **Look:** dark only. Tokens and utilities live in `src/styles.css` (Tailwind v4); Bricolage Grotesque for headings, Inter for text, as in the desktop app. Buttons are the desktop app's (`src/components/ui/button.tsx`, its `default`, `outline` and `ghost` variants with the app's dark-theme tokens and skeuo shadows); links take its look through `buttonVariants`. Panels (`surface`) are the desktop Card's dark look. The shadcn lint rules apply: dynamic values go through CSS custom properties (`h-(--peak)`), not inline styles.
- **Sections:** hero with the install command and a working miniature of a meeting page (play, seek, topics, notes tabs), a scroll-drawn "how it works" (`signal-paths.tsx`, motion `useScroll` + `pathLength`; static under reduced motion), features, privacy (what leaves the Mac), pricing ($20 a month, `PRICE_PER_MONTH`), FAQ, closing install. Copy must describe only what ships; future features stay in the FAQ's "What's coming next?".
- **Artwork:** generated images converted to WebP with `cwebp`, with a 1200px variant each for small screens. The share card is `og.jpg` (1200×630).

## Server

All paths below are in `apps/web`.

- **Stack:** TanStack Start (Vite), oRPC (`RPCHandler` at `/api/rpc`), Drizzle with `postgres-js`, `snake_case` columns. Postgres 18 runs in Docker (`compose.yaml` at the repo root, `postgres:18.2-alpine3.23`); IDs default to Postgres's native `uuidv7()`.
- **Env:** `src/server/env.ts` validates `DATABASE_URL`, `VITE_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` with zod. `vite.config.ts` and `drizzle.config.ts` load `.env` / `.env.local` with Vite's `loadEnv`, because `bun run` doesn't pass env files to Node tools. `src/server/**` never reaches a browser bundle (Start's import protection), except `*.schemas.ts`.
- **Auth:** every procedure but public ones uses `protectedOS` (`src/server/orpc.ts`). The desktop sends its Clerk session token as a bearer token; Clerk's `authenticateRequest` verifies it. A procedure reads and writes only the token's active organization (`context.organizationId`), never an organization the client names.
- **Desktop client:** `modules/common/lib/orpc.ts` sends requests through `tauri-plugin-http` (Rust, so no CORS) to `VITE_API_URL` (default `http://localhost:3001`). Its type comes from `AppRouter`, so desktop's `tsc` also typechecks the server code.
- **Lists:** paginate with a keyset cursor, not offsets. `meetings.list` orders by ID (UUIDv7, so newest first), returns `{ items, nextCursor, total }` (`total` counts every match, across pages) and takes `cursor` and an optional title `query` (case-insensitive `ILIKE`, wildcards escaped). The desktop reads it with `useInfiniteQuery` and loads the next page when a trigger under the grid scrolls near view.
- **Search:** the toolbar's search box (`MeetingSearch`) updates on every keystroke; the list searches for the value debounced by `SEARCH_DEBOUNCE_MS` and keeps the previous results on screen while the next ones load.
- **OAuth:** social sign-in stays on the desktop's loopback listener (`127.0.0.1:1422`), the standard for native apps. The web app is not in that flow.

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
- **Motion:** animate only in response to the user (hover, press, open); the spinner and the skeleton pulse are the exceptions. Loading lists show skeletons that match the real item's size (see `MeetingCardSkeleton`, which shares `MeetingCardFrame` with `MeetingCard`), not a spinner. Respect `motion-reduce`.
- **Cards and dialogs:** `Card` uses the outline button's surface (gradient, inset ring, `shadow-skeuo`). `Dialog` floats on `shadow-overlay` over a `scrim` backdrop.
