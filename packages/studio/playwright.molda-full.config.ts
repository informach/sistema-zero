import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e-runtime',
  testMatch: 'molda-full-scene.spec.ts',
  workers: 1,
  retries: 0,
  timeout: 240_000,
  forbidOnly: !!process.env.CI,
  outputDir: '.cache/lg06/full-scene-test',
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5418',
    ...devices['Desktop Chrome'],
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'bun scripts/serve-molda-full-proof.ts',
    url: 'http://127.0.0.1:5418',
    timeout: 120_000,
  },
})
