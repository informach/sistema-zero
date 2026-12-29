import { defineConfig, devices } from '@playwright/test'

/**
 * O jogo Python da sala na página de quem entra (MP-45), no job `multiplayer-online-browser`: a
 * pessoa da equipe abre a sala na bancada do laboratório com o Turtle e com o Pygame Zero; a
 * criança e o convidado entram e jogam pela página real do app Kids (o build de produção, compilado
 * antes pelo CI com a origem do executor Python em `STUDIO_PYTHON_FRAME_ORIGINS`).
 *
 * Servidores: as provas Python da bancada (`experiments/studio-python-runtime/server.ts`, a release
 * de QA das variáveis `PYTHON_PROBE_*`) e a sala do ensaio no modo das telas da criança
 * (`multiplayer/tests/e2e/online-stack.ts` com `MP_ONLINE_STACK_KIDS=1`): Auth, borda, serviço de
 * salas, o Members com a política de execução da release de QA, o app Kids e o executor Python
 * HTTPS do app (`kids-python.ts`). O navegador confia só no certificado de teste desse executor
 * (`MP_ONLINE_STACK_PYTHON_TLS_SPKI`, a chave pública que o CI gera para este ensaio; o app Kids do
 * ensaio usa o mesmo certificado). No Chromium e no WebKit (o Safari do iPad, onde a criança mais
 * joga); a sala Python já roda no Firefox nos ensaios da bancada. O WebKit não tem confiança por
 * chave pública: as janelas do app Kids aceitam o certificado de teste com `ignoreHTTPSErrors`. As
 * contas do ensaio são fixas e os casos mudam as salas delas: cada navegador roda com o seu ensaio
 * (`--project`).
 */
const probePort = process.env.PYTHON_PROBE_PORT ?? '5298'
const benchPort = process.env.MULTIPLAYER_PYTHON_ONLINE_PORT ?? '5308'
const stackPort = process.env.MP_ONLINE_STACK_PORT ?? '5413'
const kidsPort = process.env.MP_ONLINE_STACK_KIDS_PORT ?? '5420'
const pythonPort = process.env.MP_ONLINE_STACK_PYTHON_PORT ?? '5299'
const bench = `http://127.0.0.1:${benchPort}`
const spki = process.env.MP_ONLINE_STACK_PYTHON_TLS_SPKI ?? ''
if (!/^[A-Za-z0-9+/]{43}=$/.test(spki))
  throw new Error('Gere o certificado de teste do executor Python (MP_ONLINE_STACK_PYTHON_TLS_*).')

export default defineConfig({
  captureGitInfo: { diff: false },
  testDir: './e2e-runtime',
  testMatch: 'python-online-kids.spec.ts',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  workers: 1,
  retries: 0,
  timeout: 600_000,
  expect: { timeout: 60_000 },
  outputDir: './.cache/python-online-kids-results',
  reporter: 'list',
  use: {
    headless: true,
    trace: 'retain-on-failure',
    viewport: { width: 1280, height: 1400 },
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 1400 },
        launchOptions: { args: [`--ignore-certificate-errors-spki-list=${spki}`] },
      },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 1400 } },
    },
  ],
  webServer: [
    {
      command: 'bun ../../experiments/studio-python-runtime/server.ts',
      url: `http://127.0.0.1:${probePort}`,
      reuseExistingServer: false,
      timeout: 600_000,
      env: {
        PYTHON_PROBE_PORT: probePort,
        PYTHON_PROBE_PARENT_ORIGINS_JSON: JSON.stringify([bench]),
      },
    },
    {
      command: 'bun --no-env-file ../multiplayer/tests/e2e/online-stack.ts',
      env: {
        MP_ONLINE_STACK_PORT: stackPort,
        MP_ONLINE_STACK_ORIGIN: bench,
        MP_ONLINE_STACK_KIDS: '1',
        MP_ONLINE_STACK_KIDS_PYTHON: '1',
        // Multiplayer na escola: os alunos do crachá e a sala da turma do Turtle.
        MP_ONLINE_STACK_SCHOOL: '1',
        MP_ONLINE_STACK_KIDS_PORT: kidsPort,
        MP_ONLINE_STACK_PYTHON_PORT: pythonPort,
        MULTIPLAYER_REQUIRE_QUALIFIED_KERNEL: '1',
        STUDIO_MULTIPLAYER_PYTHON: process.env.STUDIO_MULTIPLAYER_PYTHON ?? '',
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
