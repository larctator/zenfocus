import { describe, it, expect } from 'vitest';
import {
  formatTime,
  clampCustom,
  customDurationSec,
  getDuration,
  remainingSeconds,
  formatSessionDate,
  formatSessionTime,
  sessionTypeLabel,
} from './time';

describe('formatTime', () => {
  it('formats whole minutes (25:00 for Deep Work default)', () => {
    expect(formatTime(25 * 60)).toBe('25:00');
  });
  it('zero-pads minutes and seconds', () => {
    expect(formatTime(65)).toBe('01:05');
  });
  it('clamps negative input to 00:00', () => {
    expect(formatTime(-10)).toBe('00:00');
  });
  it('floors fractional seconds', () => {
    expect(formatTime(59.9)).toBe('00:59');
  });
});

describe('clampCustom (FR-2)', () => {
  it('caps minutes at 99 and seconds at 59', () => {
    expect(clampCustom(150, 90)).toEqual({ minutes: 99, seconds: 59 });
  });
  it('floors negatives to 0', () => {
    expect(clampCustom(-5, -1)).toEqual({ minutes: 0, seconds: 0 });
  });
});

describe('customDurationSec', () => {
  it('sums clamped minutes and seconds', () => {
    expect(customDurationSec(1, 30)).toBe(90);
    expect(customDurationSec(150, 90)).toBe(99 * 60 + 59);
  });
});

describe('getDuration', () => {
  it('returns preset durations for fixed modes', () => {
    expect(getDuration('deep')).toBe(1500);
    expect(getDuration('quick')).toBe(300);
    expect(getDuration('long')).toBe(900);
  });
  it('returns the supplied custom seconds for custom', () => {
    expect(getDuration('custom', 42)).toBe(42);
  });
});

describe('remainingSeconds (Constitution IV)', () => {
  const now = 1_000_000;
  it('returns full seconds at the start of a session', () => {
    expect(remainingSeconds(now + 25_000, now)).toBe(25);
  });
  it('never goes negative once the end has passed', () => {
    expect(remainingSeconds(now - 5_000, now)).toBe(0);
  });
  it('ceils partial seconds so the boundary shows until fully elapsed', () => {
    expect(remainingSeconds(now + 24_400, now)).toBe(25);
  });
});

describe('session date/time formatting', () => {
  // Constructed with local-time components, so assertions are timezone-independent.
  const when = new Date(2026, 0, 5, 13, 7); // Jan 5 2026, 13:07 local
  it('formats date as MM-DD-YYYY', () => {
    expect(formatSessionDate(when)).toBe('01-05-2026');
  });
  it('formats time as 24h HH:MM', () => {
    expect(formatSessionTime(when)).toBe('13:07');
  });
});

describe('sessionTypeLabel', () => {
  it('uses the mode label for fixed modes', () => {
    expect(sessionTypeLabel('deep', 1500)).toBe('Deep Work');
  });
  it('includes the custom duration for custom', () => {
    expect(sessionTypeLabel('custom', 1500)).toBe('Custom Timer (25:00)');
  });
});
