import { describe, it, expect, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useSessionLog } from './useSessionLog';

beforeEach(() => {
  localStorage.clear();
});

describe('useSessionLog', () => {
  it('AC-2: begin → complete records a Completed row and tallies the mode', () => {
    const { result } = renderHook(() => useSessionLog());

    act(() => {
      result.current.beginSession('deep', 1500);
    });
    expect(result.current.activeSession?.mode).toBe('deep');

    act(() => {
      result.current.completeSession();
    });

    expect(result.current.activeSession).toBeNull();
    expect(result.current.history.completedSessions).toHaveLength(1);
    expect(result.current.tallies.deep).toBe(1);
    // persisted
    expect(JSON.parse(localStorage.getItem('zen_focus_history')!).completedSessions).toHaveLength(1);
  });

  it('AC-3: begin → fail records a Failed row and no tally', () => {
    const { result } = renderHook(() => useSessionLog());

    act(() => {
      result.current.beginSession('quick', 300);
    });
    act(() => {
      result.current.failActiveSession();
    });

    expect(result.current.history.failedSessions).toHaveLength(1);
    expect(result.current.tallies.quick).toBe(0);
    expect(result.current.activeSession).toBeNull();
  });

  it('resetAll clears history and the active session', () => {
    const { result } = renderHook(() => useSessionLog());
    act(() => {
      result.current.beginSession('deep', 1500);
      result.current.completeSession();
    });
    act(() => {
      result.current.resetAll();
    });
    expect(result.current.history.completedSessions).toHaveLength(0);
    expect(result.current.tallies.deep).toBe(0);
  });

  it('importHistory replaces history and returns true; rejects garbage with false', () => {
    const { result } = renderHook(() => useSessionLog());
    let ok = false;
    act(() => {
      ok = result.current.importHistory(
        JSON.stringify({
          completedSessions: [
            { id: 'x', mode: 'long', date: '01-05-2026', startTime: '09:00', type: 'Long Break', durationFormatted: '15:00', status: 'Completed', timestamp: 5 },
          ],
          failedSessions: [],
        }),
      );
    });
    expect(ok).toBe(true);
    expect(result.current.tallies.long).toBe(1);

    let bad = true;
    act(() => {
      bad = result.current.importHistory('garbage');
    });
    expect(bad).toBe(false);
  });
});
