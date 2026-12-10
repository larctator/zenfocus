/**
 * The countdown controller. Coordinates the persisted ActiveSession (the source
 * of truth for a running/paused timer) with the session ledger.
 *
 * Constitution IV: remaining time is ALWAYS computed from wall-clock timestamps
 * (`Date.now()` vs. `endTimestamp`), never by accumulating ticks. The 1 Hz
 * interval and the `visibilitychange` listener only nudge a re-render — so the
 * displayed time stays correct across tab backgrounding and throttling (FR-6).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { TimerMode } from '../types';
import { customDurationSec, getDuration, remainingSeconds } from '../lib/time';
import { zenAlarm } from '../lib/alarm';
import { requestNotificationPermission } from '../lib/notify';
import { UseSessionLog } from './useSessionLog';

export interface UseTimer {
  mode: TimerMode; // the mode currently reflected on screen
  customMinutes: number;
  customSeconds: number;
  timeLeft: number; // seconds to display
  duration: number; // full duration of the current mode/session (for the ring)
  progress: number; // 0..1 remaining fraction
  isRunning: boolean; // actively counting down
  isPaused: boolean; // an in-progress session that is halted
  isAlarming: boolean; // reached zero, awaiting dismissal (FR-8/9)
  toggle: () => void; // play / pause, or dismiss the alarm
  reset: () => void; // abandon → Failed, back to idle (FR-12)
  dismissAlarm: () => void; // acknowledge completion → Completed (FR-11)
  changeMode: (mode: TimerMode) => void;
  setCustom: (minutes: number, seconds: number) => void;
}

export function useTimer(sessionLog: UseSessionLog): UseTimer {
  const { activeSession } = sessionLog;

  const [mode, setMode] = useState<TimerMode>(() => activeSession?.mode ?? 'deep');
  const [customMinutes, setCustomMinutes] = useState(25);
  const [customSeconds, setCustomSeconds] = useState(0);
  const [isAlarming, setIsAlarming] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const refreshNow = useCallback(() => setNow(Date.now()), []);

  // --- derived state (recomputed every render from `now`) ------------------
  const customSec = customDurationSec(customMinutes, customSeconds);
  const currentMode = activeSession?.mode ?? mode;

  let timeLeft: number;
  let isCounting = false;
  if (activeSession) {
    if (activeSession.isRunning && activeSession.endTimestamp != null && !isAlarming) {
      timeLeft = remainingSeconds(activeSession.endTimestamp, now);
      isCounting = timeLeft > 0;
    } else {
      timeLeft = isAlarming ? 0 : activeSession.remainingSec;
    }
  } else {
    timeLeft = getDuration(mode, customSec);
  }

  const duration = activeSession ? activeSession.durationSec : getDuration(mode, customSec);
  const progress = duration > 0 ? timeLeft / duration : 0;
  const isPaused = !!activeSession && !activeSession.isRunning && !isAlarming;

  // --- mount recovery (FR-12/FR-13) ---------------------------------------
  // A session that was RUNNING when the page closed is abandoned → Failed.
  // A deliberately PAUSED session is left intact so it can resume. Runs once,
  // before the tick/completion effects, so it wins any race.
  const recovered = useRef(false);
  useEffect(() => {
    if (recovered.current) return;
    recovered.current = true;
    if (activeSession?.isRunning) sessionLog.failActiveSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- 1 Hz re-render + recompute-on-visibility ----------------------------
  useEffect(() => {
    if (!isCounting) return;
    const id = setInterval(refreshNow, 1000);
    const onVisible = () => {
      if (!document.hidden) refreshNow(); // throttled while hidden → catch up on return
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [isCounting, refreshNow]);

  // --- completion: running session hits zero → alarm (FR-8) ----------------
  useEffect(() => {
    if (
      activeSession &&
      activeSession.isRunning &&
      activeSession.endTimestamp != null &&
      !isAlarming &&
      remainingSeconds(activeSession.endTimestamp, now) <= 0
    ) {
      setIsAlarming(true);
      sessionLog.setActiveSession({
        ...activeSession,
        isRunning: false,
        endTimestamp: null,
        remainingSec: 0,
      });
    }
  }, [now, activeSession, isAlarming, sessionLog]);

  // --- actions -------------------------------------------------------------
  const start = useCallback(() => {
    zenAlarm.unlock(); // pre-authorize audio on this user gesture (autoplay policy)
    if (activeSession) {
      if (!activeSession.isRunning) {
        sessionLog.setActiveSession({
          ...activeSession,
          isRunning: true,
          endTimestamp: Date.now() + activeSession.remainingSec * 1000,
        });
        refreshNow();
      }
      return;
    }
    const durationSec = getDuration(mode, customSec);
    if (durationSec <= 0) return; // FR-3: cannot start a zero-length timer
    requestNotificationPermission(); // lazy permission on first start (FR-10)
    sessionLog.beginSession(mode, durationSec);
    refreshNow();
  }, [activeSession, mode, customSec, sessionLog, refreshNow]);

  const pause = useCallback(() => {
    if (activeSession?.isRunning && activeSession.endTimestamp != null) {
      sessionLog.setActiveSession({
        ...activeSession,
        isRunning: false,
        endTimestamp: null,
        remainingSec: remainingSeconds(activeSession.endTimestamp, Date.now()),
      });
    }
  }, [activeSession, sessionLog]);

  const dismissAlarm = useCallback(() => {
    if (!isAlarming) return;
    sessionLog.completeSession(); // record Completed (FR-11)
    setIsAlarming(false);
    refreshNow();
  }, [isAlarming, sessionLog, refreshNow]);

  const toggle = useCallback(() => {
    if (isAlarming) {
      dismissAlarm();
      return;
    }
    if (activeSession?.isRunning) pause();
    else start();
  }, [isAlarming, activeSession, dismissAlarm, pause, start]);

  const reset = useCallback(() => {
    if (isAlarming) return; // during the alarm the only exit is dismissal (FR-9)
    if (activeSession) sessionLog.failActiveSession(); // abandon → Failed (FR-12)
    refreshNow();
  }, [isAlarming, activeSession, sessionLog, refreshNow]);

  const changeMode = useCallback(
    (newMode: TimerMode) => {
      if (isAlarming) return; // alarm overlay is dismiss-only (FR-9)
      if (newMode === currentMode) return; // FR-7: selecting the active mode is a no-op
      if (activeSession) sessionLog.failActiveSession(); // switching abandons (FR-12)
      setMode(newMode);
      refreshNow();
    },
    [isAlarming, currentMode, activeSession, sessionLog, refreshNow],
  );

  const setCustom = useCallback(
    (minutes: number, seconds: number) => {
      if (isAlarming) return; // alarm overlay is dismiss-only (FR-9)
      setCustomMinutes(Math.min(99, Math.max(0, Math.round(minutes) || 0)));
      setCustomSeconds(Math.min(59, Math.max(0, Math.round(seconds) || 0)));
      // Editing the custom duration mid-custom-session abandons it (FR-12).
      if (activeSession?.mode === 'custom') sessionLog.failActiveSession();
    },
    [isAlarming, activeSession, sessionLog],
  );

  return {
    mode: currentMode,
    customMinutes,
    customSeconds,
    timeLeft,
    duration,
    progress,
    isRunning: isCounting,
    isPaused,
    isAlarming,
    toggle,
    reset,
    dismissAlarm,
    changeMode,
    setCustom,
  };
}
