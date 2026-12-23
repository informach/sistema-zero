import { defineConfig, devices } from '@playwright/test'

/**
 * Multiplayer na escola (job `multiplayer-online-browser` do CI): os três alunos entram pela entrada
 * real do tablet no app Kids (o build de produção do `community-kids`, o mesmo do ensaio da
 * criança); a autora abre a sala da turma pela PÁGINA REAL do Estúdio da aula, na aba "Jogar com a
 * turma"; o colega da turma e a aluna de outra turma usam as páginas reais do tablet. Atrás: o Auth
 * de verdade (as sessões do crachá), a borda, o serviço de salas, o Members real das aulas (o curso,
 * a aula, a vaga, a admissão e o rascunho do C1), o armazenamento S3 do ensaio no lugar do R2 e o
 * serviço das escolas de mentira (a turma de agora, a atividade, a liberação da aula e as ações da
 * equipe pelo cliente real), em `multiplayer/tests/e2e/online-stack.ts` com
 * `MP_ONLINE_STACK_SCHOOL_LESSON=1`. Só Chromium; o editor do playground não entra.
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
      command: 'bun --no-env-file ../multiplayer/tests/e2e/online-stack.ts',
      env: {
        MP_ONLINE_STACK_PORT: String(stackPort),
        MP_ONLINE_STACK_ORIGIN: baseURL,
        MP_ONLINE_STACK_KIDS: '1',
        MP_ONLINE_STACK_SCHOOL: '1',
        MP_ONLINE_STACK_SCHOOL_LESSON: '1',
        MP_ONLINE_STACK_KIDS_PORT: String(kidsPort),
        MULTIPLAYER_REQUIRE_QUALIFIED_KERNEL: '1',
      },
      url: `http://127.0.0.1:${stackPort}/healthz`,
      reuseExistingServer: false,
      stdout: 'pipe',
      stderr: 'pipe',
      // As imagens do Postgres, do Redis e do S3, as migrações do serviço de salas, do Auth e do
      // Members e o app Kids.
      timeout: 480_000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 30_000 },
    },
  ],
})
