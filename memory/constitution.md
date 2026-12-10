# ZenFocus Constitution

> The immutable principles that govern every specification, plan, and line of code in this
> project. Adapted from the spec-kit constitution model for a small, single-purpose, local-first
> web app. When a `spec.md` or `plan.md` conflicts with this document, **the constitution wins** —
> or the constitution is amended deliberately, with the change recorded here.

**Version:** 1.0.0 · **Ratified:** 2026-07-06 · **Applies to:** ZenFocus

---

## Article I — Client-Only, No Backend

ZenFocus is a **purely client-side web application**. It has no server, no API keys, no network
calls, and no runtime dependency on any cloud service. All logic runs in the browser.

- **Rationale:** Having no server or third-party service eliminates an entire class of secrets,
  hosting, and privacy concerns, and makes the app trivially runnable and hostable (static files).
- **Enforcement gate:** A plan that introduces `fetch`, a server process, an SDK requiring
  credentials, or an environment secret **fails review** unless this article is first amended.

## Article II — Local-First Data Ownership

All user data (session stats, history ledger, in-progress session) lives in the user's own browser
via `localStorage`, and is fully portable via JSON export/import and Markdown export.

- The user can always get their data **out** (download) and back **in** (upload) without an account.
- No telemetry, analytics, or third-party data collection.
- **Enforcement gate:** Any new persisted data must be documented in `data-model.md` and included in
  export/import.

## Article III — Spec and Code Never Drift

The specification is the source of truth; the code is its expression. Any behavior change **must**
update `spec.md` in the same change. Any documentation of how the app works (including any in-app
"spec"/help surface) must be **generated from or verified against** `spec.md` — never hand-maintained
in parallel.

- **Rationale:** The prototype's in-app "Brain Map" overlay already drifted from the code (it
  documented `startTimer()`/`pauseTimer()` handlers that don't exist and predated the entire ledger
  feature). Hand-maintained duplicate specs rot. This article exists to prevent that.
- **Enforcement gate:** A PR that changes behavior without a corresponding `spec.md` edit fails review.

## Article IV — Correctness of Timekeeping

A focus timer that loses time is worse than useless. Elapsed/remaining time **must** be derived from
wall-clock timestamps (`Date.now()` against a stored target), not by accumulating `setInterval`
ticks. The displayed countdown must remain accurate across tab backgrounding, throttling, and
re-render.

- **Enforcement gate:** The timer's remaining time must be correct to within one second after the tab
  has been backgrounded for an arbitrary interval.

## Article V — Swiss-Minimalist Aesthetic (Preserved Design Intent)

The visual identity is a deliberate, load-bearing feature, not decoration. It is preserved from the
prototype:

- Grayscale **Zinc** palette on white, with **red** as the single accent (progress ring, active mode).
- **Inter** for UI type; a **monospace** face for the clock digits.
- Motion is **tactile and fluid** (spring/bouncy button feedback, smooth number transitions) — never
  jumpy, never gratuitous.
- Declutter: shapes, numbers, and focus. No unnecessary borders or gradients.

## Article VI — Accessibility Baseline (WCAG 2.1 AA)

- All interactive controls are keyboard-operable and have accessible names.
- Color is never the sole carrier of meaning (e.g., session status shows text, not just a color).
- Session completion is signaled through **more than one channel** (visual + audio), so it is not
  missed by users who cannot hear the alarm or have muted audio.

## Article VII — Test-First for Logic

Business logic (timer math, session lifecycle, failed-session rules, persistence, export formatting)
**must** have automated tests written against the acceptance criteria in `spec.md` before or
alongside implementation. UI-only presentational code is exempt.

- **Rationale:** Every bug in the prototype's history (timer self-resetting, blank-screen crash on
  malformed `localStorage`, completed/failed tab casing mismatch) was a logic bug that a unit test
  would have caught.
- **Enforcement gate:** Logic changes ship with tests.

## Article VIII — Simplicity

Prefer the smallest design that satisfies the spec. Use the framework directly; do not add
abstractions, state libraries, or dependencies without a documented reason in `plan.md`. Every
dependency in `package.json` must be justified or removed.

- **Enforcement gate:** A new runtime dependency requires a one-line rationale in `plan.md`.

---

## Amendment Process

1. Propose the change as an edit to this file with a bumped version (semver: breaking principle
   change = major).
2. Note the date and the reason.
3. Re-check open specs/plans for conflicts.

## Compliance Gates Summary (checked at plan time)

| Gate | Question |
| :--- | :--- |
| No-backend | Does anything call the network or require a secret? |
| Local-first | Is all new persisted data in `data-model.md` and covered by export/import? |
| No-drift | Does this change update `spec.md`? Is any in-app help generated/verified from it? |
| Timekeeping | Is remaining time timestamp-derived and background-safe? |
| A11y | Keyboard-operable, accessible name, non-color status, multi-channel completion? |
| Test-first | Do logic changes ship with tests against acceptance criteria? |
| Simplicity | Is every dependency justified? |
