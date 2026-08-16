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
