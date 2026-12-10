import { describe, it, expect } from 'vitest';
import { filterSessionsByRange, historyToJSON, sessionsToMarkdown } from './export';
import { parseImportedHistory } from './storage';
import { createActiveSession, finalizeSession, addCompleted, addFailed } from './session';
import { emptyHistory, type SessionLog } from '../types';

const at = (y: number, m: number, d: number): SessionLog =>
  finalizeSession(createActiveSession('deep', 1500, new Date(y, m, d, 10, 0)), 'Completed', `${y}-${m}-${d}`);

describe('filterSessionsByRange', () => {
  const sessions = [at(2026, 0, 1), at(2026, 0, 10), at(2026, 0, 20)];
  it('keeps only sessions inside the range, newest first', () => {
    const result = filterSessionsByRange(sessions, '2026-01-05', '2026-01-15');
    expect(result).toHaveLength(1);
    expect(result[0].date).toBe('01-10-2026');
  });
  it('treats empty bounds as unbounded and sorts descending', () => {
    const result = filterSessionsByRange(sessions, '', '');
    expect(result.map((s) => s.date)).toEqual(['01-20-2026', '01-10-2026', '01-01-2026']);
  });
});

describe('sessionsToMarkdown (FR-24, Q5)', () => {
  it('includes a Duration column and one row per session', () => {
    const md = sessionsToMarkdown([at(2026, 0, 10)], '2026-01-01', '2026-01-31', new Date(2026, 0, 31, 12, 0));
    expect(md).toContain('| Date | Start Time | Session Type | Duration | Status |');
    expect(md).toContain('| 01-10-2026 | 10:00 | Deep Work | 25:00 | Completed |');
  });
});

describe('JSON export/import round-trip (AC-9)', () => {
  it('survives export → import without loss', () => {
    let db = emptyHistory();
    db = addCompleted(db, at(2026, 0, 10));
    db = addFailed(db, finalizeSession(createActiveSession('quick', 300, new Date(2026, 0, 11, 9, 0)), 'Failed', 'f1'));

    const reimported = parseImportedHistory(historyToJSON(db));
    expect(reimported?.completedSessions).toHaveLength(1);
    expect(reimported?.failedSessions).toHaveLength(1);
    expect(reimported?.completedSessions[0].mode).toBe('deep');
  });
});
