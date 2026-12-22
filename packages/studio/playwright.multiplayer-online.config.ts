import { defineConfig, devices } from '@playwright/test'

/**
 * A sala online do Jogo 2D no editor de verdade (job `multiplayer-online-browser` do CI): duas
 * janelas do editor, cada uma como uma pessoa da equipe, abrem e jogam a mesma sala pela borda e
 * pelo serviço de salas de verdade. Dois servidores: o editor (build de produção, como a suíte do
 * Estúdio) e a sala online do ensaio (`multiplayer/tests/e2e/online-stack.ts`, com Postgres e Redis
 * descartáveis em Docker e o kernel certificado em `.cache/multiplayer-sim`).
 */
const editorPort = Number(process.env.E2E_PORT ?? 5196)
const stackPort = Number(process.env.MP_ONLINE_STACK_PORT ?? 5410)
const baseURL = `http://127.0.0.1:${editorPort}`
const outputDir = process.env.PLAYWRIGHT_OUTPUT_DIR ?? './.cache/multiplayer-online-results'

export default defineConfig({
  testDir: './e2e',
  testMatch: 'multiplayer-editor-online.spec.ts',
  outputDir,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    trace: 'retain-on-failure',
    viewport: { width: 1440, height: 1000 },
  },
  webServer: [
    {
      command:
        process.env.E2E_PREBUILT === '1' ? 'bun run serve:e2e --preview-only' : 'bun run serve:e2e',
      env: { E2E_PORT: String(editorPort) },
      url: baseURL,
      reuseExistingServer: false,
      stdout: 'pipe',
      stderr: 'pipe',
      timeout: 180_000,
    },
    {
      command: 'bun --no-env-file ../multiplayer/tests/e2e/online-stack.ts',
      env: {
        MP_ONLINE_STACK_PORT: String(stackPort),
        MP_ONLINE_STACK_ORIGIN: baseURL,
        MULTIPLAYER_REQUIRE_QUALIFIED_KERNEL: '1',
      },
      url: `http://127.0.0.1:${stackPort}/healthz`,
      reuseExistingServer: false,
      stdout: 'pipe',
      stderr: 'pipe',
      // Baixar as imagens do Postgres e do Redis e migrar o banco cabem aqui.
      timeout: 300_000,
      // A sala apaga os containers descartáveis ao receber o SIGTERM.
      gracefulShutdown: { signal: 'SIGTERM', timeout: 30_000 },
    },
  ],
})
