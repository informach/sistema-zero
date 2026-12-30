import { defineConfig, devices } from '@playwright/test'

/**
 * MP-45 no navegador (job `multiplayer-mural-familia` do CI): a sala do jogo de outro autor a partir
 * da publicação no Mural e a sala do adulto pelo convite do Família
 * (`e2e/multiplayer-online-mural-familia.spec.ts`). Atrás, o ensaio das telas da criança com o
 * Estúdio dela, o Mural e o Família (`multiplayer/tests/e2e/online-stack.ts` com
 * `MP_ONLINE_STACK_KIDS=1`, `MP_ONLINE_STACK_KIDS_STUDIO=1`, `MP_ONLINE_STACK_MURAL=1` e
 * `MP_ONLINE_STACK_FAMILIA=1`): Auth, borda, serviço de salas com o kernel certificado, o build de
 * produção do Kids e o do Família (o CI compila os dois antes). O editor da equipe não entra nestes
 * casos. As contas do ensaio são fixas e os casos mudam as salas delas: cada navegador roda com o
 * seu ensaio (`--project`).
 */
const stackPort = Number(process.env.MP_ONLINE_STACK_PORT ?? 5414)
const kidsPort = Number(process.env.MP_ONLINE_STACK_KIDS_PORT ?? 5420)
const familiaPort = Number(process.env.MP_ONLINE_STACK_FAMILIA_PORT ?? 5430)
const outputDir =
  process.env.PLAYWRIGHT_OUTPUT_DIR ?? './.cache/multiplayer-online-mural-familia-results'

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e',
  testMatch: 'multiplayer-online-mural-familia.spec.ts',
  outputDir,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: [
    {
      command: 'bun --no-env-file ../multiplayer/tests/e2e/online-stack.ts',
      env: {
        MP_ONLINE_STACK_PORT: String(stackPort),
        MP_ONLINE_STACK_KIDS: '1',
        MP_ONLINE_STACK_KIDS_STUDIO: '1',
        MP_ONLINE_STACK_KIDS_PORT: String(kidsPort),
        MP_ONLINE_STACK_MURAL: '1',
        MP_ONLINE_STACK_FAMILIA: '1',
        MP_ONLINE_STACK_FAMILIA_PORT: String(familiaPort),
        MULTIPLAYER_REQUIRE_QUALIFIED_KERNEL: '1',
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
