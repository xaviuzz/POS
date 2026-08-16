# External plugin loading and management

Status: ready-for-agent

## Problem Statement

Today a plugin (`docs/adr/0003-plugin-architecture.md`) must be written inside this repo: it's statically imported into a small per-process registry file, ships as plain TypeScript bundled by the app's own Vite build, and its enabled/disabled state is a hand-edited JSON file read once at startup — toggling it means a developer edits `data/plugins.config.json` and rebuilds. There's no way for someone outside this repo to author a plugin, and no way for a shop owner to turn one on or off without a developer.

## Solution

Move plugins to independently built, independently distributed packages (`docs/adr/0004-external-plugin-loading.md`) that a shop owner installs by dropping a folder into a plugins directory, and manages — enable, disable, see what's installed — from a new Options screen in the app, with changes applied via an automatic restart.

## User Stories

Sliced for atomic, one-at-a-time implementation (see `## Story Sequencing` below) — each story ships with the app fully working, in dependency order.

1. [x] As an external plugin author, I want to build my plugin with its own `package.json` and build script producing a self-contained bundle, so I don't need this repo's build system, its dependency versions, or a PR into this repo.
2. [ ] As a shop owner, I want the app to discover and load plugins dropped into a plugins directory — with a broken or incompatible plugin skipped rather than crashing the register — proven end-to-end by `item-image` migrated onto this mechanism, so plugin functionality can come from outside this repo without a rebuild.
3. [ ] As a shop owner, I want to enable or disable an installed plugin from an Options screen, with changes requiring confirmation and an automatic restart to take effect, so I don't need a developer or a manual config edit to change what's active.
4. [ ] As a shop owner, I want to see which installed plugins failed to load, so I know something needs attention instead of a feature silently not working.

## Story Sequencing

