/**
 * Central type definitions and the single source of truth for timer
 * configuration. Mirrors specs/data-model.md.
 */

export type TimerMode = 'deep' | 'quick' | 'long' | 'custom';

export interface TimerConfig {
  /** Default length in seconds (0 for custom — user-defined). */
  duration: number;
  label: string;
  description: string;
  icon: 'brain' | 'coffee' | 'settings';
}

export const TIMER_CONFIGS: Record<TimerMode, TimerConfig> = {
  deep: { duration: 25 * 60, label: 'Deep Work', description: '25 minutes', icon: 'brain' },
  quick: { duration: 5 * 60, label: 'Quick Rest', description: '5 minutes', icon: 'coffee' },
  long: { duration: 15 * 60, label: 'Long Break', description: '15 minutes', icon: 'coffee' },
  custom: { duration: 0, label: 'Custom Timer', description: 'Set your own time', icon: 'settings' },
};

/** All valid modes, handy for validation and iteration. */
export const TIMER_MODES: TimerMode[] = ['deep', 'quick', 'long', 'custom'];

export function isTimerMode(x: unknown): x is TimerMode {
  return typeof x === 'string' && (TIMER_MODES as string[]).includes(x);
}

export type SessionStatus = 'Completed' | 'Failed';

export interface SessionLog {
  id: string;
  /** Mode is stored explicitly so per-mode tallies derive reliably (FR-17). */
  mode: TimerMode;
  date: string; // MM-DD-YYYY (local)
  startTime: string; // 24h HH:MM (local)
  type: string; // e.g. "Deep Work" or "Custom Timer (25:00)"
  durationFormatted: string; // e.g. "25:00" (configured duration)
  status: SessionStatus;
  timestamp: number; // start epoch ms (for range filter + sort)
}

export interface HistoryDatabase {
  completedSessions: SessionLog[];
  failedSessions: SessionLog[];
}

/**
 * In-progress session, persisted so a *paused* session survives a reload
 * (FR-13). Carries the timer fields the countdown (M3) needs to resume.
 */
export interface ActiveSession {
  mode: TimerMode;
  type: string;
  date: string;
  startTime: string;
  durationFormatted: string;
  durationSec: number; // configured duration
  timestamp: number; // start epoch ms
  isRunning: boolean; // running vs. deliberately paused
  endTimestamp: number | null; // target end epoch ms while running; null when paused
  remainingSec: number; // authoritative remaining (used when paused / to (re)start)
}

/** Bump when the persisted shape changes in a non-backward-compatible way. */
export const SCHEMA_VERSION = 1;

/** Fresh empty history — never share a mutable literal across callers. */
export const emptyHistory = (): HistoryDatabase => ({
  completedSessions: [],
  failedSessions: [],
});
