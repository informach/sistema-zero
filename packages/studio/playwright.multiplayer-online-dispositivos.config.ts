import { defineConfig, devices } from '@playwright/test'

/**
 * MP-57 por emulação (job `multiplayer-dispositivos` do CI): a sala online de verdade com a criança
 * num tablet e o convidado num celular, com toque, cada um numa rede emulada (Wi-Fi boa e móvel
 * fraca), queda e volta da rede da criança, tempos e o Axe (`e2e/multiplayer-online-dispositivos.spec.ts`).
 * Atrás, o mesmo ensaio das telas da criança (`multiplayer/tests/e2e/online-stack.ts` com
 * `MP_ONLINE_STACK_KIDS=1`): Auth, borda, serviço de salas com o kernel certificado e o build de
 * produção do app Kids. A pessoa da equipe abre a sala no editor, no computador do projeto; os
 * aparelhos de cada navegador ficam no teste. As contas do ensaio são fixas e o caso muda a sala
 * delas: cada navegador roda com o seu ensaio (`--project`). O segundo caso (MP-57, parte 2) tem a
 * criança abrindo a sala pelo app Kids (`MP_ONLINE_STACK_KIDS_STUDIO=1`).
 */
const editorPort = Number(process.env.E2E_PORT ?? 5196)
const stackPort = Number(process.env.MP_ONLINE_STACK_PORT ?? 5412)
const kidsPort = Number(process.env.MP_ONLINE_STACK_KIDS_PORT ?? 5420)
const baseURL = `http://127.0.0.1:${editorPort}`
const outputDir =
  process.env.PLAYWRIGHT_OUTPUT_DIR ?? './.cache/multiplayer-online-dispositivos-results'
const computador = { width: 1440, height: 1000 }

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e',
  testMatch: 'multiplayer-online-dispositivos.spec.ts',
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
    { name: 'ios-webkit', use: { ...devices['Desktop Safari'], viewport: computador } },
    { name: 'android-chromium', use: { ...devices['Desktop Chrome'], viewport: computador } },
    { name: 'toque-firefox', use: { ...devices['Desktop Firefox'], viewport: computador } },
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
        // MP-57 (parte 2): a criança abre a sala pelo app Kids e a segunda família.
        MP_ONLINE_STACK_KIDS_STUDIO: '1',
        MP_ONLINE_STACK_KIDS_PORT: String(kidsPort),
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
