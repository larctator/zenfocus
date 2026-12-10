import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { startTitleFlash, stopTitleFlash, notifyComplete } from './notify';

beforeEach(() => {
  vi.useFakeTimers();
  document.title = 'ZenFocus — Minimalist Pomodoro';
});

afterEach(() => {
  stopTitleFlash();
  vi.useRealTimers();
});

describe('title flash (FR-10)', () => {
  it('alternates the tab title, then restores it on stop', () => {
    const original = document.title;
    startTitleFlash('FLASH');

    vi.advanceTimersByTime(1000);
    expect(document.title).toBe('FLASH');

    vi.advanceTimersByTime(1000);
    expect(document.title).toBe(original);

    stopTitleFlash();
    expect(document.title).toBe(original);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not stack a second interval while already flashing', () => {
    startTitleFlash('A');
    startTitleFlash('B');
    expect(vi.getTimerCount()).toBe(1);
  });
});

describe('notifyComplete graceful degradation', () => {
  it('does not throw when the Notification API is unavailable', () => {
    // jsdom has no Notification global.
    expect(() => notifyComplete('done')).not.toThrow();
  });
});