The original slicing (drafted before this repo's code was mapped) had 7 stories that looked independent but weren't — implementing them in listed order would have regressed the app partway through. Re-sliced into the 4 above:

- **Story 1** is prep only: it applies the package/build format to `item-image` without changing how the host loads it, so nothing about the running app changes yet.
- **Story 2** merges what were four separate-looking stories — directory discovery, "install by dropping a folder," crash-safety, and the `item-image` migration — because they can't ship independently. Swapping the static registry for directory-scanning discovery would drop `item-image` (the app's only plugin) the moment it lands, unless `item-image`'s migration onto the new mechanism lands in the same change. "Install by dropping a folder" isn't separate code on top of discovery — it's discovery observed from the shop owner's side, verified manually rather than built twice. Crash-safety (skip, don't crash) is likewise not a separable follow-up: shipping dynamic loading without failure handling around it isn't an acceptable intermediate state.
- **Story 3** merges the original enable/disable and confirm+restart stories: a toggle that doesn't persist or restart isn't usable value on its own, and both need Story 2's real discovered-plugin list to have anything to toggle.
- **Story 4** is genuinely additive — small, and dependent only on Story 2's failure-tracking and Story 3's Options screen already existing.

## Implementation Decisions

- **Plugin package shape**: `<plugin-id>/package.json` (with a `pos` field declaring `{ id, version, main: <path to compiled main-process bundle>, renderer: <path to compiled renderer bundle>, slot }`), plus whatever build script the author chooses, producing self-contained bundles (dependencies inlined — the host never runs `npm install` for a plugin).
- **Install location**: `app.getPath('userData')/plugins/<plugin-id>/`, mirroring `sales.json`'s existing use of `userData` for anything the running app needs to write (`src/main/index.ts`'s current `salesPath`). `data/plugins.config.json` moves alongside it, to `userData/plugins.config.json`.
- **Discovery**: on startup, main scans the `userData/plugins/` directory, reads each subfolder's `package.json` `pos` field, and builds the runtime plugin list from that — replacing the static per-process registry imports in `src/main/plugins/registry.ts` / `src/renderer/src/plugins/registry.ts`.
- **Default activation**: a discovered plugin with no matching entry in `plugins.config.json` defaults to `{ enabled: false }`.
- **Load failure handling**: a plugin whose bundle throws on import or is missing a required export is skipped (not loaded, doesn't stop startup) and recorded with a failure reason surfaced in the Options screen.
- **Renderer loading mechanism**: register a `plugin://` protocol in main (`protocol.registerSchemesAsPrivileged` + a handler serving files from `userData/plugins/<id>/`), so the renderer loads a plugin's compiled renderer bundle via `import('plugin://<id>/<renderer-entry>')`.
- **Main-process loading mechanism**: dynamic `import()` (or `require()`, matching the CJS output ADR-0002 already forces for main) of the compiled main-entry file at its `userData` path.
- **Options screen**: new screen listing every discovered plugin (name, version, enabled/disabled, failed-to-load indicator if applicable). Toggling accumulates pending changes; an "Apply & Restart" action shows a confirm dialog (same component pattern as `ExitConfirmDialog`) and, on confirm, persists the batched changes to `plugins.config.json` then triggers an app restart (`app.relaunch()` + `app.exit()`, exposed via a new `window.pos` IPC call mirroring the existing `quit()`).
- **Entry point**: a new Options button, `fixed left-6 bottom-6` (mirrors `ExitButton`'s `fixed right-6 bottom-6`), rendered alongside `ExitButton` in `App.tsx`.
- **`item-image` migration**: gains its own `package.json` (`pos` field, build script bundling `main.ts`/`renderer.tsx` into self-contained output) and is no longer statically imported. It is *not* pre-seeded into a fresh `userData/plugins/` — a fresh install starts with zero plugins, same as any other plugin the shop owner must drop in.
- **No versioned SDK yet**: `src/shared/plugin.ts`'s `PluginMainModule`/`PluginRendererModule` types stay as internal repo types for now; no compatibility check at load time. Revisit once a second or genuinely external plugin exists to design the contract against.
- **No sandboxing**: an installed plugin's main-process half gets the same `fs`/Node access `item-image/main.ts` has today. Installing a plugin is a fully trusted act.

## Testing Decisions

- Manifest discovery/parsing (reading `userData/plugins/`, extracting the `pos` field, defaulting to disabled, detecting a missing/malformed manifest) is pure data transformation — unit test with Vitest, matching the precedent set by `pluginsRepository.test.ts`/`themeRepository.test.ts`: valid manifest, missing `pos` field, missing `package.json`, plugin dir with no matching config entry.
- Load-failure handling (bundle throws, missing required export) — unit test the classification/skip logic in isolation; the actual dynamic `import()` call and `plugin://` protocol wiring are thin Electron glue, not unit tested, deferred to e2e (consistent with `getEnabledPlugins`/`getPluginData` in the `item-image` spec).
- Options screen rendering, toggle-batching state, and the restart IPC call are thin UI/Electron glue — deferred to e2e, same reasoning as `ItemCardImageSlot`/`ExitButton` in prior specs.

## Out of Scope

- A published/versioned plugin SDK and load-time compatibility checking — deferred until a real second or external plugin exists (see ADR-0004's Considered Options).
- Sandboxing a plugin's `fs`/network access.
- Hot-swap / true runtime toggle without a restart.
- Any in-app install flow (file picker, URL fetch, marketplace) — installing is still "drop a folder into the plugins directory by hand."
- Per-plugin settings UI beyond enable/disable + name/version, even though `plugins.config.json`'s `options: {}` field already exists per plugin.
- Migrating any user's existing `data/plugins.config.json` from its old `resourcesPath` location — this is pre-release software with no installed base to migrate.

## Further Notes

- Governing architecture decision: `docs/adr/0004-external-plugin-loading.md`, which supersedes the static-registry and restart-only-hand-edited-config parts of `docs/adr/0003-plugin-architecture.md`. The extension-point design (fixed card slot, typed data bridge) is unchanged.
- `item-image`'s own spec (`.scratch/item-image/spec.md`) describes its original, now-superseded implementation; this spec's migration story doesn't rewrite that history, only moves `item-image` onto the new loading mechanism.

## Comments

- Story 1: [plugins/item-image/package.json](../../plugins/item-image/package.json) gains a `pos` field (`{ id, version, main: "dist/main.cjs", renderer: "dist/renderer.js", slot: "item-card-image" }`) and [plugins/item-image/build.mjs](../../plugins/item-image/build.mjs), an esbuild script producing two self-contained bundles: `dist/main.cjs` (CJS, Node platform, only Node builtins left external — matches ADR-0002's `.cjs`-for-main convention) and `dist/renderer.js` (ESM, browser platform, `react` inlined via the plugin's own `dependencies`). `main.ts`/`renderer.tsx`'s `import type` references into this repo's `src/shared`/`@domain` stay as-is — erased by esbuild at build time, so they don't need resolving. This is prep only: `src/main/plugins/registry.ts` and `src/renderer/src/plugins/registry.ts` still statically import the plugin's TypeScript source directly, unchanged; `dist/` is untracked (covered by the existing root `dist/` gitignore rule) and not wired into the running app yet — that's Story 2.
