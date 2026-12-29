import { defineConfig, devices } from '@playwright/test'

/**
 * A sala ONLINE do Raylib 2D e do Raylib 3D (MP-42/MP-43, a execução protegida do struct) com o
 * Python REAL, no job `multiplayer-online-browser`: duas janelas da bancada do laboratório (o painel
 * de verdade, como no editor clássico), cada uma como uma pessoa da equipe, jogam a mesma sala pela
 * borda e pelo serviço de salas reais. O servidor compila as regras com o analisador Python
 * confiável (`STUDIO_MULTIPLAYER_PYTHON`, CPython 3.14.2). Os mesmos servidores do pygame-ce
 * (`playwright.python-pygame-online.config.ts`); a release de QA precisa trazer as marcas da
 * execução protegida do Raylib, senão a tela recusa com `python-runtime`, como o produto.
 */
const probePort = process.env.PYTHON_PROBE_PORT ?? '5298'
const benchPort = process.env.MULTIPLAYER_PYTHON_ONLINE_PORT ?? '5308'
const stackPort = process.env.MP_ONLINE_STACK_PORT ?? '5411'
const bench = `http://127.0.0.1:${benchPort}`

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-runtime',
  testMatch: 'python-raylib-online.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 600_000,
  expect: { timeout: 60_000 },
  outputDir: './.cache/python-raylib-online-results',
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
