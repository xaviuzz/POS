import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import electron from 'vite-plugin-electron/simple'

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
    emptyOutDir: true,
    dynamicImportVarsOptions: {
      exclude: [path.resolve(__dirname, 'src/renderer/src/plugins/loadPluginRendererModules.ts')]
    }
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
