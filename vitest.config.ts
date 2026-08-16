import path from 'node:path'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  resolve: {
    alias: {
      '@renderer': path.resolve(__dirname, 'src/renderer/src'),
      '@domain': path.resolve(__dirname, 'src/domain'),
      '@shared': path.resolve(__dirname, 'src/shared')
    }
  },
  plugins: [react()],
  test: {
    environment: 'node',
    include: [
      'src/domain/**/*.test.ts',
      'src/main/**/*.test.ts',
      'src/persistence/**/*.test.ts',
      'src/renderer/**/*.test.tsx',
      'plugins/**/*.test.ts'
    ]
  }
})
