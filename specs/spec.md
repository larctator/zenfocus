# ZenFocus — Specification

> **Status:** Draft. This is the **source of truth** (Constitution Article III). Items tagged
> **`[NEEDS CLARIFICATION]`** require a decision from the maintainer.

**Feature:** ZenFocus — a Swiss-minimalist Pomodoro focus timer with session tracking
**Version:** draft-0.1 · **Depends on:** [constitution.md](../memory/constitution.md), [data-model.md](./data-model.md)

---

## 1. Problem & Intent

Knowledge workers want to run timed focus/break sessions and keep an honest record of which sessions
they completed vs. abandoned, without accounts, cloud services, or clutter. ZenFocus is a
single-screen, local-first timer that feels like a high-end physical productivity device but runs in
any browser and on the user's own machine.

**Non-goals (this version):**
- No accounts, sync, or multi-device.
- No backend, AI, or network calls (Constitution Article I).
- No task lists, projects, or integrations beyond file export/import.

## 2. Users & Stories

- **As a focused worker,** I choose a mode (Deep Work / Quick Rest / Long Break / Custom) and start a
  countdown, so I can time-box my work.
- **As a worker who got interrupted,** I see abandoned sessions recorded as *Failed*, so my record is
  honest.
- **As someone reviewing my week,** I filter my session history by date range and export it to
  Markdown, so I can reflect or report.
- **As a data owner,** I export my full history to JSON and re-import it later or on another machine.
- **As a returning user,** my per-mode completion tallies and history persist across browser restarts until I explicitly reset them.

## 3. Functional Requirements

### 3.1 Timer modes
- **FR-1.** The app provides four modes with these default durations:
  - Deep Work — 25:00 (brain icon)
  - Quick Rest — 5:00 (coffee icon)
  - Long Break — 15:00 (coffee icon)
  - Custom Timer — user-defined (settings icon)
- **FR-2.** Custom duration accepts minutes `0–99` and seconds `0–59` via inline numeric inputs; the  central clock reflects changes immediately.
- **FR-3.** The timer must **not** start (or is a no-op) when the effective duration is `00:00`.

### 3.2 Running a session
- **FR-4.** Controls: **Play/Pause** (primary), **Reset**, and a mode selector. Play starts or resumes
  the countdown; Pause halts it without discarding the session.
- **FR-5.** A circular progress ring depletes from full to empty over the session and stays in sync
  with the displayed digits.
- **FR-6.** Remaining time is derived from wall-clock timestamps and stays accurate across tab
  backgrounding/throttling and re-renders (Constitution Article IV). *(New requirement; the prototype
  used a drift-prone `setInterval` counter.)*
