# vite-plugin-electron build workarounds

`vite-plugin-electron/simple` drives the main/preload build (`vite.config.ts`), but two of its defaults don't fit this project and need explicit overrides.

**Working directory on restart.** The plugin spawns Electron with `cwd` set to Vite's `root` (`src/renderer`) by default. That leaves Electron unable to find `package.json`'s `"main"` field or `dist-electron/`, so `onstart` overrides `cwd` to the project root. Both the `main` and `preload` build configs pass the same `onstart`, because whichever of the two finishes building last is the one that actually triggers it. Once Electron is already running, `onstart` calls the plugin's own `reload()` instead of `startup()` again, to resend the build to the running instance rather than spawning a second one.

**Module format for the main build.** `package.json` sets `"type": "module"`, which makes the plugin default to building `main` as an ES module (via `build.lib.formats`). `vite.config.ts`'s `lib: false` is a plain override rather than a replacement — `mergeConfig` concatenates array values like `formats` instead of replacing them, so `lib: false` is the way to opt out. ES modules are the wrong target anyway: Electron's named exports (`app`, `BrowserWindow`, `ipcMain`, ...) aren't statically analyzable under ESM interop. The build is forced to a plain Rollup CJS build instead (matching the preload bundle, which is already CJS), with a `.cjs` extension so Node doesn't try to parse it as ESM.

## Consequences

- Removing either override (the shared `onstart`'s `cwd`, or `main`'s `lib: false`/CJS `rollupOptions`) breaks the packaged/dev build in ways that only show up at runtime, not at typecheck or lint time — `git blame` this ADR before simplifying `vite.config.ts`.
