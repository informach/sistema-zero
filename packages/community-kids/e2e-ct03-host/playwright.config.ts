import { fileURLToPath } from 'node:url'
import { defineConfig } from '@playwright/test'

const port = Number(process.env.CT03_HOST_PORT ?? 5213)
const output = new URL('../../../.cache/ct03-host/', import.meta.url)
export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: '.',
  testMatch: 'host.spec.ts',
  workers: 1,
  retries: 0,
  timeout: 60_000,
  globalTimeout: 240_000,
  outputDir: fileURLToPath(new URL('results', output)),
  reporter: [['list'], ['json', { outputFile: fileURLToPath(new URL('report.json', output)) }]],
  use: { baseURL: 'http://127.0.0.1:' + port, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    command: 'bun serve.ts',
    cwd: fileURLToPath(new URL('.', import.meta.url)),
    env: { CT03_HOST_PORT: String(port) },
    url: 'http://127.0.0.1:' + port,
    timeout: 120_000,
    reuseExistingServer: false,
  },
})
