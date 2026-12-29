import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-runtime',
  testMatch: 'python-turtle-native-adoption.spec.ts',
  workers: 1,
  retries: 0,
  outputDir: '../../.cache/multiplayer-native-turtle-host-browser',
  reporter: 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        launchOptions: { firefoxUserPrefs: { 'fission.webContentIsolationStrategy': 1 } },
      },
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
})
