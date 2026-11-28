import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e-runtime',
  testMatch: 'molda-full-python.spec.ts',
  workers: 1,
  retries: 0,
  timeout: 180_000,
  forbidOnly: !!process.env.CI,
  outputDir: '.cache/lg06/full-scene-python-test',
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5297',
    ...devices['Desktop Chrome'],
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    channel: 'chrome',
  },
})
