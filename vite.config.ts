import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import electron from 'vite-plugin-electron/simple'

// vite-plugin-electron spawns Electron with cwd = Vite's `root` (src/renderer)
// by default; override it to the project root so Electron finds package.json's
// "main" field and dist-electron/. Whichever of main/preload finishes building
// last is the one that actually triggers this, so both need it — and once
// Electron is already running, defer to its own reload() (which resends the
// build to the running instance) rather than spawning a second instance.
function onstart({
  startup,
  reload
}: {
  startup: (argv: string[], opts: { cwd: string }) => void
  reload: () => void
}): void {
  if ((process as NodeJS.Process & { electronApp?: unknown }).electronApp) {
    reload()
  } else {
    startup(['.', '--no-sandbox'], { cwd: __dirname })
  }
}

export default defineConfig({
  root: path.resolve(__dirname, 'src/renderer'),
  resolve: {
    alias: {
      '@renderer': path.resolve(__dirname, 'src/renderer/src'),
      '@domain': path.resolve(__dirname, 'src/domain'),
      '@shared': path.resolve(__dirname, 'src/shared')
    }
  },
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true
  },
  plugins: [
    react(),
    tailwindcss(),
    electron({
      main: {
        entry: path.resolve(__dirname, 'src/main/index.ts'),
        onstart,
        vite: {
          build: {
            outDir: path.resolve(__dirname, 'dist-electron/main'),
            // package.json has "type": "module", which makes the plugin
            // default to building main as an ES module (build.lib.formats,
            // which merges with `lib: false` here as a plain override since
            // mergeConfig concatenates array values like `formats` instead
            // of replacing them). Electron's named exports (app,
            // BrowserWindow, ipcMain, ...) aren't statically analyzable
            // under ESM interop, so drop lib mode for a plain rollup build
            // forced to CJS (like the preload bundle already does) with a
            // .cjs extension so Node doesn't parse it as ESM.
            lib: false,
            rollupOptions: {
              input: path.resolve(__dirname, 'src/main/index.ts'),
              external: ['electron', 'lowdb', 'lowdb/node'],
              output: {
                format: 'cjs',
                entryFileNames: 'index.cjs'
              }
            }
          }
        }
      },
      preload: {
        input: path.resolve(__dirname, 'src/preload/index.ts'),
        onstart,
        vite: {
          build: {
            outDir: path.resolve(__dirname, 'dist-electron/preload')
          }
        }
      }
    })
  ]
})
