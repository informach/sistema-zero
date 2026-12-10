import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: '.',
  testMatch: 'multiplayer-editor-four.spec.ts',
  workers: 1,
  retries: 0,
  outputDir: '../.cache/multiplayer-editor-four-browser',
  reporter: 'list',
  use: { trace: 'retain-on-failure', viewport: { width: 1280, height: 1120 } },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
})
