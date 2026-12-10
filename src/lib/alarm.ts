/**
 * Synthesized "Zen beep" alarm via the Web Audio API (FR-8): a pulsing A5 tone
 * that loops until stopped.
 *
 * Fixes over the prototype (plan §4.3):
 *  - the pulse interval is a typed field, not `(this as any)._interval`;
 *  - `stop()` clears the interval BEFORE tearing down nodes, with no dangling timer;
 *  - a single AudioContext is created once and reused (the prototype opened/closed
 *    one per alarm), and `unlock()` lets a user gesture pre-authorize it so the
 *    beep is reliably audible when the timer later reaches zero (autoplay policy);
 *  - the gain ramp starts from a tiny positive value, since exponential ramps
 *    from exactly 0 are invalid.
 */
type AudioCtor = typeof AudioContext;

class ZenAlarm {
  private ctx: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private pulseTimer: ReturnType<typeof setInterval> | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor: AudioCtor | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
    if (!Ctor) return null;
    if (!this.ctx) this.ctx = new Ctor();
    return this.ctx;
  }

  /** Pre-authorize audio on a user gesture (e.g. pressing Start) so the alarm can sound later. */
  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  }

  start(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    if (this.oscillator) return; // already sounding — don't stack

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    this.oscillator = osc;
    this.gain = gain;

    const pulse = () => {
      if (!this.ctx || !this.gain) return;
      const t = this.ctx.currentTime;
      this.gain.gain.cancelScheduledValues(t);
      this.gain.gain.setValueAtTime(0.0001, t);
      this.gain.gain.exponentialRampToValueAtTime(0.5, t + 0.1);
      this.gain.gain.setTargetAtTime(0.0001, t + 0.5, 0.1);
    };
    pulse();
    this.pulseTimer = setInterval(pulse, 1000);
  }

  stop(): void {
    if (this.pulseTimer !== null) {
      clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
    if (this.oscillator) {
      try {
        this.oscillator.stop();
      } catch {
        // already stopped — ignore
      }
      this.oscillator.disconnect();
      this.oscillator = null;
    }
    if (this.gain) {
      this.gain.disconnect();
      this.gain = null;
    }
    // The AudioContext is intentionally kept open (and unlocked) for reuse.
  }
}

export const zenAlarm = new ZenAlarm();
