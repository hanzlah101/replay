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

- **Private:** audio, transcripts and notes never leave the device. Network calls are limited to Clerk (sign-in) and approved ticket content sent to Jira.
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
- Keep Tauri capabilities least-privilege: add only the permissions a feature needs.
- Never log or commit secrets (for example the Jira API token).
- Keep it simple: no speculative abstractions, no scaffolding for later milestones.

## Auth

Clerk handles sign-in. All paths below are in `apps/desktop`.

- **Why the plugin:** the packaged app runs on the `tauri://` origin, where webview cookies don't work. `tauri-plugin-clerk` (community, 0.1.x) sends Clerk's requests through Rust (`tauri-plugin-http`) using Clerk's Native API, and keeps the session in `tauri-plugin-store` across restarts. Native API must stay enabled for the Clerk app (Dashboard → Native applications).
- **Provider:** `src/components/auth-provider.tsx` loads Clerk once with `initClerk({ telemetry: false })` and wraps the app in `ClerkProvider` (shadcn theme from `@clerk/ui`). It shows a spinner while loading and an error if Clerk can't connect. Use `@clerk/react` hooks and components (`useAuth`, `useUser`, `<Show>`) anywhere below it. Header controls live in `src/components/auth-controls.tsx`.
- **Keys:** `.env.local` (git-ignored, written by `bunx clerk@latest init` / `env pull`) holds `VITE_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`. `src-tauri/build.rs` embeds only the publishable key at compile time. Never ship or expose `CLERK_SECRET_KEY` in the app.
- **Network allowlist:** the CSP in `tauri.conf.json` and the `http:default` scope in `capabilities/default.json` allow only Clerk's development host (`*.clerk.accounts.dev`). For production, add the production Clerk host to both.
- **Limits:** social sign-in (OAuth) and magic links don't work in the plugin's built-in sign-in UI. Use email code and password, or build a custom flow.
- **Clerk app:** `app_3NLlPEbGE1ue8qJgPDMmQbHrdnY` (development instance only so far).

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
- **Icons:** `lucide-react`. Inside a button, mark icons `data-icon="inline-start"` or `"inline-end"` so padding adjusts. Icon-only buttons need an `aria-label`.
- **Motion:** animate only in response to the user (hover, press, open); the spinner is the exception. Respect `motion-reduce`.
- **Showcase:** the home screen (`app.tsx`) currently shows every button variant, state and size, and the spinner. Add new variants there.
