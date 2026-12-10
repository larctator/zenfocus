/**
 * Pure session-lifecycle logic. No React, no storage, no clock of its own —
 * callers inject `now` and an `id`, keeping every function deterministic and
 * unit-testable (Constitution VII). This is the single place session state
 * transitions live, so the "record a failed session" logic exists exactly once
 * (it was copy-pasted across four handlers in the prototype).
 */
import {
  ActiveSession,
  HistoryDatabase,
  SessionLog,
  SessionStatus,
  TimerMode,
  TIMER_MODES,
} from '../types';
import { formatSessionDate, formatSessionTime, formatTime, sessionTypeLabel } from './time';

/**
 * Begin a session (user pressed Play with no session in progress): a running
 * session whose end is `now + duration`.
 */
export function createActiveSession(
  mode: TimerMode,
  durationSec: number,
  startedAt: Date,
): ActiveSession {
  const timestamp = startedAt.getTime();
  return {
    mode,
    type: sessionTypeLabel(mode, durationSec),
    date: formatSessionDate(startedAt),
    startTime: formatSessionTime(startedAt),
    durationFormatted: formatTime(durationSec),
    durationSec,
    timestamp,
    isRunning: true,
    endTimestamp: timestamp + durationSec * 1000,
    remainingSec: durationSec,
  };
}

/** Finalize an in-progress session into an immutable ledger entry. */
export function finalizeSession(
  active: ActiveSession,
  status: SessionStatus,
  id: string,
): SessionLog {
  return {
    id,
    mode: active.mode,
    date: active.date,
    startTime: active.startTime,
    type: active.type,
    durationFormatted: active.durationFormatted,
    status,
    timestamp: active.timestamp,
  };
}

export function addCompleted(db: HistoryDatabase, log: SessionLog): HistoryDatabase {
  return { ...db, completedSessions: [...db.completedSessions, log] };
}

export function addFailed(db: HistoryDatabase, log: SessionLog): HistoryDatabase {
  return { ...db, failedSessions: [...db.failedSessions, log] };
}

/**
 * Per-mode completed tallies, derived from history — the single source of truth
 * (FR-17). No separate counter to drift out of sync; an import updates badges
 * for free.
 */
export function deriveTallies(db: HistoryDatabase): Record<TimerMode, number> {
  const tallies = { deep: 0, quick: 0, long: 0, custom: 0 } as Record<TimerMode, number>;
  for (const s of db.completedSessions) {
    if ((TIMER_MODES as string[]).includes(s.mode)) tallies[s.mode] += 1;
  }
  return tallies;
}
