import { defineConfig, devices } from '@playwright/test'
import { WEBKIT_WINDOW_TRACE } from './playwright.webkit-window'

/**
 * MP-51: a tela de cada exemplo de referência JavaScript no editor de verdade, pela galeria da
 * equipe (job `multiplayer-exemplos` do CI, dividido em partes com `--shard`). O mesmo playground
 * de produção da suíte do Estúdio, numa porta própria, com o laboratório ligado pela página
 * (`?multiplayer-lab=1`).
 *
 * Firefox e WebKit sem placa de vídeo desenham o WebGL dos motores 3D com janela, sob o xvfb e o
 * GL do Mesa (`PLAYWRIGHT_WEBGL_WINDOW=1`), como nos jobs `multiplayer-online-modos` e
 * `studio-e2e-firefox-webgl` (docs/qa/multiplayer/WEBKIT-ONLINE-20261223.md).
 */
const editorPort = Number(process.env.E2E_PORT ?? 5197)
const baseURL = `http://127.0.0.1:${editorPort}`
const outputDir =
  process.env.PLAYWRIGHT_OUTPUT_DIR ?? './.cache/multiplayer-reference-examples-results'
const janela = process.env.PLAYWRIGHT_WEBGL_WINDOW === '1'

export default defineConfig({
  testDir: './e2e-runtime',
  testMatch: ['multiplayer-reference-examples.spec.ts'],
  outputDir,
  // Partes por caso, não por arquivo: o job divide os exemplos com `--shard` (um worker só).
  fullyParallel: true,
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
        headless: !janela,
        launchOptions: {
          firefoxUserPrefs: {
            'fission.webContentIsolationStrategy': 1,
            'webgl.force-enabled': true,
          },
        },
      },
    },
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1440, height: 1000 },
        headless: !janela,
        // Sem as imagens da tela no trace (o teclado do Playwright passa pela interface do WebKit).
        trace: WEBKIT_WINDOW_TRACE,
      },
    },
  ],
  webServer: {
    command:
      process.env.E2E_PREBUILT === '1' ? 'bun run serve:e2e --preview-only' : 'bun run serve:e2e',
    env: { E2E_PORT: String(editorPort) },
    url: baseURL,
    reuseExistingServer: false,
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 180_000,
  },
})
