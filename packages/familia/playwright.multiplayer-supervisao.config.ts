import { defineConfig, devices } from '@playwright/test'

/**
 * MP-47 e MP-48 no navegador (job `multiplayer-online-browser` do CI, no Chromium e no WebKit): as telas do responsável
 * ("Salas de jogo de Ana") e do Admin (Conteúdo › Multiplayer) com o BFF, a borda e o serviço de
 * salas de verdade. O servidor é o ensaio `multiplayer/tests/e2e/supervision-stack.ts` (Postgres e
 * Redis descartáveis em Docker e o kernel certificado em `.cache/multiplayer-sim`).
 */
const port = Number(process.env.MP_SUPERVISION_STACK_PORT ?? 5420)
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-multiplayer',
  testMatch: 'supervisao.spec.ts',
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR ?? './.cache/multiplayer-supervisao-results',
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } },
    },
    {
      // O motor do iPad e do Safari. As salas do ensaio mudam a cada caso (`test.describe.serial`):
      // cada navegador roda com o seu ensaio (`--project`), que nasce com as salas de novo.
      name: 'webkit',
      use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 1000 } },
    },
  ],
  webServer: {
    command: 'bun --no-env-file ../multiplayer/tests/e2e/supervision-stack.ts',
    env: { MP_SUPERVISION_STACK_PORT: String(port) },
    url: `${baseURL}/healthz`,
    reuseExistingServer: false,
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 240_000,
  },
})
