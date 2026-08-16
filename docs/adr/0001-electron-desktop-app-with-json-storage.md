# Electron desktop app with flat-file JSON storage

We're building a single-register retail POS with no multi-terminal or multi-location needs in sight. We chose a native Electron desktop app over a browser-based web app, and flat JSON files over a database, specifically to avoid paying for problems we don't have yet (a server to run/deploy, a schema/migrations to manage) while a single register with no concurrent access is the only requirement. Electron's main process owns domain logic and file I/O (via `lowdb` reading/writing `catalog.json` and appending to `sales.json`); the renderer (React + TypeScript + Tailwind + shadcn/ui) is UI-only and talks to main through a typed, narrow IPC API (`@electron-toolkit/typed-ipc` over a `contextIsolation` preload bridge — the renderer never touches Node or the filesystem directly). Because `lowdb` is pure ESM, the whole app builds as ESM (`"type": "module"`), which rules out any CJS-only Electron tooling going forward.

## Considered Options

- **Web app** (browser-based, runs on any device) — rejected: still needs a server process to host it even for one register, and a POS terminal is more reliably deployed as an installable app than a browser tab that has to stay open and can't fully guarantee offline behavior.
- **Database (e.g. SQLite)** — rejected for now: no querying, concurrency, or multi-register access needed yet; JSON files are enough for one register's append-only sales log and read-only catalog. Revisit if/when multi-register support is added.

## Consequences

- Catalog and theme files are read-only seed data, packaged via electron-builder's `extraResources` (read from `resourcesPath` when packaged, from the repo's `data/` directory in dev). `sales.json` instead lives in Electron's per-user `userData` directory, so completed sales survive app updates and reinstalls that would otherwise overwrite `resourcesPath`.
- Multi-register support later means replacing the JSON files with something that handles concurrent writers — a real migration, not a config change.
- The renderer/main split means all domain logic (Sale, Line, Payment) must be testable as plain TypeScript, independent of Electron — which also made unit testing with Vitest straightforward with no Electron test harness needed for that layer.
