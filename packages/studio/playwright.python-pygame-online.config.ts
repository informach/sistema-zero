import { defineConfig, devices } from '@playwright/test'

/**
 * A sala ONLINE do pygame-ce (MP-41, a execução protegida do Sprite) com o Python REAL, no job
 * `multiplayer-online-browser`: duas janelas da bancada do laboratório (o painel de verdade, como no
 * editor clássico), cada uma como uma pessoa da equipe, jogam a mesma sala pela borda e pelo serviço
 * de salas reais. O servidor compila as regras com o analisador Python confiável
 * (`STUDIO_MULTIPLAYER_PYTHON`, CPython 3.14.2). Os mesmos servidores do Pygame Zero
 * (`playwright.python-pgzero-online.config.ts`); a release de QA precisa trazer a marca da execução
 * protegida do pygame-ce, senão a tela recusa com `python-runtime`, como o produto.
 */
const probePort = process.env.PYTHON_PROBE_PORT ?? '5298'
const benchPort = process.env.MULTIPLAYER_PYTHON_ONLINE_PORT ?? '5308'
const stackPort = process.env.MP_ONLINE_STACK_PORT ?? '5411'
const bench = `http://127.0.0.1:${benchPort}`

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-runtime',
  testMatch: 'python-pygame-online.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 600_000,
  expect: { timeout: 60_000 },
  outputDir: './.cache/python-pygame-online-results',
  reporter: 'list',
  use: {
    headless: true,
    trace: 'retain-on-failure',
    viewport: { width: 1280, height: 1400 },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 1400 } },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1280, height: 1400 },
        // O isolamento de site do Firefox de mesa (`playwright.config.ts`).
        launchOptions: { firefoxUserPrefs: { 'fission.webContentIsolationStrategy': 1 } },
      },
    },
    {
      // O motor do iPad e do Safari, no runner Linux do mesmo job (a sala precisa do Docker, que o
      // runner macOS não tem).
      name: 'webkit',
      use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 1400 } },
    },
  ],
  webServer: [
    {
      command: 'bun ../../experiments/studio-python-runtime/server.ts',
      url: `http://127.0.0.1:${probePort}`,
      reuseExistingServer: false,
      timeout: 600_000,
      env: {
        PYTHON_PROBE_PORT: probePort,
        PYTHON_PROBE_PARENT_ORIGINS_JSON: JSON.stringify([bench]),
      },
    },
    {
      command: 'bun --no-env-file ../multiplayer/tests/e2e/online-stack.ts',
      env: {
        MP_ONLINE_STACK_PORT: stackPort,
        MP_ONLINE_STACK_ORIGIN: bench,
        STUDIO_MULTIPLAYER_PYTHON: process.env.STUDIO_MULTIPLAYER_PYTHON ?? '',
      },
      url: `http://127.0.0.1:${stackPort}/healthz`,
      reuseExistingServer: false,
      stdout: 'pipe',
      stderr: 'pipe',
      timeout: 300_000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 30_000 },
    },
  ],
})