- **FR-7.** Selecting the **already-active** mode is a no-op (must not reset a running timer). *(This
  was the prototype's "spontaneous reset" bug; it is now a permanent requirement.)*

### 3.3 Completion & alarm
- **FR-8.** When remaining time reaches `00:00`, the app enters an **alarm state**: a full-screen
  completion overlay ("Focus Session Complete" → "Take a Break") plus a synthesized, **looping** audio beep (pure tone, ~A5/880 Hz, pulsing ~1 Hz).
- **FR-9.** The alarm loops until the user **manually dismisses** it (the dismiss control draws
  attention via motion). Dismissing stops the audio, closes the overlay, and resets the clock to the current mode's duration.
  While the alarm is active, **dismissal is the only available action**: the full-screen overlay
  covers all other controls, and reset / mode-change / custom-edit are **inert** until the session is
  dismissed (recorded Completed). This keeps the completed-only-on-dismissal rule (FR-11) unambiguous.
- **FR-10.** Completion must be perceivable through both visual and audio channels (Constitution
  Article VI). **RESOLVED (Q1):** In addition to the overlay + looping beep, completion fires an
  **opt-in Web `Notification`** and flashes the **tab title** (and favicon if practical) so it is not
  missed when the tab is backgrounded. Notification permission is requested lazily (on first session start), and the app degrades gracefully if permission is denied.

### 3.4 Session outcomes (Completed vs. Failed)
- **FR-11.** A session is recorded **Completed** only when the user dismisses the end-of-session alarm (i.e., ran to zero and was acknowledged).
- **FR-12.** A session is recorded **Failed** when an in-progress session is abandoned by any of:
  reset, switching modes, editing the custom duration mid-session, or a browser reload/close during the session (recovered as Failed on next load).
- **FR-13.** Paused sessions: **RESOLVED (Q2):** A deliberately **paused** session **survives a
  reload and resumes** where it left off. Only a session that was **running** at reload/close time (or
  is explicitly reset / mode-changed / has its custom duration edited) is recorded as **Failed**. The
  in-progress record therefore stores whether the session was running or paused.
- **FR-14.** Merely pausing (without reset/mode-change/reload) does **not** record an outcome.

### 3.5 Stats tallies
- **FR-15.** Each mode shows a micro-badge with its count of **completed** sessions; all start at 0.
- **FR-16.** Only the mode of the just-completed session increments, and only on alarm dismissal
  (never on cancel, pause, or before dismissal).
- **FR-17.** **RESOLVED (Q3):** Per-mode tallies are **derived** from the completed-session history
  (single source of truth). The separate `zen_focus_stats` key is **removed**; a JSON import
  automatically updates the badges. This eliminates tally/ledger drift by construction.
- **FR-18.** A **Reset Timer Stats** control clears all tallies **and** history. **RESOLVED (Q4):**
  Reset requires an explicit **confirmation step** before wiping, since the action is destructive with no undo.

### 3.6 Activity Ledger
- **FR-19.** A ledger section lists sessions in two tabs: **Completed** and **Failed**, each showing
  Date, Start Time (24h), Session Type, Duration, and Status; each tab shows its filtered count.
- **FR-20.** Date-range filter (Start/End date) constrains what both tabs display.
- **FR-21.** Empty state: a clear "No sessions recorded in this range" message.

### 3.7 Data portability
- **FR-22.** **Export JSON:** download the full history (`completed` + `failed`) as
  `pomodoro_sessions.json`.
- **FR-23.** **Import JSON:** upload a previously exported file to replace current history, with
  validation and a friendly error on malformed input.
- **FR-24.** **Export Markdown:** for the selected date range, export a `.md` file with a table of
  Date, Start Time, Session Type, **Duration**, and Status. **RESOLVED (Q5):** the Duration column is included for parity with the on-screen ledger.

### 3.8 Presentation
- **FR-25.** Headline shows today's date: "Today is {Month D, YYYY}. Stay focused." Subhead: "Manage and track your timed working sessions."
- **FR-26.** Responsive: usable on desktop (side-by-side timer + mode selector) and on a phone.
- **FR-27.** The in-app help/spec surface, if retained, is **generated from or verified against** this
  document (Constitution Article III) — not hand-authored.

## 4. Acceptance Criteria (testable)

1. Starting Deep Work and letting it reach 00:00 shows the completion overlay **and** plays a looping beep; the beep continues until dismissed.
2. Dismissing the alarm increments **only** Deep Work's badge by 1 and adds one **Completed** row.
3. Starting a session then pressing Reset adds one **Failed** row and increments no badge.
4. Starting a session then switching modes adds one **Failed** row.
5. Clicking the currently-active mode does **not** reset or pause the running timer.
6. Backgrounding the tab for N seconds and returning shows remaining time reduced by ~N seconds (accurate within 1s).
7. A malformed `zen_focus_history` value in `localStorage` (garbage, `null`, or wrong-typed fields) does **not** crash the app; it falls back to safe defaults. *(Regression guard for the prototype's blank-screen bug. Note: the prototype's `zen_focus_stats` key was removed in the rebuild — tallies now derive from history per FR-17 — so this guard applies to the history store.)*
8. The **Completed** and **Failed** tabs each show their own data (regression guard for the tab
   casing-mismatch bug).
9. Export → Import JSON round-trips history without loss.
10. Custom duration set to 00:00 cannot start a session.

## 5. Resolved Decisions (were `[NEEDS CLARIFICATION]`)

All Phase 0 ambiguities are resolved (2026-07-06) and folded into the requirements above.

| # | Question | Decision |
| :--- | :--- | :--- |
| Q1 | Notify/title-flash on completion when tab backgrounded? (FR-10) | **Yes** — opt-in Web Notification + tab-title flash, degrade gracefully |
| Q2 | Should a paused session survive reload & resume, or stay Failed? (FR-13) | **Resume** — only a *running* session that is reloaded/reset/mode-changed = Failed |
| Q3 | Derive per-mode tallies from history vs. separate counter? (FR-17) | **Derive** from history; remove `zen_focus_stats` |
| Q4 | Confirmation before destructive Reset Stats? (FR-18) | **Yes** — require confirmation |
| Q5 | Include Duration column in Markdown export? (FR-24) | **Yes** — for parity with on-screen ledger |
| Q6 | For Failed sessions, record configured duration or elapsed time? | **Configured duration** — the length attempted; elapsed time is not captured |
