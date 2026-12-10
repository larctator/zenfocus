import { describe, it, expect } from 'vitest';
import {
  createActiveSession,
  finalizeSession,
  addCompleted,
  addFailed,
  deriveTallies,
} from './session';
import { emptyHistory, type ActiveSession } from '../types';

const startedAt = new Date(2026, 0, 5, 13, 7); // Jan 5 2026, 13:07 local

describe('createActiveSession', () => {
  it('captures mode, label, formatted duration, and a running end timestamp', () => {
    const s = createActiveSession('deep', 1500, startedAt);
    expect(s.mode).toBe('deep');
    expect(s.type).toBe('Deep Work');
    expect(s.durationFormatted).toBe('25:00');
    expect(s.date).toBe('01-05-2026');
    expect(s.startTime).toBe('13:07');
    expect(s.isRunning).toBe(true);
    expect(s.remainingSec).toBe(1500);
    expect(s.endTimestamp).toBe(startedAt.getTime() + 1500 * 1000);
  });

  it('labels a custom session with its duration', () => {
    const s = createActiveSession('custom', 90, startedAt);
    expect(s.type).toBe('Custom Timer (01:30)');
  });
});

describe('session finalization + history (AC-2, AC-3, AC-4)', () => {
  it('AC-2: completing a Deep Work session adds one Completed row and tallies only deep', () => {
    const active = createActiveSession('deep', 1500, startedAt);
    const log = finalizeSession(active, 'Completed', 'id-1');
    const db = addCompleted(emptyHistory(), log);

    expect(db.completedSessions).toHaveLength(1);
    expect(db.failedSessions).toHaveLength(0);
    expect(db.completedSessions[0].status).toBe('Completed');
    expect(db.completedSessions[0].mode).toBe('deep');
    expect(deriveTallies(db)).toEqual({ deep: 1, quick: 0, long: 0, custom: 0 });
  });

  it('AC-3/AC-4: failing a session adds one Failed row and increments no tally', () => {
    const active = createActiveSession('quick', 300, startedAt);
    const log = finalizeSession(active, 'Failed', 'id-2');
    const db = addFailed(emptyHistory(), log);

    expect(db.failedSessions).toHaveLength(1);
    expect(db.completedSessions).toHaveLength(0);
    expect(deriveTallies(db)).toEqual({ deep: 0, quick: 0, long: 0, custom: 0 });
  });

  it('does not mutate the input history (immutability)', () => {
    const base = emptyHistory();
    addCompleted(base, finalizeSession(createActiveSession('deep', 1500, startedAt), 'Completed', 'x'));
    expect(base.completedSessions).toHaveLength(0);
  });
});

describe('deriveTallies', () => {
  it('counts completed sessions per mode and ignores failed ones', () => {
    const mk = (mode: ActiveSession['mode'], id: string, status: 'Completed' | 'Failed') =>
      finalizeSession(createActiveSession(mode, 60, startedAt), status, id);

    let db = emptyHistory();
    db = addCompleted(db, mk('deep', 'a', 'Completed'));
    db = addCompleted(db, mk('deep', 'b', 'Completed'));
    db = addCompleted(db, mk('long', 'c', 'Completed'));
    db = addFailed(db, mk('deep', 'd', 'Failed')); // must NOT count

    expect(deriveTallies(db)).toEqual({ deep: 2, quick: 0, long: 1, custom: 0 });
  });
});
