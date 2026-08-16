# External plugins: dynamic loading, manifest discovery, and userData installs

Supersedes [ADR-0003](0003-plugin-architecture.md) for the decisions that scenario didn't anticipate: plugins authored and built by people outside this repo, and enabling/disabling a plugin without a developer touching the registry. ADR-0003's extension-point design (one fixed card-image slot, the typed `PluginMainModule`/`PluginRendererModule` data bridge) is unchanged and still governs — this ADR only changes how a plugin's code arrives and activates.

We're preparing for plugins authored outside this repo, compiled independently, and dropped into an install after the fact — a scenario ADR-0003 didn't have when it chose static registry imports and rejected separately versioned packages. That rejection held for repo-authored plugins; it doesn't hold once a plugin's code isn't available at the host's build time.

Each plugin still ships one entry point per Electron process (per ADR-0003), but now as its own package: a `package.json` (declaring metadata under a `pos` field — id, version, entry paths for the compiled main/renderer bundles, target slot) plus its own build script producing a self-contained bundle per process, dependencies inlined, so the host never runs `npm install` for a plugin. The host discovers plugins by scanning a plugins directory at startup and reading each manifest, replacing ADR-0003's static per-process registry import. A plugin found with no matching entry in the config defaults to disabled. A plugin whose bundle fails to load (throws, missing exports) is skipped and flagged in the Options screen rather than taking down the register — the same fallback stance ADR-0003 established, extended to a new failure mode ADR-0003 didn't have (previously, every plugin was known-good at build time).

Because the host can no longer assume it built every plugin it's loading, both the plugins directory and its config move from `process.resourcesPath` (read-only after install — a safe assumption under static bundling, not under runtime drop-in) to `app.getPath('userData')`, the same writable, update-surviving location `sales.json` already uses ([ADR-0001](0001-electron-desktop-app-with-json-storage.md)).

The renderer's `contextIsolation: true` / `nodeIntegration: false` boundary (`src/main/index.ts`) means it can't `import()` a plugin bundle off disk directly. A `plugin://` protocol registered in main serves files from the plugins directory, so the renderer loads a plugin via a normal `import('plugin://<id>/renderer.js')` instead of piping bundle source through IPC.

Enable/disable moves from ADR-0003's "restart-only, no runtime toggle, config hand-edited" to a dedicated Options screen (a button mirroring `ExitButton`'s placement) that lets several plugins be toggled and applies all pending changes together with one confirm dialog and an automatic restart — still not a hot in-place toggle, but no longer requiring a developer or a manual config edit either.

`item-image`, ADR-0003's original plugin, is migrated to this same format to prove the mechanism end-to-end, but is not pre-seeded into a fresh install — like any plugin now, it must be dropped into the plugins directory manually.

## Considered Options

- **Extend the static registry to also read a filesystem manifest at build time** (a code-gen step scanning `plugins/` and writing the registry file before `vite build`) — rejected: still requires the plugin's source to exist in this repo, or be vendored in, at build time — exactly what external authorship rules out.
- **Ship the plugin API as a versioned SDK package now, with a load-time compatibility check** — deferred, not rejected: there's no second or external plugin yet to design the contract against; revisit once one exists rather than guessing at a version-compat shape today.
- **Sandbox a plugin's main-process access** (restrict `fs`/network to its own folder) — rejected for now: installing a plugin is treated as a fully trusted act, like installing an npm package or a VSCode extension. Sandboxing is a substantial feature of its own, explicitly out of scope rather than silently skipped.
- **Hot-swap a plugin's code while the app keeps running** (true runtime enable/disable, no restart) — rejected: a POS terminal restarting after a deliberate settings change is an acceptable cost, consistent with ADR-0003's original reasoning, and avoids module-cache invalidation and safely tearing down a plugin's mounted UI mid-session.
- **Pipe a plugin's renderer bundle through IPC as text, loaded via a Blob URL** — rejected in favor of the `plugin://` protocol: keeps plugin loading as a plain ES module import rather than IPC-plumbed source text, and matches how browser/VSCode extensions serve their own assets.

## Consequences

- Adding or removing a plugin no longer touches this repo's registry files — dropping a folder into the userData plugins directory (or removing it), then a startup rescan, is the whole mechanism. ADR-0003's "adding a plugin touches four things" consequence no longer applies to external plugins; `item-image`, migrated to this format, now works the same way.
- The extension surface (one fixed card-image slot) is unchanged — nothing here changes what a plugin is allowed to do to the UI, only how its code arrives and activates.
- No plugin marketplace, no in-app install flow, no plugin sandboxing, no published SDK — all deliberately deferred, not designed away. Revisit when an actual external plugin, or a security incident, forces the question.
- Toggling now means writing config from the running app to `userData` plus a full restart. That restart isn't a new risk to in-progress work — sale state is already persisted and reloaded on launch (ADR-0001), so a restart doesn't drop a sale.
