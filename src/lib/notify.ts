/**
 * Out-of-tab completion signals (FR-10 / Q1): a Web Notification and a flashing
 * tab title, so a finished session isn't missed when audio is muted or the tab
 * is backgrounded. Everything degrades gracefully when unsupported or denied.
 */

let flashTimer: ReturnType<typeof setInterval> | null = null;
let savedTitle = '';

/** Request notification permission lazily (call on the first Start gesture). */
export function requestNotificationPermission(): void {
  if (typeof Notification === 'undefined') return;
  if (Notification.permission === 'default') {
    void Notification.requestPermission().catch(() => {});
  }
}

/** Fire the completion signals: a notification (if granted) plus a title flash. */
export function notifyComplete(message: string): void {
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification('ZenFocus', { body: message });
    } catch {
      // some browsers require a ServiceWorkerRegistration — ignore and rely on the flash
    }
  }
  startTitleFlash("⏰ Time's up!");
}

/** Alternate the tab title once per second until stopped. No-op if already flashing. */
export function startTitleFlash(flashText: string): void {
  if (typeof document === 'undefined' || flashTimer !== null) return;
  savedTitle = document.title;
  let showingFlash = false;
  flashTimer = setInterval(() => {
    document.title = showingFlash ? savedTitle : flashText;
    showingFlash = !showingFlash;
  }, 1000);
}

/** Stop flashing and restore the original tab title. */
export function stopTitleFlash(): void {
  if (flashTimer !== null) {
    clearInterval(flashTimer);
    flashTimer = null;
  }
  if (typeof document !== 'undefined' && savedTitle) {
    document.title = savedTitle;
  }
}
