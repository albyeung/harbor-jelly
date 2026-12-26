import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  // `npm run portraits` builds only the page that draws the town's cards.
  build: process.env.HARBOR_PORTRAITS
    ? { target: 'esnext', outDir: 'dist-portraits', rollupOptions: { input: 'portraits.html' } }
    : { target: 'esnext' },
  // The tests leave some of the computer to whatever else is going on.
  // `npm run bench` measures (`bench/`), and is no part of the tests.
  test: { include: process.env.HARBOR_BENCH ? ['bench/**/*.bench.ts'] : ['test/**/*.test.ts'], setupFiles: ['test/setup.ts'], testTimeout: 120000, maxWorkers: 4 },
})
