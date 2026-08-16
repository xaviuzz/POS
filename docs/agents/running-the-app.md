# Running the app for manual verification

`npm run dev` builds fine but can fail to actually launch the Electron window in some agent sandboxes, with:

```
TypeError: Cannot read properties of undefined (reading 'isPackaged')
```

Cause: if `ELECTRON_RUN_AS_NODE=1` is set in the shell's environment (some agent harnesses set this globally), the `electron` binary spawned by `vite-plugin-electron`'s `onstart` runs as plain Node instead of the real Electron app — `require('electron')` then resolves to a path string instead of the `app`/`BrowserWindow` API, and `app.isPackaged` throws. This is an environment artifact, not a bug in this repo; a normal developer terminal without that variable set is unaffected.

Check first: `env | grep ELECTRON_RUN_AS_NODE`.

## Workaround

Build once, then launch Electron directly, with that variable explicitly unset:

```bash
npx vite build
env -u ELECTRON_RUN_AS_NODE DISPLAY=:1 ./node_modules/electron/dist/electron --no-sandbox .
```

(`DISPLAY` should match whatever X/Wayland display is actually available in the sandbox — check `echo $DISPLAY` first.)

## Self-relaunching code (`app.relaunch()` + `app.exit()`) needs an `app.isPackaged` guard

Any main-process code that restarts the app (e.g. applying a settings change) must skip the relaunch when `!app.isPackaged` — see `applyPluginChanges` in `src/main/index.ts` for the pattern.

Cause: under `npm run dev`, `vite-plugin-electron` spawns and supervises the Electron process, and shuts down its own Vite dev server the moment that process exits. `app.exit()` kills the supervised process; `app.relaunch()`'s replacement process is unsupervised and tries to load `VITE_DEV_SERVER_URL`, but the dev server is already gone — `net::ERR_CONNECTION_REFUSED`, blank window. The only way out is killing everything and running `npm run dev` again. This doesn't affect the packaged build, which has no dev-server dependency.

Guard it the same way `dataDir` resolution already does in `src/main/index.ts`: take the real relaunch path only when `app.isPackaged`; in dev, just apply the change and log that a manual `npm run dev` restart is needed to see it.

## Scripting Chrome DevTools Protocol (CDP) for manual verification

To click through the UI and inspect the live DOM/console/network without a browser, launch with `--remote-debugging-port=9333` (add it to `vite.config.ts`'s `onstart` args for dev-mode verification, or pass it directly to the `electron` binary for the packaged-build workaround above — revert any `vite.config.ts` edit afterward). Then drive it with Node's **built-in global `WebSocket`** (Node 21+) — no need to install `ws` or `chrome-remote-interface`:

```js
const ws = new WebSocket('ws://localhost:9333/devtools/page/<id>')  // get <id> from `curl -s localhost:9333/json`
ws.addEventListener('open', () => {
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: '...', returnByValue: true, awaitPromise: true } }))
})
ws.addEventListener('message', (event) => {
  console.log(JSON.parse(event.data))
})
```

`Runtime.evaluate` covers clicking elements and reading `document.body.innerText`/`innerHTML`; enable `Network`/`Log`/`Runtime` domains first (`Runtime.enable`, `Log.enable`, `Network.enable`) to catch console errors and failed requests when something renders blank.
