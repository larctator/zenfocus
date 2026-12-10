# ZenFocus

A Swiss-minimalist, **local-first** Pomodoro focus timer with session tracking. Client-only — no
backend, no accounts, no API keys, no network calls at runtime.

> Built using **Spec-Driven Development**. The specification is the source of truth: see [`specs/spec.md`](specs/spec.md), the design rationale in
> [`specs/plan.md`](specs/plan.md), the task backlog in [`specs/tasks.md`](specs/tasks.md), and the
> governing principles in [`memory/constitution.md`](memory/constitution.md).

## Run locally

**Prerequisites:** Node.js 20+ (developed on Node 26, npm 11).

```bash
npm install
npm run dev      # start the dev server (Vite)
```

Then open the URL Vite prints (default http://localhost:5173).

## Scripts

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start the Vite dev server with HMR. |
| `npm run build` | Type-check (`tsc --noEmit`) then produce a static production build in `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run lint` | Type-check only. |
| `npm test` | Run the Vitest suite once. |
| `npm run test:watch` | Run Vitest in watch mode. |

## Tech stack

React 19 · Vite 6 · TypeScript · Tailwind CSS 4 · Motion · lucide-react · Vitest.

## Status

Milestones **M1–M7 are complete**: the timer (timestamp-based, accurate across tab backgrounding and
reloads), session ledger with Completed/Failed tabs, JSON/Markdown export and JSON import, audible
alarm with notification and tab-title flash, reduced-motion support, and a spec-generated help panel.
The suite has 65 passing tests; lint and build are clean. See
[`specs/verification.md`](specs/verification.md) for the acceptance evidence and the manual checks
still pending on a real machine.

**Next:** M8: publish to GitHub and deploy to GitHub Pages (see [`specs/tasks.md`](specs/tasks.md)).

## Features

- Four modes: Deep Work (25:00), Quick Rest (5:00), Long Break (15:00), and Custom (up to 99:59).
- Sessions are recorded as **Completed** (alarm dismissed) or **Failed** (reset or mode switch).
- Per-mode completion tallies; history persists in `localStorage` until you reset it.
- Date-range filtering, Markdown export, and JSON export/import of your full history.

## License

Apache-2.0.
