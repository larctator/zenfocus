import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { zenAlarm } from './alarm';

// Minimal Web Audio mock — jsdom has no AudioContext. Verifies the lifecycle
// fix: no dangling pulse interval, idempotent start, safe repeated stop.
class FakeParam {
  value = 0;
  setValueAtTime() {}
  exponentialRampToValueAtTime() {}
  setTargetAtTime() {}
  cancelScheduledValues() {}
}
let oscCreated = 0;
class FakeOscillator {
  type = 'sine';
  frequency = new FakeParam();
  connect() {}
  disconnect() {}
  start() {}
  stop() {}
}
class FakeGain {
  gain = new FakeParam();
  connect() {}
  disconnect() {}
}
class FakeAudioContext {
  state = 'running';
  currentTime = 0;
  destination = {};
  createOscillator() {
    oscCreated += 1;
    return new FakeOscillator() as unknown as OscillatorNode;
  }
  createGain() {
    return new FakeGain() as unknown as GainNode;
  }
  resume() {
    return Promise.resolve();
  }
  close() {
    return Promise.resolve();
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  oscCreated = 0;
  (window as unknown as { AudioContext: unknown }).AudioContext =
    FakeAudioContext as unknown as typeof AudioContext;
});

afterEach(() => {
  zenAlarm.stop();
  vi.useRealTimers();
});

describe('zenAlarm lifecycle (plan §4.3)', () => {
  it('start() schedules a pulse interval; stop() clears it with no leak', () => {
    zenAlarm.start();
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    expect(() => vi.advanceTimersByTime(3000)).not.toThrow(); // pulses fire cleanly

    zenAlarm.stop();
    expect(vi.getTimerCount()).toBe(0); // no dangling interval
  });

  it('start() is idempotent — a second call does not stack a new oscillator', () => {
    zenAlarm.start();
    zenAlarm.start();
    expect(oscCreated).toBe(1);
  });

  it('stop() is safe to call repeatedly', () => {
    zenAlarm.start();
    expect(() => {
      zenAlarm.stop();
      zenAlarm.stop();
    }).not.toThrow();
  });
});
