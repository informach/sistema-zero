import { defineConfig, devices } from '@playwright/test'

/**
 * Aceite da release Python Multiplayer na STAGING (MP-22, passo 7): o app Kids e a borda reais da
 * staging, com as contas de teste do segredo `SZ_STAGE_TEST_ACCOUNTS` (arquivo em `ACEITE_CONTAS`).
 * Roda só no GitHub (`.github/workflows/aceite-staging-multiplayer.yml`); sem servidor local.
 *
 * Sem trace, vídeo nem foto automática: o trace guarda cookies e o que se digita (o código de
 * acesso). As fotos que o aceite tira são as dele, com a tela já sem segredo.
 */
export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-staging',
  testMatch: process.env.ACEITE_SPEC ?? 'aceite-mp22.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 3_600_000,
  expect: { timeout: 30_000 },
  outputDir: './.cache/aceite-staging/saida',
  reporter: 'list',
  use: {
    headless: true,
    trace: 'off',
    video: 'off',
    screenshot: 'off',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
})
