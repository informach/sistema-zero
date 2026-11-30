import { defineConfig } from '@playwright/test'

const port = Number(process.env.CT03_HOST_PORT ?? 5213)
export default defineConfig({
  testDir: '.',
  testMatch: 'host.spec.ts',
  workers: 1,
  retries: 0,
  timeout: 60_000,
  globalTimeout: 240_000,
  outputDir: '../../../../.cache/ct03-host/results',
  reporter: [['list'], ['json', { outputFile: '../../../../.cache/ct03-host/report.json' }]],
  use: { baseURL: 'http://127.0.0.1:' + port, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    command: 'bun serve.ts',
    cwd: import.meta.dir,
    env: { CT03_HOST_PORT: String(port) },
    url: 'http://127.0.0.1:' + port,
    timeout: 120_000,
    reuseExistingServer: false,
  },
})
