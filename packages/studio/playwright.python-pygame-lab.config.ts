import { defineConfig, devices } from '@playwright/test'

/**
 * O simulador de quatro telas do editor com o pygame-ce (MP-32/MP-41) e o Python REAL: o painel de
 * verdade numa bancada Vite, quatro quadros protegidos do servidor de provas (Pyodide) e o quadro de
 * análise da mesma distribuição. A release de QA precisa trazer a marca do pygame-ce (job
 * `multiplayer-python-browser`). Chromium, Firefox e WebKit.
 *
 *   bunx playwright test --config playwright.python-pygame-lab.config.ts --project=chromium
 */
const port = process.env.PYTHON_PROBE_PORT ?? '5297'
const bench = process.env.MULTIPLAYER_PYTHON_LAB_PORT ?? '5310'

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-runtime',
  testMatch: 'python-pygame-lab.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 300_000,
  expect: { timeout: 60_000 },
  outputDir: './.cache/python-pygame-lab-results',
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
        // O isolamento de site do Firefox de mesa e o WebGL por software do runner (a troca de motor
        // passa pelo Raylib 2D, que desenha em WebGL2); no CI o ensaio roda com janela, sob o xvfb.
        launchOptions: {
          firefoxUserPrefs: {
            'fission.webContentIsolationStrategy': 1,
            'webgl.force-enabled': true,
          },
        },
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
