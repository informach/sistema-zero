import { defineConfig, devices } from '@playwright/test'

/**
 * MP-48 (28/12/2026): o Axe no Admin › Conteúdo › Multiplayer, nos três navegadores (job
 * `multiplayer-online-browser` do CI). O mesmo ensaio da supervisão
 * (`multiplayer/tests/e2e/supervision-stack.ts`), numa porta própria; o teste só lê, então os três
 * navegadores rodam com um ensaio só.
 */
const port = Number(process.env.MP_SUPERVISION_AXE_PORT ?? 5421)
const baseURL = `http://127.0.0.1:${port}`
const viewport = { width: 1440, height: 1000 }

export default defineConfig({
  testDir: './e2e-multiplayer',
  testMatch: 'acessibilidade-admin.spec.ts',
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR ?? './.cache/multiplayer-admin-axe-results',
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport } },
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
