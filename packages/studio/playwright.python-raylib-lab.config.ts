import { defineConfig, devices } from '@playwright/test'

/**
 * O simulador de quatro telas do editor com o Raylib 2D e o 3D (MP-42/MP-43) e o Python REAL: o
 * painel de verdade numa bancada Vite, quatro quadros protegidos do servidor de provas (Pyodide e o
 * WebGL do Raylib) e o quadro de análise da mesma distribuição. A release de QA precisa trazer as
 * marcas do Raylib (jobs `multiplayer-online-browser` e `multiplayer-python-browser`). Chromium, Firefox e WebKit.
 *
 *   bunx playwright test --config playwright.python-raylib-lab.config.ts --project=chromium
 */
const port = process.env.PYTHON_PROBE_PORT ?? '5298'
const bench = process.env.MULTIPLAYER_PYTHON_LAB_PORT ?? '5309'

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-runtime',
  testMatch: 'python-raylib-lab.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 300_000,
  expect: { timeout: 60_000 },
  outputDir: './.cache/python-raylib-lab-results',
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
        // O isolamento de site do Firefox de mesa e o WebGL por software do runner sem placa de
        // vídeo (`playwright.config.ts`): sem `webgl.force-enabled` o Firefox recusa o WebGL2 que o
        // Raylib precisa ("AllowWebgl2:false"), e sem tela não acha driver ("Exhausted GL driver
        // options"); no CI o ensaio roda com janela, sob o xvfb e o Mesa (job
        // `multiplayer-online-browser`).
        launchOptions: {
          firefoxUserPrefs: {
            'fission.webContentIsolationStrategy': 1,
            'webgl.force-enabled': true,
          },
        },
      },
    },
    {
      // O motor do iPad e do Safari: o WebGL2 do Raylib no WebKit com janela, sob o xvfb e o Mesa,
      // como os motores 3D na sala online (WEBKIT-ONLINE-20261223). No CI roda no job
      // `multiplayer-python-browser` (`--project=webkit`); Chromium e Firefox continuam no
      // `multiplayer-online-browser`.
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
