import { defineConfig, devices } from '@playwright/test'

/**
 * Pygame Zero no Multiplayer (MP-40) com o Python REAL no navegador: o servidor de provas do runtime
 * Python (quadro isolado, Pyodide) e a bancada da partida (Vite, montada pelo spec) em outra
 * origem, liberada por PYTHON_PROBE_PARENT_ORIGINS_JSON. Só Chromium aqui; Firefox e WebKit ficam
 * com a frente principal.
 *
 * No Windows o servidor de provas exige Bun 1.4 ou mais novo (README do servidor): aponte
 * STUDIO_PYTHON_PROBE_BUN para esse binário; o resto (compilação, kernel) usa o Bun do repositório.
 *
 *   node node_modules/@playwright/test/cli.js test --config=playwright.python-pgzero-multiplayer.config.ts
 */
const port = process.env.PYTHON_PROBE_PORT ?? '5297'
const bench = process.env.MP40_BENCH_PORT ?? '5300'
const probeBun = process.env.STUDIO_PYTHON_PROBE_BUN ?? 'bun'

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-runtime',
  testMatch: 'python-pgzero-multiplayer.spec.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 600_000,
  expect: { timeout: 30_000 },
  outputDir: '../../.cache/multiplayer-pgzero-browser',
  reporter: 'list',
  use: {
    headless: true,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chromium',
        // As quatro telas visíveis: o Chrome não entrega quadros de animação a um iframe
        // isolado fora da tela, e o Pygame Zero só pinta com quadros de animação.
        viewport: { width: 1280, height: 1500 },
      },
    },
  ],
  webServer: {
    command: `"${probeBun}" ../../experiments/studio-python-runtime/server.ts`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 600_000,
    env: {
      PYTHON_PROBE_PORT: port,
      PYTHON_PROBE_PARENT_ORIGINS_JSON: JSON.stringify([`http://127.0.0.1:${bench}`]),
    },
  },
})
