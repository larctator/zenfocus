# ZenFocus — Tasks

> Executable backlog derived from [plan.md](./plan.md). `[P]` = parallelizable (no dependency on an
> unfinished sibling). Each task names the requirement(s)/article it satisfies.

---

## M1 — Scaffold (runs locally) — ✅ COMPLETE (2026-07-07)
- ✅ **T-101** Create new Vite + React 19 + TS + Tailwind 4 project in this directory; port `index.html`. → *runs-local*
- ✅ **T-102** `[P]` Keep dependencies minimal: no server or AI SDKs. → *Constitution I, VIII* — fresh minimal deps only.
- ✅ **T-103** `[P]` Minimal `vite.config.ts`; confirm no env vars required. → *Constitution I* — **zero env vars**.
- ✅ **T-104** `[P]` Set `package.json` name to `zenfocus`. → *Constitution I*
- ✅ **T-105** Set up Vitest + Testing Library + jsdom; add `npm test`. → *Constitution VII* — Vitest 3 + jsdom; `formatTime` has 4 passing tests (starts T-201).
- ✅ **T-106** Verify clean `npm install && npm run dev` + `npm run lint`. → *runs-local* — install clean (0 vulns), lint clean, build OK (2076 modules, 1.2s), dev serves HTTP 200.

## M2 — Extract & test core logic — ✅ COMPLETE (2026-07-07)
- ✅ **T-201** `[P]` `lib/time.ts`: `formatTime`, `getDuration`, `remainingSeconds(endTs)`, custom clamp, date/time/label helpers — pure. + 16 tests. → *FR-1..3, AC-10*
- ✅ **T-202** `[P]` `lib/storage.ts`: single localStorage home, validation, malformed→defaults, `schemaVersion` envelope, import parser w/ legacy mode-inference. + 12 tests. → *FR-22..23, AC-7*
- ✅ **T-203** `lib/session.ts` (pure) + `hooks/useSessionLog.ts`: `beginSession/completeSession/failActiveSession`; single fail path. + 10 tests. → *FR-11..14, AC-2..4*
- ✅ **T-204** Derive per-mode tallies from `completedSessions` via `deriveTallies` (no `zen_focus_stats`). + tests. → *FR-15..17 (Q3), AC-2*
- **Result:** 38 tests passing, lint clean, build green. Added `mode` to `SessionLog` and `ActiveSession` type; test-only in-memory `localStorage` shim in `setupTests.ts` (jsdom build omits it).

## M3 — Timestamp timer — ✅ COMPLETE (2026-07-07)
- ✅ **T-301** `hooks/useTimer.ts`: `endTimestamp` model; start/pause/resume/reset; completion→alarm; dismiss→complete. → *FR-4..5, FR-8..9*
- ✅ **T-302** Recompute on `visibilitychange`; background-accuracy test jumps the wall clock w/o firing the interval and asserts exact remaining. → *FR-6 (Constitution IV), AC-6*
- ✅ **T-303** Active-mode-click guard + mode-switch/custom-edit/reset abandonment; mount recovery (running→Failed, paused→resume). + tests. → *FR-7, FR-12..13, AC-5*
- **Result:** 48 tests passing (10 for the timer), lint clean. Pause-resume-across-reload verified via unmount/remount; `ActiveSession` is the persisted single source of truth for the countdown.
- ✅ **T-303a** Alarm is dismiss-only: `reset` / `changeMode` / `setCustom` are inert while `isAlarming`, so a Completed-only-on-dismissal session (FR-11) can't be recorded Failed from a state the UI never exposes. Spec FR-9 updated. + test. → *FR-9, FR-11*

