# ZenFocus — Implementation Plan

> Derived from [spec.md](./spec.md) and gated by [constitution.md](../memory/constitution.md).
> Every technology choice and refactor below traces to a requirement or a constitutional article.

**Version:** draft-0.1 · **Target platform:** local dev (Node 22+; CI on Node 24); deployable as static files.

---

## 1. Constitution gate check (Phase -1)

| Gate | Result |
| :--- | :--- |
| No-backend | ✅ Plan removes all server/AI deps; app makes zero network calls. |
| Local-first | ✅ All data in `localStorage`, covered by JSON/MD export & JSON import. |
| No-drift | ✅ In-app help is generated from `spec.md` (see §5); behavior changes edit the spec. |
| Timekeeping | ✅ Timestamp-derived remaining time (see §4.2). |
| A11y | ✅ Keyboard + names + non-color status + multi-channel completion (FR-10). |
| Test-first | ✅ Vitest suite maps 1:1 to acceptance criteria (see §6). |
| Simplicity | ✅ Net dependency count drops; each remaining dep justified in §3. |

**No gate violations.** Proceed.

## 2. Target stack

Keep dependencies minimal: no server, AI SDK, or environment configuration.

| Concern | Choice | Rationale |
| :--- | :--- | :--- |
| UI | **React 19** | Already in use; component model fits. |
| Build/dev | **Vite 6** | Fast; static output; simplest local `npm run dev`. |
| Styling | **Tailwind 4** (`@tailwindcss/vite`) | Preserves the Swiss aesthetic (Constitution V) with minimal CSS. |
| Motion | **motion** | Tactile feedback is a spec requirement (FR, Constitution V). |
| Icons | **lucide-react** | Already used; tree-shakeable. |
| Language | **TypeScript ~5.8** | Type-safety for the session/timer logic. |
| Tests | **Vitest + @testing-library/react + jsdom** *(new)* | Constitution VII (test-first). Vitest shares Vite config → low overhead. |

## 3. Dependency changes

**Runtime:** `react`, `react-dom`, `motion`, `lucide-react` only. No server, no AI SDK.

**Dev-only:** `vite`, `typescript`, `tailwindcss`, `vitest`, `@testing-library/react`,
`@testing-library/user-event`, `jsdom`.

**Configuration:** no environment variables and no `.env` file. `vite.config.ts` stays minimal.

> **Result:** the app runs with `npm install && npm run dev` with no secrets. Build output is
> static and host-anywhere.

## 4. Architecture — decompose the god component

The prototype's `App.tsx` (~730 lines) holds all state, timer math, persistence, and UI, with the
"record a failed session" block copy-pasted across four handlers. Target structure:

```
src/
  main.tsx
  App.tsx                 # layout + composition only
  types.ts                # TimerMode, TimerConfig, SessionLog, HistoryDatabase (+ schemaVersion)
  lib/
    alarm.ts              # ZenAlarm (Web Audio) — kept, with a lifecycle-leak fix
    storage.ts            # (new) single home for localStorage keys + read/write + validation
    time.ts               # (new) formatTime, getDuration, timestamp math — pure, unit-tested
    notify.ts             # (new) Web Notification + tab-title flash (FR-10)
  hooks/
    useTimer.ts           # (new) start/pause/reset/tick via endTimestamp; emits completion
    useSessionLog.ts      # (new) start/complete/fail a session; derives per-mode tallies (FR-17)
  components/
    TimerDial.tsx         # progress ring + digits
    Controls.tsx          # play/pause / reset / alarm
    ModeSelector.tsx      # 4 modes + custom inputs + derived badges
    ActivityLedger.tsx    # tabs, filters, table, export/import
    AlarmOverlay.tsx      # completion overlay
    HelpPanel.tsx         # (replaces SpecOverlay) generated from spec.md — Constitution III
```

### 4.1 Session lifecycle (kills the duplication)
`useSessionLog` exposes `beginSession(mode)`, `completeSession()`, `failActiveSession(reason)`. The
four handlers (reset, mode-change, custom-edit, mount-recovery) all call the **one**
`failActiveSession` path — removing the copy-pasted blocks and the class of bugs they invite.

### 4.2 Timestamp-based timer (FR-6, Constitution IV)
On start, store `endTimestamp = Date.now() + remaining*1000` (and `isRunning`). Remaining time is
`max(0, endTimestamp - Date.now())`, recomputed on each tick **and** on tab `visibilitychange`. The
1 Hz interval only drives re-render; it is not the clock. Pausing stores the frozen remaining time.

### 4.3 Alarm fix
Keep the synthesized A5 pulse, but move the pulse `setInterval` off the class instance's untyped
`(this as any)._interval` into a typed field, and guarantee `stop()` clears it before closing the
`AudioContext` (prevents the dangling interval / context-reuse edge cases).

### 4.4 Derived tallies (FR-17)
`useSessionLog` computes `Record<TimerMode, number>` by counting `completedSessions` per type. No
`zen_focus_stats` key. Import updates badges for free.

## 5. In-app help without drift (Constitution III)
Replace `SpecOverlay.tsx` (which already drifted) with `HelpPanel.tsx` whose content is **derived
from `spec.md`** at build time (import the markdown, or generate a small JSON summary from it). The
overlay can never again describe handlers that don't exist.

## 6. Test plan (maps to acceptance criteria)
Unit (pure, fast): `time.ts` (format/duration/remaining math), `storage.ts` (validation, malformed
input → defaults [AC-7]), session-lifecycle reducer (complete vs. fail transitions [AC-2..5]),
tally derivation [AC-2], MD/JSON export shape [AC-9], custom 00:00 guard [AC-10].
Component: mode-selector no-op on active mode [AC-5]; completed/failed tabs show distinct data [AC-8].
Each acceptance criterion in `spec.md` §4 gets at least one named test.

## 7. Milestones (tracked in `tasks.md`)
1. **Scaffold & strip** — new Vite project, remove dead deps/config/env, `npm run dev` green.
2. **Extract logic** — `time.ts`, `storage.ts`, `useTimer`, `useSessionLog` + their tests.
3. **Timestamp timer** — FR-6 + background-accuracy test.
4. **Decompose UI** — split components; preserve exact look.
5. **New behaviors** — notification/title-flash (Q1), pause-resume (Q2), reset confirm (Q4), MD Duration (Q5).
6. **Help panel from spec** — retire `SpecOverlay`.
7. **Verify** — full acceptance run.
8. **Publish** — GitHub repo (docs included) + GitHub Pages deploy.

## 8. Risks
- **Audio autoplay policy:** browsers require a user gesture before `AudioContext` can sound. The alarm is fine (start is a click), but verify resume-after-background still sounds.
- **Notification permission denied:** must degrade to overlay+audio only (FR-10 graceful path).
- **Motion + reduced-motion:** honor `prefers-reduced-motion` to keep Constitution VI intact.
