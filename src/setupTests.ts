// Extends Vitest's `expect` with jest-dom matchers (toBeInTheDocument, etc.).
import '@testing-library/jest-dom/vitest';

// This jsdom build does not expose `localStorage`, so install a minimal
// in-memory implementation for tests. Production always uses the real browser
// Storage; this shim exists only under Vitest.
if (typeof globalThis.localStorage === 'undefined') {
  const createMemoryStorage = (): Storage => {
    const store = new Map<string, string>();
    return {
      get length() {
        return store.size;
      },
      clear: () => store.clear(),
      getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      removeItem: (key: string) => {
        store.delete(key);
      },
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
    } as Storage;
  };

  const memory = createMemoryStorage();
  Object.defineProperty(globalThis, 'localStorage', { value: memory, configurable: true });
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'localStorage', { value: memory, configurable: true });
  }
}
