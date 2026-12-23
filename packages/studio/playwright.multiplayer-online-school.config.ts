import { defineConfig, devices } from '@playwright/test'

/**
 * Multiplayer na escola (job `multiplayer-online-browser` do CI): a autora (aluna do crachá) abre a
 * sala da turma no editor de verdade, na aba "Jogar com a turma", pelo BFF real do tablet; o colega
 * da turma e a aluna de outra turma usam as páginas REAIS do tablet no app Kids (o build de produção
 * do `community-kids`, o mesmo do ensaio da criança). Atrás: o Auth de verdade (as sessões do
 * crachá), a borda, o serviço de salas e o serviço das escolas de mentira (a turma de agora e as
 * ações da equipe pelo cliente real), em `multiplayer/tests/e2e/online-stack.ts` com
 * `MP_ONLINE_STACK_SCHOOL=1`. Só Chromium.
 */
const editorPort = Number(process.env.E2E_PORT ?? 5196)
const stackPort = Number(process.env.MP_ONLINE_STACK_PORT ?? 5412)
const kidsPort = Number(process.env.MP_ONLINE_STACK_KIDS_PORT ?? 5420)
const baseURL = `http://127.0.0.1:${editorPort}`
const outputDir = process.env.PLAYWRIGHT_OUTPUT_DIR ?? './.cache/multiplayer-online-school-results'

export default defineConfig({
  testDir: './e2e',
  testMatch: 'multiplayer-editor-online-school.spec.ts',
  outputDir,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } },
    },
  ],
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
        MP_ONLINE_STACK_KIDS: '1',
        MP_ONLINE_STACK_SCHOOL: '1',
        MP_ONLINE_STACK_KIDS_PORT: String(kidsPort),
        MULTIPLAYER_REQUIRE_QUALIFIED_KERNEL: '1',
      },
      url: `http://127.0.0.1:${stackPort}/healthz`,
      reuseExistingServer: false,
      stdout: 'pipe',
      stderr: 'pipe',
      // As imagens do Postgres e do Redis, as migrações do serviço de salas e do Auth e o app Kids.
      timeout: 300_000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 30_000 },
    },
  ],
})
