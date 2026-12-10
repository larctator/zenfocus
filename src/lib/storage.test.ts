import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadHistory,
  saveHistory,
  parseImportedHistory,
  loadActiveSession,
  saveActiveSession,
  clearActiveSession,
} from './storage';
import { createActiveSession, finalizeSession, addCompleted } from './session';
import { emptyHistory } from '../types';

const HISTORY_KEY = 'zen_focus_history';
const ACTIVE_KEY = 'zen_active_session';
const startedAt = new Date(2026, 0, 5, 13, 7);

beforeEach(() => {
  localStorage.clear();
});

describe('loadHistory — malformed input never crashes (AC-7)', () => {
  it('returns empty history when nothing is stored', () => {
    expect(loadHistory()).toEqual(emptyHistory());
  });
  it('returns empty history for non-JSON garbage', () => {
    localStorage.setItem(HISTORY_KEY, '{not valid json');
    expect(loadHistory()).toEqual(emptyHistory());
  });
  it('returns empty history for the literal "null"', () => {
    localStorage.setItem(HISTORY_KEY, 'null');
    expect(loadHistory()).toEqual(emptyHistory());
  });
  it('keeps valid entries and drops a malformed sibling field', () => {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        completedSessions: [
          { id: 'a', mode: 'deep', date: '01-05-2026', startTime: '13:07', type: 'Deep Work', durationFormatted: '25:00', status: 'Completed', timestamp: 1 },
          { garbage: true }, // dropped
        ],
        failedSessions: 'oops', // not an array → becomes []
      }),
    );
    const db = loadHistory();
    expect(db.completedSessions).toHaveLength(1);
    expect(db.failedSessions).toEqual([]);
  });
});

describe('saveHistory / loadHistory round-trip (FR-22)', () => {
  it('persists and reloads without loss', () => {
    const db = addCompleted(
      emptyHistory(),
      finalizeSession(createActiveSession('deep', 1500, startedAt), 'Completed', 'id-1'),
    );
    saveHistory(db);
    const reloaded = loadHistory();
    expect(reloaded.completedSessions).toHaveLength(1);
    expect(reloaded.completedSessions[0].id).toBe('id-1');
  });
  it('writes a schemaVersion envelope', () => {
    saveHistory(emptyHistory());
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY)!);
    expect(raw.schemaVersion).toBe(1);
  });
});

describe('parseImportedHistory (FR-23)', () => {
  it('parses a valid export', () => {
    const text = JSON.stringify({ completedSessions: [], failedSessions: [] });
    expect(parseImportedHistory(text)).toEqual(emptyHistory());
  });
  it('rejects malformed JSON', () => {
    expect(parseImportedHistory('nope')).toBeNull();
  });
  it('rejects an object missing both session arrays', () => {
    expect(parseImportedHistory('{"foo":1}')).toBeNull();
  });
  it('infers mode from the type label for legacy exports without a mode field', () => {
    const legacy = JSON.stringify({
      completedSessions: [
        { id: 'x', date: '01-05-2026', startTime: '09:00', type: 'Deep Work', durationFormatted: '25:00', status: 'Completed', timestamp: 2 },
      ],
      failedSessions: [],
    });
    const db = parseImportedHistory(legacy);
    expect(db?.completedSessions[0].mode).toBe('deep');
  });
});

describe('active session persistence (FR-13)', () => {
  it('saves, loads, and clears a running session', () => {
    const s = createActiveSession('deep', 1500, startedAt);
    saveActiveSession(s);
    expect(loadActiveSession()).toMatchObject({ mode: 'deep', isRunning: true, remainingSec: 1500 });
    clearActiveSession();
    expect(loadActiveSession()).toBeNull();
  });
  it('returns null for a malformed active record', () => {
    localStorage.setItem(ACTIVE_KEY, JSON.stringify({ mode: 'not-a-mode' }));
    expect(loadActiveSession()).toBeNull();
  });
});
