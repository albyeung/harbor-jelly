import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  // Today's game and the new one (`planner.html`). `npm run portraits` builds only the two pages that take the pictures on the cards: the town's and the planner's.
  build: process.env.HARBOR_PORTRAITS
    ? { target: 'esnext', outDir: 'dist-portraits', rollupOptions: { input: ['portraits.html', 'pictures.html'] } }
    : { target: 'esnext', rollupOptions: { input: ['index.html', 'planner.html'] } },
  // The tests leave some of the computer to whatever else is going on.
  // What `bench/` measures is no part of the tests. HARBOR_BENCH names it: accuracy, memory or planner. Speed is not for vitest (`bench/sim.mjs`).
  test: { include: process.env.HARBOR_BENCH ? [`bench/${process.env.HARBOR_BENCH}.bench.ts`] : ['test/**/*.test.ts'], setupFiles: ['test/setup.ts'], testTimeout: 120000, maxWorkers: 4 },
})
