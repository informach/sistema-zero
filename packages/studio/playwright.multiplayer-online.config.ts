import { defineConfig, devices } from '@playwright/test'
import { WEBKIT_WINDOW_TRACE } from './playwright.webkit-window'

/**
 * A sala online dos motores JavaScript no editor de verdade, no Chromium, no Firefox e no WebKit
 * (job `multiplayer-online-browser` do CI, no runner Linux: a sala precisa do Docker, que o runner
 * macOS não tem): duas janelas do editor, cada uma como uma pessoa da equipe, abrem e jogam a mesma
 * sala pela borda e pelo serviço de salas de verdade. Dois servidores: o editor (build de produção,
 * como a suíte do Estúdio) e a sala online do ensaio (`multiplayer/tests/e2e/online-stack.ts`, com
 * Postgres e Redis descartáveis em Docker e o kernel certificado em `.cache/multiplayer-sim`).
 */
const editorPort = Number(process.env.E2E_PORT ?? 5196)
const stackPort = Number(process.env.MP_ONLINE_STACK_PORT ?? 5410)
const baseURL = `http://127.0.0.1:${editorPort}`
const outputDir = process.env.PLAYWRIGHT_OUTPUT_DIR ?? './.cache/multiplayer-online-results'

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e',
  // A ponte online (MP-21) usa a mesma pilha, com pessoas próprias.
  testMatch: ['multiplayer-editor-online.spec.ts', 'multiplayer-online-bridge.spec.ts'],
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
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1440, height: 1000 },
        // As mesmas preferências da suíte do Estúdio: isolar todo site, como o Firefox de mesa, e
        // o WebGL por software do runner sem placa de vídeo (`playwright.config.ts`). O WebGL do
        // Firefox sem janela não abre no CI: com `PLAYWRIGHT_WEBGL_WINDOW=1`, ele abre com janela
        // (xvfb), como no job `studio-e2e-firefox-webgl`.
        headless: process.env.PLAYWRIGHT_WEBGL_WINDOW !== '1',
        launchOptions: {
          firefoxUserPrefs: {
            'fission.webContentIsolationStrategy': 1,
            'webgl.force-enabled': true,
          },
        },
      },
    },
    {
      // O motor do iPad e do Safari. No runner Linux sem placa de vídeo, o WebKit sem janela desenha
      // o WebGL com pausas de até 4,8 s (p90 3,1 s) e a ponte com a tela do jogo passava do prazo de
      // 10 s; com janela, no xvfb com o GL do Mesa (como o Firefox do laboratório 3D), as pausas
      // ficam abaixo de 1,7 s (docs/qa/multiplayer/WEBKIT-ONLINE-20261223.md). O CI liga a janela
      // com `PLAYWRIGHT_WEBGL_WINDOW=1` sob o `xvfb-run`.
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1440, height: 1000 },
        headless: process.env.PLAYWRIGHT_WEBGL_WINDOW !== '1',
        // Sem as imagens da tela no trace (o teclado do Playwright passa pela interface do WebKit).
        trace: WEBKIT_WINDOW_TRACE,
      },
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
