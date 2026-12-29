import { defineConfig, devices } from '@playwright/test'

/**
 * O Python do Estúdio sob os cabeçalhos do /estudio (sem COEP) e do /estudio/pro e /arquipelago
 * (COEP credentialless), nos três navegadores, com a distribuição real servida pelo
 * studio-runtime no servidor de provas.
 *
 *   bunx playwright test --config playwright.python-pro-host-embedder.config.ts
 */
const port = process.env.PYTHON_PROBE_PORT ?? '5297'

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-runtime',
  testMatch: 'python-pro-host-embedder.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 60_000 },
  outputDir: '../../.cache/python-pro-host-embedder-browser',
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${port}`, headless: true, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        // O isolamento de site do Firefox de mesa (`playwright.config.ts`).
        launchOptions: { firefoxUserPrefs: { 'fission.webContentIsolationStrategy': 1 } },
      },
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: 'bun ../../experiments/studio-python-runtime/server.ts',
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 600_000,
  },
})
