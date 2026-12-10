/**
 * Pure time helpers. No React, no DOM — trivially unit-testable (Constitution VII).
 * All timekeeping math lives here so the timer (M3) and formatting stay honest.
 */
import { TimerMode, TIMER_CONFIGS } from '../types';

/** Format a duration in seconds as `MM:SS` (zero-padded). Negatives clamp to 0. */
export function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

/** Clamp raw custom inputs to the allowed ranges (FR-2): minutes 0–99, seconds 0–59. */
export function clampCustom(minutes: number, seconds: number): { minutes: number; seconds: number } {
  return { minutes: clamp(minutes || 0, 0, 99), seconds: clamp(seconds || 0, 0, 59) };
}

/** Total seconds for a (clamped) custom minutes:seconds pair. */
export function customDurationSec(minutes: number, seconds: number): number {
  const c = clampCustom(minutes, seconds);
  return c.minutes * 60 + c.seconds;
}

/** Effective duration in seconds for a mode. For custom, pass the resolved custom seconds. */
export function getDuration(mode: TimerMode, customSec = 0): number {
  return mode === 'custom' ? customSec : TIMER_CONFIGS[mode].duration;
}

/**
 * Remaining whole seconds from a target end timestamp (Constitution IV).
 * Uses ceil so the clock shows the full duration at start and hits 0 exactly at end.
 */
export function remainingSeconds(endTimestamp: number, now: number): number {
  return Math.max(0, Math.ceil((endTimestamp - now) / 1000));
}

/** MM-DD-YYYY in local time. */
export function formatSessionDate(when: Date): string {
  const mm = String(when.getMonth() + 1).padStart(2, '0');
  const dd = String(when.getDate()).padStart(2, '0');
  return `${mm}-${dd}-${when.getFullYear()}`;
}

/** 24h HH:MM in local time. */
export function formatSessionTime(when: Date): string {
  const hh = String(when.getHours()).padStart(2, '0');
  const mi = String(when.getMinutes()).padStart(2, '0');
  return `${hh}:${mi}`;
}

/** Display label for a session, including custom duration when relevant. */
export function sessionTypeLabel(mode: TimerMode, durationSec: number): string {
  return mode === 'custom'
    ? `Custom Timer (${formatTime(durationSec)})`
    : TIMER_CONFIGS[mode].label;
}
