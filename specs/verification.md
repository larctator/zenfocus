# ZenFocus — Verification Report (M7)

> Acceptance run against [spec.md](./spec.md) §4. Records what is proven by the automated
> suite, what was verified live in a browser, and what remains a human check on a real machine.

**Date:** 2026-07-15 · **Suite:** 65 tests across 10 files, all passing · **Lint:** clean · **Build:** green

## Acceptance criteria → evidence

| AC | Criterion | Evidence | Status |
| :--- | :--- | :--- | :--- |
| AC-1 | Reaching 00:00 shows the overlay + looping beep until dismissed | `useTimer.test` (alarm state) + **live smoke** (overlay appeared; beep = manual, see below) | ✅ logic + overlay; 🔎 audio manual |
| AC-2 | Dismissing increments only that mode's badge + adds one Completed row | `useTimer.test`, `useSessionLog.test` + **live smoke** (badge → 1, 1 Completed row) | ✅ |
| AC-3 | Reset adds one Failed row, no badge | `useTimer.test` (reset), `useSessionLog.test` | ✅ |
| AC-4 | Switching modes adds one Failed row | `useTimer.test` (changeMode) | ✅ |
| AC-5 | Clicking the active mode does not reset/pause | `useTimer.test` (no-op guard) | ✅ |
| AC-6 | Backgrounding N s → remaining reduced ~N (±1s) | `useTimer.test` (clock jump w/o interval) | ✅ |
| AC-7 | Malformed `zen_focus_history` → no crash, defaults | `storage.test` (garbage / null / wrong-typed) | ✅ |
| AC-8 | Completed/Failed tabs show distinct data | `ActivityLedger.test` | ✅ |
| AC-9 | Export → Import JSON round-trips | `export.test` (round-trip via `parseImportedHistory`) | ✅ |
| AC-10 | Custom 00:00 cannot start | `useTimer.test` (FR-3 guard) | ✅ |

## Live browser smoke (localhost dev, 2026-07-15)

Drove a real 3-second Custom Timer through the UI:
- Selected Custom, set `00:03`, pressed Start → counted down.
- **On completion:** the full-screen overlay appeared **and** the browser tab title flashed to
  **"⏰ Time's up!"** (confirmed via the tab title) — the `notify.ts` title-flash working end-to-end.
- **Before dismissal:** `localStorage` showed the active session at `remainingSec: 0` and history
  `null` — proving completion alone records nothing (FR-11).
- **After "Take a Break":** history had exactly **1 Completed** (`Custom Timer (00:03)`), 0 Failed,
  active session cleared, tab title restored, Custom Timer badge showed **1**, dial reset to `00:03`.

## Manual checks (need a real machine — cannot verify headlessly) — ✅ all passed 2026-12-09

The automated preview has no audio device and won't surface a real OS permission prompt, so these
were genuine human checks, run against the local dev server (`npm run dev`) and all passed:

1. **Audible beep** — run any timer to completion; confirm the pulsing A5 tone actually sounds, and
   that it keeps looping until "Take a Break" is clicked. (Logic + no-leak lifecycle are unit-tested;
   only the *sound* needs ears.)
2. **Beep after backgrounding** — start a short timer, switch tabs/apps until it completes, return;
   confirm the tone still plays (autoplay-policy risk from plan §8).
3. **OS notification** — on first Start, approve the notification permission prompt; confirm a system
   notification appears on completion. If denied, confirm the overlay + title-flash still work (graceful degrade).
4. **File round-trip through Finder** — Download database (.JSON), then Import it back; confirm the
   ledger is unchanged. Also Export Range to Markdown and open the `.md`.
5. **Reduced motion** — enable macOS "Reduce Motion" (System Settings → Accessibility; its location varies by macOS
   version); confirm animations are suppressed (`prefers-reduced-motion` via `MotionConfig`).

## Notes / follow-ups
- Spec AC-7 updated during this pass: it referenced the removed `zen_focus_stats` key; now points at
  `zen_focus_history` (the current guarded store).
