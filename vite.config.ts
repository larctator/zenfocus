import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// ZenFocus is a purely client-side app (Constitution Article I): no server,
// no proxy, no env secrets. This config is intentionally minimal.
// Production builds are served from GitHub Pages under /zenfocus/; dev stays at /.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/zenfocus/' : '/',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    // A concrete origin so jsdom exposes localStorage (opaque "about:blank" does not).
    environmentOptions: { jsdom: { url: 'http://localhost/' } },
    setupFiles: './src/setupTests.ts',
    css: true,
  },
}));
