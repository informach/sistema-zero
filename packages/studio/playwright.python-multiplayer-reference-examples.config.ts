import { defineConfig, devices } from '@playwright/test'
import { WEBKIT_WINDOW_TRACE } from './playwright.webkit-window'

/**
 * MP-51: a tela de cada exemplo de referência Python no editor de verdade (a bancada do "Baixar o
 * código" da MP-49, com o laboratório e a galeria da equipe ligados) e o zip de cada um, baixado
 * pelo mesmo editor, em `MP51_BAIXADOS/<navegador>/<exemplo>.zip`. O servidor de provas serve a
 * distribuição Python de QA; o job `multiplayer-exemplos` divide os casos com `--shard`.
 *
 * O Raylib desenha em WebGL2: sem placa de vídeo, o Firefox e o WebKit abrem o WebGL com janela,
 * sob o xvfb e o GL do Mesa (`PLAYWRIGHT_WEBGL_WINDOW=1`), como no `python-raylib-lab`.
 *
 *   MP51_BAIXADOS=<pasta> bunx playwright test \
 *     --config playwright.python-multiplayer-reference-examples.config.ts --project=chromium
 */
const port = process.env.PYTHON_PROBE_PORT ?? '5297'
const bench = process.env.MULTIPLAYER_PYTHON_EXAMPLES_PORT ?? '5313'
const janela = process.env.PLAYWRIGHT_WEBGL_WINDOW === '1'

export default defineConfig({
  testDir: './e2e-runtime',
  testMatch: 'python-multiplayer-reference-examples.spec.ts',
  // Partes por caso, não por arquivo: o job divide os exemplos com `--shard` (um worker só).
  fullyParallel: true,
  workers: 1,
  retries: 0,
  timeout: 900_000,
  expect: { timeout: 60_000 },
  outputDir: '../../.cache/python-multiplayer-reference-examples-browser',
  reporter: 'list',
  use: {
    headless: true,
    trace: 'retain-on-failure',
    acceptDownloads: true,
    viewport: { width: 1440, height: 1900 },
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chromium',
        viewport: { width: 1440, height: 1900 },
      },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1440, height: 1900 },
        headless: !janela,
        // O isolamento de site do Firefox de mesa (`playwright.config.ts`).
        launchOptions: { firefoxUserPrefs: { 'fission.webContentIsolationStrategy': 1 } },
      },
    },
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1440, height: 1900 },
        headless: !janela,
        // Sem as imagens da tela no trace (o teclado do Playwright passa pela interface do WebKit).
        trace: WEBKIT_WINDOW_TRACE,
      },
    },
  ],
  webServer: {
    command: 'bun ../../experiments/studio-python-runtime/server.ts',
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 600_000,
    env: {
      PYTHON_PROBE_PORT: port,
      PYTHON_PROBE_PARENT_ORIGINS_JSON: JSON.stringify([`http://127.0.0.1:${bench}`]),
    },
  },
})
