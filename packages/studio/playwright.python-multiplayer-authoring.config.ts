import { defineConfig, devices } from '@playwright/test'

const port = process.env.PYTHON_PROBE_PORT ?? '5297'
const bench = process.env.PYTHON_AUTHORING_BENCH_PORT ?? '5303'

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-runtime',
  testMatch: 'python-multiplayer-authoring.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  outputDir: '../../.cache/python-multiplayer-authoring-browser',
  reporter: 'list',
  use: { headless: true, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chromium',
        viewport: { width: 1440, height: 1000 },
      },
    },
  ],
  webServer: {
    command: 'bun ../../experiments/studio-python-runtime/server.ts',
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 600_000,
    env: {
      PYTHON_PROBE_PORT: port,
      PYTHON_PROBE_PARENT_ORIGINS_JSON: JSON.stringify([`http://127.0.0.1:${bench}`]),
    },
  },
})
