# Plugin architecture: static registries and a typed data bridge

We're introducing a plugin system so optional functionality (starting with decorating each Item's card with an image) can be added without growing the core app's UI/logic for every feature a store might or might not want. A plugin is a plain TypeScript module folder under `plugins/<name>/`, self-contained (its own code, data, and assets) — not a separately versioned npm package, since this is a single-repo desktop app with no plugin marketplace or independent install story.

Each plugin ships two entry points, one per Electron process it needs to touch: `main.ts` for data resolution (has `fs`/Node access, like the rest of main) and `renderer.tsx` for the UI it contributes (has React, like the rest of the renderer). A plugin can't share one entry module across both, because Vite bundles main and renderer as separate targets with disjoint capabilities (`docs/adr/0002-vite-plugin-electron-build-workarounds.md`).

Plugins are discovered via a static registry: adding a plugin means adding one import line to a small registry file per process, not scanning `plugins/` at runtime. Enable/disable is a separate, later concern: `data/plugins.config.json` (mirroring `data/theme-config.json`'s role — see `.scratch/theming/spec.md`) is read once by main at startup, `{ "<plugin-id>": { "enabled": bool, "options": {...} } }` per plugin. The renderer learns what's active via a new `getEnabledPlugins()` IPC call, the same pattern as the existing `getTheme()`. Activation changes take effect on restart only — no runtime hot-toggle.

The extension point itself is a function `(item: Item) => ReactNode` that a plugin's `renderer.tsx` registers; the app renders the result into one fixed slot on the existing Item card (e.g. an image area), never handing a plugin control of the whole card. Data reaches that function through one generic, typed IPC bridge — `getPluginData(pluginId, itemIds: string[])` — fetched once in bulk when the catalog loads (alongside the existing `getCatalog()` call), not per-card, and typed per plugin via a shared `PluginMainModule<TData>` / `PluginRendererModule<TData>` contract in `src/shared/` rather than an `unknown`-typed passthrough plugins would have to cast themselves.

Any plugin resolution failure (corrupt data, missing file) falls back silently to that plugin's own default, mirroring the theme system's fallback-to-default-on-parse-failure — a broken plugin must not stop the register from opening or crash it mid-shift.

## Considered Options

- **Runtime plugin discovery** (scan `plugins/` on startup, zero code changes to add a plugin) — rejected: main is Vite-bundled at build time, so a plugin not statically imported wouldn't be in the bundle. True runtime discovery would need plugins to ship pre-compiled JS with their own entry point (undermining the "plain module, no `package.json`" choice) or a runtime TS-compile step. A one-line registry import is a trivial cost by comparison.
- **Separately versioned plugin packages** (own `package.json`, installed independently) — rejected: this is a single-repo desktop app with no plugin marketplace; independent versioning/publishing is infrastructure this project doesn't need yet.
- **Data-only extension points** (plugin registers a data resolver; core app owns all rendering) — rejected in favor of letting plugins contribute actual UI (`(item) => ReactNode`). Decorating a card is inherently a rendering concern, and forcing every visual variation through the core app's rendering code would make the "plugin" boundary mostly cosmetic.
- **Per-plugin dedicated IPC channels** (e.g. a bespoke `getItemImage` channel) — rejected in favor of one generic `getPluginData(pluginId, itemIds)` bridge, so `window.pos`'s surface doesn't grow with every plugin added.
- **Per-card, on-demand data fetching** (each card's component calls the bridge on its own mount) — rejected in favor of one bulk fetch per catalog load: a POS catalog renders many cards at once, and per-card round-trips mean avoidable IPC chatter and per-card loading flicker.

## Consequences

- Adding a plugin touches four things: its own `plugins/<name>/` folder (code + data + assets), one import line in each process's static registry, an entry in `data/plugins.config.json`, and — if it needs a new data shape — an addition to the shared `PluginMainModule`/`PluginRendererModule` typed contract.
- The extension surface is deliberately narrow for now: one fixed card-image slot, nothing else. Extending it to other UI locations or to business-logic hooks (e.g. sale calculation) means growing this same static-registry/typed-bridge pattern, not inventing a new mechanism.
- Because activation is read once at startup, toggling a plugin requires restarting the app — acceptable for a POS terminal that's rarely reconfigured mid-shift, consistent with the single-register assumptions in `docs/adr/0001-electron-desktop-app-with-json-storage.md`.
