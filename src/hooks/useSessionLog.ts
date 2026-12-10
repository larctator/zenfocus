/**
 * React binding over the pure session logic (lib/session.ts) and persistence
 * (lib/storage.ts). This is the ONE place a session is completed or failed, so
 * the four callers (reset, mode-change, custom-edit, mount-recovery) share a
 * single `failActiveSession` path (FR-11..14). Per-mode tallies are derived,
 * never stored (FR-17).
 *
 * The countdown/tick itself is not here — that is useTimer (M3), which will call
 * beginSession / completeSession / failActiveSession at the right moments.
 */
import { useCallback, useMemo, useState } from 'react';
import { ActiveSession, HistoryDatabase, TimerMode, emptyHistory } from '../types';
import { addCompleted, addFailed, createActiveSession, deriveTallies, finalizeSession } from '../lib/session';
import * as storage from '../lib/storage';

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface UseSessionLog {
  history: HistoryDatabase;
  activeSession: ActiveSession | null;
  tallies: Record<TimerMode, number>;
  beginSession: (mode: TimerMode, durationSec: number) => ActiveSession;
  completeSession: () => void;
  failActiveSession: () => void;
  setActiveSession: (session: ActiveSession | null) => void;
  resetAll: () => void;
  importHistory: (text: string) => boolean;
}

export function useSessionLog(): UseSessionLog {
  const [history, setHistoryState] = useState<HistoryDatabase>(() => storage.loadHistory());
  const [activeSession, setActiveState] = useState<ActiveSession | null>(() =>
    storage.loadActiveSession(),
  );

  const commitHistory = useCallback((db: HistoryDatabase) => {
    storage.saveHistory(db);
    setHistoryState(db);
  }, []);

  const setActiveSession = useCallback((session: ActiveSession | null) => {
    if (session) storage.saveActiveSession(session);
    else storage.clearActiveSession();
    setActiveState(session);
  }, []);

  const beginSession = useCallback(
    (mode: TimerMode, durationSec: number) => {
      const session = createActiveSession(mode, durationSec, new Date());
      setActiveSession(session);
      return session;
    },
    [setActiveSession],
  );

  const completeSession = useCallback(() => {
    if (!activeSession) return;
    commitHistory(addCompleted(history, finalizeSession(activeSession, 'Completed', newId())));
    setActiveSession(null);
  }, [activeSession, history, commitHistory, setActiveSession]);

  const failActiveSession = useCallback(() => {
    if (!activeSession) return;
    commitHistory(addFailed(history, finalizeSession(activeSession, 'Failed', newId())));
    setActiveSession(null);
  }, [activeSession, history, commitHistory, setActiveSession]);

  const resetAll = useCallback(() => {
    commitHistory(emptyHistory());
    setActiveSession(null);
  }, [commitHistory, setActiveSession]);

  const importHistory = useCallback(
    (text: string) => {
      const db = storage.parseImportedHistory(text);
      if (!db) return false;
      commitHistory(db);
      return true;
    },
    [commitHistory],
  );

  const tallies = useMemo(() => deriveTallies(history), [history]);

  return {
    history,
    activeSession,
    tallies,
    beginSession,
    completeSession,
    failActiveSession,
    setActiveSession,
    resetAll,
    importHistory,
  };
}
