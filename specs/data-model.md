# ZenFocus — Data Model

> Reverse-engineered from the prototype's `src/types.ts` and `localStorage` usage. This is the
> contract for all persisted data (Constitution Article II: everything here must be covered by
> export/import).

## Entities

### TimerMode
`'deep' | 'quick' | 'long' | 'custom'`

### TimerConfig
| Field | Type | Notes |
| :--- | :--- | :--- |
| `duration` | number | Default length in **seconds** (0 for custom) |
| `label` | string | Display name (e.g., "Deep Work") |
| `description` | string | Short helper text |
| `icon` | `'brain' \| 'coffee' \| 'settings'` | Mode glyph |

Defaults: deep 1500s · quick 300s · long 900s · custom 0s (user-defined, capped 99:59).

### SessionLog
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | string | Unique id. Uses `crypto.randomUUID()` (prototype used collision-prone `Math.random`) |
| `mode` | `TimerMode` | **Added in M2.** Stored explicitly so per-mode tallies derive reliably (FR-17). Legacy imports without it infer mode from `type`. |
| `date` | string | `MM-DD-YYYY`, local time |
| `startTime` | string | 24h `HH:MM`, local time |
| `type` | string | e.g. "Deep Work" or "Custom Timer (25:00)" |
| `durationFormatted` | string | e.g. "25:00" (configured duration) |
| `status` | `'Completed' \| 'Failed'` | Outcome |
| `timestamp` | number | epoch ms; used for range filtering & sort |

### ActiveSession (in-progress, persisted for pause-resume — FR-13)
Extends the log fields (`mode`, `type`, `date`, `startTime`, `durationFormatted`, `timestamp`) with
timer state: `durationSec` (configured), `isRunning` (running vs. paused), `endTimestamp`
(`number | null` — target end epoch ms while running; `null` when paused), and `remainingSec`
(authoritative remaining, used to resume). Implemented in M2; the countdown that consumes it is M3.

> **Decision (Q6):** For **Failed** sessions, `durationFormatted` stores the *configured* duration
> (the session length that was attempted), not elapsed-before-abandon.

### HistoryDatabase
| Field | Type |
| :--- | :--- |
| `completedSessions` | `SessionLog[]` |
| `failedSessions` | `SessionLog[]` |

## localStorage keys (prototype)

| Key | Holds | Notes |
| :--- | :--- | :--- |
| ~~`zen_focus_stats`~~ | — | **REMOVED (Q3).** Per-mode tallies are now derived from `completedSessions` in history. |
| `zen_focus_history` | `HistoryDatabase` | The ledger; source for export **and** for derived tallies. |
| `zen_active_session` | in-progress session + `isRunning: boolean` + `endTimestamp: number` | **(Q2, Q4-timekeeping)** On load: if it was **running**, recover as **Failed**; if **paused**, restore and resume. `endTimestamp` supports timestamp-accurate remaining time (Constitution IV). |

## Export/Import formats

- **JSON export** (`pomodoro_sessions.json`): the full `HistoryDatabase` object, pretty-printed.
- **JSON import:** replaces history; must validate shape (`completedSessions`/`failedSessions` arrays)
  and fail gracefully.
- **Markdown export** (range-filtered): table of `Date | Start Time | Session Type | Duration | Status`
  (Duration column added per Q5, for parity with the on-screen ledger).

## Notes for the rebuild

- Centralize all keys and the storage read/write in one module (e.g. `lib/storage.ts`) so
  persistence is testable and the schema has a single home.
- Version the stored schema (e.g. a `schemaVersion` field) to make future migrations safe.
