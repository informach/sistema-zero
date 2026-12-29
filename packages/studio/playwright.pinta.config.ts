import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.PINTA_E2E_PORT ?? 5294)
const outputDirectory = process.env.PINTA_SCENES_OUTPUT_DIR ?? './.cache/pinta-scenes-results'
export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e',
  testMatch: '*-scenes.flow.ts',
  outputDir: outputDirectory,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list'], ['json', { outputFile: `${outputDirectory}/report.json` }]],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'touch', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'node scripts/serve-e2e.ts',
      cwd: '../pinta',
      env: { PINTA_E2E_PORT: String(port) },
      url: `http://127.0.0.1:${port}`,
      reuseExistingServer: process.env.PW_REUSE_SERVER === '1',
      timeout: 120_000,
    },
    {
      command: 'bun scripts/serve-pinta-scene-package.ts',
      url: 'http://127.0.0.1:5293',
      reuseExistingServer: process.env.PW_REUSE_SERVER === '1',
      timeout: 120_000,
    },
  ],
})