## M4 — Decompose UI (preserve exact look — Constitution V) — ✅ COMPLETE (2026-07-07)
- ✅ **T-401** `TimerDial` (ring + digits) with motion transitions. → *FR-5, Constitution V*
- ✅ **T-402** `Controls` (play/pause + reset; dropped the prototype's dead "bell" no-op per Art. V/VI). → *FR-4*
- ✅ **T-403** `ModeSelector` (4 modes, custom inputs, derived badges, aria-pressed). → *FR-1..3, FR-15*
- ✅ **T-404** `ActivityLedger` (tabs, date filter, table, empty state) + `AlarmOverlay` visual. + component test (AC-8). → *FR-19..21, AC-8*
- ✅ **T-405** `App.tsx` reduced ~730 → ~90 lines of composition; responsive layout preserved. → *FR-26*
- **Pulled forward here** (ledger owns them naturally): `lib/export.ts` + `lib/download.ts` → JSON export/import round-trip (FR-22..23, AC-9) and Markdown export **with Duration column** (Q5/T-504). Reset-stats uses native `confirm` (FR-18/Q4 satisfied; styled dialog is an optional M5 upgrade).
- **Result:** 54 tests passing, lint clean, build green; verified live — Swiss look faithful, timer counts accurately (background-throttle catch-up observed).

## M5 — New behaviors (resolved decisions) — ✅ COMPLETE (2026-07-07)
- ✅ **T-501** Ported `lib/alarm.ts` (Web Audio A5 pulse; typed pulse-timer field, `stop()` clears before teardown, single reused + `unlock()`-able AudioContext) + `lib/notify.ts` (Web Notification + tab-title flash, graceful deny). Wired via an `isAlarming` effect in `App`; `useTimer.start()` unlocks audio + requests permission on the user gesture. + alarm/notify tests. → *FR-8..10 (Q1)*
- ✅ **T-502** Pause-resume across reload. — done in M3.
- ✅ **T-503** Confirmation before Reset Timer Stats. — done in M4 (native `confirm`).
- ✅ **T-504** Duration column in Markdown export. — done in M4.
- ✅ **T-505** Honor `prefers-reduced-motion` via `<MotionConfig reducedMotion="user">` in `main.tsx`. → *Constitution VI*
- **Result:** 60 tests passing, lint clean, build green. Live audio + notification verification deferred to M7 (needs a real audio device + notification permission).

## M6 — Help panel without drift — ✅ COMPLETE (2026-07-15)
- ✅ **T-601** `HelpPanel` replaces the prototype's hand-written overlay. Focus-mode facts come from live `TIMER_CONFIGS`; behavior sections are **generated from `spec.md`** at build time (`spec.md?raw` → `lib/specSummary.ts` parser). + parser tests (deterministic fixture + real-spec smoke). Verified live in browser. → *FR-27, Constitution III*
- **Result:** 65 tests passing, lint clean, build green. Parser joins wrapped requirement lines and excludes sub-bullets so entries read as complete sentences.

## M7 — Verify — ✅ COMPLETE (2026-07-15)
- ✅ **T-701** Full acceptance suite (AC-1..10) mapped to green tests; see [verification.md](./verification.md). Fixed AC-7 spec drift (referenced the removed `zen_focus_stats` → now `zen_focus_history`). → *spec §4*
- ✅ **T-702** Live browser smoke: drove a real 3s custom timer → overlay + tab-title flash "⏰ Time's up!" fired; completion recorded nothing until dismissal; dismiss → 1 Completed row + badge + reset. → *FR-8..11, FR-17*
- ✅ **T-703** Manual checks on a real machine, all passed 2026-12-09 (documented in verification.md): audible beep, beep-after-background, OS notification prompt, Finder file round-trip, Reduce-Motion.
- **Result:** 65 tests passing, lint clean, build green; happy path verified end-to-end in-browser.

## M8 — Publish + deploy
- ✅ **T-801** `git init`, `.gitignore` (node_modules, dist, **any secrets**), initial commit.
- ✅ **T-802** Confirm no secrets in tree; create GitHub repo (private until Pages is enabled); push (SDD docs included).
- **T-803** *(workflow + Vite `base` in place; awaiting public repo + first deploy)* **Deploy to GitHub Pages** (decided 2026-07-07): set Vite `base: '/<repo>/'`, add a Pages build/deploy GitHub Actions workflow; the bookmarkable Pages URL is the canonical access origin.

---

### Suggested first sprint
T-101 → T-106 (get it running locally), then T-201/T-202 in parallel. Everything downstream builds on
a green local scaffold + tested pure logic.
