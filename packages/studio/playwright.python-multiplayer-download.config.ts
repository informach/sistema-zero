import { defineConfig, devices } from '@playwright/test'

/**
 * MP-49 (simulado): o botão "Baixar o código" do editor de verdade com um projeto Python e o
 * Multiplayer de cada motor, no Chromium, no Firefox e no WebKit. A bancada Vite monta o
 * `StudioEditor` com o ambiente do laboratório (quadro de análise da distribuição de QA, kernel do
 * app); o servidor de provas serve a distribuição. Os zips vão para `MP49_BAIXADOS`.
 *
 *   MP49_FONTES=<fontes.json> MP49_BAIXADOS=<pasta> bunx playwright test \
 *     --config playwright.python-multiplayer-download.config.ts --project=chromium
 */
const port = process.env.PYTHON_PROBE_PORT ?? '5297'
const bench = process.env.MULTIPLAYER_PYTHON_DOWNLOAD_PORT ?? '5311'

export default defineConfig({
  testDir: './e2e-runtime',
  testMatch: 'python-multiplayer-download.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 300_000,
  expect: { timeout: 60_000 },
  outputDir: '../../.cache/python-multiplayer-download-browser',
  reporter: 'list',
  use: {
    headless: true,
    trace: 'retain-on-failure',
    acceptDownloads: true,
    viewport: { width: 1440, height: 1000 },
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chromium',
        viewport: { width: 1440, height: 1000 },
      },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1440, height: 1000 },
        // O isolamento de site do Firefox de mesa (`playwright.config.ts`).
        launchOptions: { firefoxUserPrefs: { 'fission.webContentIsolationStrategy': 1 } },
      },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 1000 } },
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
