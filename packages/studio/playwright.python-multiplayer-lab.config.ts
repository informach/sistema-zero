import { defineConfig, devices } from '@playwright/test'

/**
 * O laboratório do Multiplayer com o Turtle e o Python REAL (Etapa 4.1): o painel de verdade numa
 * bancada Vite, quatro quadros protegidos do servidor de provas (Pyodide) e o quadro de análise da
 * mesma distribuição. A bancada é outra origem, liberada por PYTHON_PROBE_PARENT_ORIGINS_JSON.
 *
 *   bunx playwright test --config playwright.python-multiplayer-lab.config.ts --project=chromium
 */
const port = process.env.PYTHON_PROBE_PORT ?? '5297'
const bench = process.env.MULTIPLAYER_PYTHON_LAB_PORT ?? '5307'

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-runtime',
  testMatch: 'python-multiplayer-lab.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 300_000,
  expect: { timeout: 60_000 },
  outputDir: '../../.cache/python-multiplayer-lab-browser',
  reporter: 'list',
  use: {
    headless: true,
    trace: 'retain-on-failure',
    // As quatro telas visíveis: um quadro isolado fora da tela não recebe quadros de animação.
    viewport: { width: 1280, height: 1800 },
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chromium',
        viewport: { width: 1280, height: 1800 },
      },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1280, height: 1800 },
        // O isolamento de site do Firefox de mesa (`playwright.config.ts`).
        launchOptions: { firefoxUserPrefs: { 'fission.webContentIsolationStrategy': 1 } },
      },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 1800 } },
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
