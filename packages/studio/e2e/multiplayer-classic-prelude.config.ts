import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.MULTIPLAYER_PRELUDE_PORT ?? 5238)
export default defineConfig({
  testDir: '.',
  testMatch: 'multiplayer-classic-prelude.spec.ts',
  workers: 1,
  retries: 0,
  outputDir: '../.cache/multiplayer-classic-prelude-browser',
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${port}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
  webServer: {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    command: 'bun --no-env-file e2e/fixtures/multiplayer-classic-prelude/serve.ts',
    url: `http://127.0.0.1:${port}`,
    timeout: 120_000,
  },
})
