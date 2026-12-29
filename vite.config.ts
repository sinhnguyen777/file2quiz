import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

const empty = fileURLToPath(new URL('./src/lib/empty.ts', import.meta.url))

export default defineConfig({ resolve: { alias: { stream: 'readable-stream', path: 'path-browserify', yauzl: empty, fs: empty } }, envPrefix: ['VITE_', 'NEXT_PUBLIC_'], plugins: [react()], test: { include: ['src/**/*.test.ts'] } })
