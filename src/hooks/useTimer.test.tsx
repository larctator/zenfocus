import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useSessionLog } from './useSessionLog';
import { useTimer } from './useTimer';

// Compose both hooks the way App will.
function useHarness() {
  const sessionLog = useSessionLog();
  const timer = useTimer(sessionLog);
  return { sessionLog, timer };
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 0, 5, 9, 0, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('start / tick', () => {
  it('starts a Deep Work session and counts down each second', () => {
    const { result } = renderHook(useHarness);

    act(() => result.current.timer.toggle());
    expect(result.current.timer.isRunning).toBe(true);
    expect(result.current.timer.timeLeft).toBe(1500);

    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.timer.timeLeft).toBe(1497);
  });

  it('FR-3: will not start a zero-length custom timer', () => {
    const { result } = renderHook(useHarness);
    act(() => result.current.timer.changeMode('custom'));
    act(() => result.current.timer.setCustom(0, 0));
    act(() => result.current.timer.toggle());
    expect(result.current.timer.isRunning).toBe(false);
    expect(result.current.sessionLog.activeSession).toBeNull();
  });
});

describe('FR-6 / AC-6: accuracy across tab backgrounding', () => {
  it('recomputes from the wall clock when the tab returns, even if the interval never fired', () => {
    const { result } = renderHook(useHarness);
    act(() => result.current.timer.toggle()); // start deep, 1500s

    // Simulate a backgrounded tab: wall clock jumps 5 minutes but the throttled
    // interval does NOT fire (we don't advance timers). On return, visibility
    // fires and the display catches up.
    act(() => {
      vi.setSystemTime(Date.now() + 300_000);
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(result.current.timer.timeLeft).toBe(1200); // 1500 - 300, accurate
  });
});

describe('FR-7 / AC-5: mode-selection guard', () => {
  it('clicking the already-active mode does not reset or pause a running timer', () => {
    const { result } = renderHook(useHarness);
    act(() => result.current.timer.toggle()); // running deep
    act(() => vi.advanceTimersByTime(3000));

    act(() => result.current.timer.changeMode('deep')); // no-op

    expect(result.current.timer.isRunning).toBe(true);
    expect(result.current.timer.timeLeft).toBe(1497);
    expect(result.current.sessionLog.history.failedSessions).toHaveLength(0);
  });

  it('switching to a different mode abandons the running session as Failed', () => {
    const { result } = renderHook(useHarness);
    act(() => result.current.timer.toggle());
    act(() => result.current.timer.changeMode('quick'));

    expect(result.current.timer.isRunning).toBe(false);
    expect(result.current.timer.mode).toBe('quick');
    expect(result.current.timer.timeLeft).toBe(300);
    expect(result.current.sessionLog.history.failedSessions).toHaveLength(1);
  });
});

describe('pause / resume (Q2, FR-13)', () => {
  it('a paused timer freezes and does not lose time while paused', () => {
    const { result } = renderHook(useHarness);
    act(() => result.current.timer.toggle()); // start
    act(() => vi.advanceTimersByTime(10_000)); // 10s elapse → 1490
    act(() => result.current.timer.toggle()); // pause

    expect(result.current.timer.isPaused).toBe(true);
    expect(result.current.timer.timeLeft).toBe(1490);

    act(() => vi.setSystemTime(Date.now() + 60_000)); // a minute passes, paused
    expect(result.current.timer.timeLeft).toBe(1490); // unchanged

    act(() => result.current.timer.toggle()); // resume
    expect(result.current.timer.isRunning).toBe(true);
    expect(result.current.timer.timeLeft).toBe(1490);
  });

  it('a paused session survives a reload and resumes; a running one is failed', () => {
    // Paused → survives.
    const first = renderHook(useHarness);
    act(() => first.result.current.timer.toggle());
    act(() => vi.advanceTimersByTime(10_000));
    act(() => first.result.current.timer.toggle()); // pause at 1490
    first.unmount();

    const reopened = renderHook(useHarness);
    expect(reopened.result.current.sessionLog.activeSession?.isRunning).toBe(false);
    expect(reopened.result.current.timer.timeLeft).toBe(1490);
    reopened.unmount();

    // Running → recovered as Failed (FR-12).
    localStorage.clear();
    const running = renderHook(useHarness);
    act(() => running.result.current.timer.toggle());
    act(() => vi.advanceTimersByTime(5000));
    running.unmount();

    const afterCrash = renderHook(useHarness);
    expect(afterCrash.result.current.sessionLog.activeSession).toBeNull();
    expect(afterCrash.result.current.sessionLog.history.failedSessions).toHaveLength(1);
  });
});

describe('completion & dismissal (FR-8/9/11)', () => {
  it('reaching zero raises the alarm; only dismissal records a Completed session', () => {
    const { result } = renderHook(useHarness);
    act(() => result.current.timer.changeMode('custom'));
    act(() => result.current.timer.setCustom(0, 2)); // 2-second session
    act(() => result.current.timer.toggle());
    expect(result.current.timer.isRunning).toBe(true);

    act(() => vi.advanceTimersByTime(2000)); // hit zero
    expect(result.current.timer.isAlarming).toBe(true);
    expect(result.current.timer.timeLeft).toBe(0);
    expect(result.current.sessionLog.history.completedSessions).toHaveLength(0);

    act(() => result.current.timer.dismissAlarm());
    expect(result.current.timer.isAlarming).toBe(false);
    expect(result.current.sessionLog.history.completedSessions).toHaveLength(1);
    expect(result.current.sessionLog.tallies.custom).toBe(1);
  });

  it('FR-9: while alarming, reset / mode-change / custom-edit are inert — only dismissal exits', () => {
    const { result } = renderHook(useHarness);
    act(() => result.current.timer.changeMode('custom'));
    act(() => result.current.timer.setCustom(0, 2));
    act(() => result.current.timer.toggle());
    act(() => vi.advanceTimersByTime(2000)); // alarm is up
    expect(result.current.timer.isAlarming).toBe(true);

    // None of these may abandon the session or leave the alarm state.
    act(() => result.current.timer.reset());
    act(() => result.current.timer.changeMode('deep'));
    act(() => result.current.timer.setCustom(1, 0));

    expect(result.current.timer.isAlarming).toBe(true);
    expect(result.current.timer.mode).toBe('custom');
    expect(result.current.sessionLog.history.failedSessions).toHaveLength(0);
    expect(result.current.sessionLog.history.completedSessions).toHaveLength(0);

    // Dismissal is the one and only way out, and it records Completed.
    act(() => result.current.timer.dismissAlarm());
    expect(result.current.sessionLog.history.completedSessions).toHaveLength(1);
  });
});

describe('reset (FR-12)', () => {
  it('resetting a running session records it Failed and returns to the mode duration', () => {
    const { result } = renderHook(useHarness);
    act(() => result.current.timer.toggle());
    act(() => vi.advanceTimersByTime(5000));
    act(() => result.current.timer.reset());

    expect(result.current.timer.isRunning).toBe(false);
    expect(result.current.timer.timeLeft).toBe(1500);
    expect(result.current.sessionLog.history.failedSessions).toHaveLength(1);
  });
});
