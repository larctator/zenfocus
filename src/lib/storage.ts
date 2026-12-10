/**
 * The single home for localStorage access (Constitution II). Everything that
 * reads or writes persisted data goes through here, so validation lives in one
 * place and malformed data can never crash the app (AC-7 — a regression guard
 * for the prototype's blank-screen bug).
 */
import {
  ActiveSession,
  HistoryDatabase,
  SessionLog,
  SessionStatus,
  TimerMode,
  emptyHistory,
  isTimerMode,
  SCHEMA_VERSION,
} from '../types';

const HISTORY_KEY = 'zen_focus_history';
const ACTIVE_KEY = 'zen_active_session';

function store(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

// --- validation / coercion -------------------------------------------------

function inferMode(type: unknown): TimerMode {
  if (typeof type === 'string') {
    if (type.startsWith('Custom')) return 'custom';
    if (type.includes('Deep')) return 'deep';
    if (type.includes('Quick')) return 'quick';
    if (type.includes('Long')) return 'long';
  }
  return 'custom';
}

/** Coerce an unknown value into a SessionLog, or null if it's not salvageable. */
function coerceSession(x: unknown): SessionLog | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (typeof o.date !== 'string' || typeof o.startTime !== 'string' || typeof o.type !== 'string') {
    return null;
  }
  if (typeof o.timestamp !== 'number' || Number.isNaN(o.timestamp)) return null;
  const status: SessionStatus | null =
    o.status === 'Completed' || o.status === 'Failed' ? o.status : null;
  if (!status) return null;

  return {
    id: typeof o.id === 'string' && o.id ? o.id : `${o.timestamp}-${o.type}`,
    mode: isTimerMode(o.mode) ? o.mode : inferMode(o.type), // back-compat for old exports (FR-23)
    date: o.date,
    startTime: o.startTime,
    type: o.type,
    durationFormatted: typeof o.durationFormatted === 'string' ? o.durationFormatted : '',
    status,
    timestamp: o.timestamp,
  };
}

function coerceSessions(x: unknown): SessionLog[] {
  if (!Array.isArray(x)) return [];
  return x.map(coerceSession).filter((s): s is SessionLog => s !== null);
}

function coerceHistory(parsed: unknown): HistoryDatabase {
  if (!parsed || typeof parsed !== 'object') return emptyHistory();
  const o = parsed as Record<string, unknown>;
  return {
    completedSessions: coerceSessions(o.completedSessions),
    failedSessions: coerceSessions(o.failedSessions),
  };
}

function coerceActiveSession(x: unknown): ActiveSession | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (!isTimerMode(o.mode)) return null;
  if (typeof o.durationSec !== 'number' || typeof o.remainingSec !== 'number') return null;
  if (typeof o.timestamp !== 'number') return null;
  if (typeof o.isRunning !== 'boolean') return null;
  const endTimestamp = typeof o.endTimestamp === 'number' ? o.endTimestamp : null;
  return {
    mode: o.mode,
    type: typeof o.type === 'string' ? o.type : '',
    date: typeof o.date === 'string' ? o.date : '',
    startTime: typeof o.startTime === 'string' ? o.startTime : '',
    durationFormatted: typeof o.durationFormatted === 'string' ? o.durationFormatted : '',
    durationSec: o.durationSec,
    timestamp: o.timestamp,
    isRunning: o.isRunning,
    endTimestamp,
    remainingSec: o.remainingSec,
  };
}

// --- history ---------------------------------------------------------------

export function loadHistory(): HistoryDatabase {
  const s = store();
  if (!s) return emptyHistory();
  const raw = s.getItem(HISTORY_KEY);
  if (!raw) return emptyHistory();
  try {
    return coerceHistory(JSON.parse(raw));
  } catch {
    return emptyHistory(); // malformed JSON → safe default (AC-7)
  }
}

export function saveHistory(db: HistoryDatabase): void {
  const s = store();
  if (!s) return;
  s.setItem(HISTORY_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...db }));
}

/** Parse a user-uploaded JSON export (FR-23). Returns null on anything invalid. */
export function parseImportedHistory(text: string): HistoryDatabase | null {
  try {
    const parsed = JSON.parse(text) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!('completedSessions' in parsed) && !('failedSessions' in parsed)) return null;
    return coerceHistory(parsed);
  } catch {
    return null;
  }
}

// --- active (in-progress) session ------------------------------------------

export function loadActiveSession(): ActiveSession | null {
  const s = store();
  if (!s) return null;
  const raw = s.getItem(ACTIVE_KEY);
  if (!raw) return null;
  try {
    return coerceActiveSession(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveActiveSession(session: ActiveSession): void {
  const s = store();
  if (!s) return;
  s.setItem(ACTIVE_KEY, JSON.stringify(session));
}

export function clearActiveSession(): void {
  store()?.removeItem(ACTIVE_KEY);
}
