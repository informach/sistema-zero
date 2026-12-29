import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.E2E_PORT ?? 5201)
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('E2E_PORT inválida')

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e',
  testIgnore: 'native.spec.ts',
  outputDir: './.cache/playwright-results',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `bun run dev --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
