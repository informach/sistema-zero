import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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

/**
 * O certificado do app Kids do ensaio (HTTPS na porta única, só 127.0.0.1, um dia), gerado uma vez
 * por execução no processo principal: o ensaio serve o app com ele e o BFF do app e o serviço de
 * salas confiam nele (`NODE_EXTRA_CA_CERTS`) para ler o armazenamento S3 atrás da porta.
 */
function kidsCertificate(): { cert: string; key: string } {
  const cert = process.env.MP_ONLINE_STACK_KIDS_TLS_CERT
  const key = process.env.MP_ONLINE_STACK_KIDS_TLS_KEY
  if (cert && key) return { cert, key }
  const dir = mkdtempSync(join(tmpdir(), 'sz-ensaio-escola-tls-'))
  const made = { cert: join(dir, 'cert.pem'), key: join(dir, 'key.pem') }
  execFileSync('openssl', [
    'req',
    '-x509',
    '-newkey',
    'ec',
    '-pkeyopt',
    'ec_paramgen_curve:prime256v1',
    '-nodes',
    '-days',
    '1',
    '-subj',
    '/CN=127.0.0.1',
    '-addext',
    'subjectAltName=IP:127.0.0.1',
    '-keyout',
    made.key,
    '-out',
    made.cert,
  ])
  // Os processos de teste herdam: o certificado é o mesmo em toda a execução.
  process.env.MP_ONLINE_STACK_KIDS_TLS_CERT = made.cert
  process.env.MP_ONLINE_STACK_KIDS_TLS_KEY = made.key
  return made
}
const tls = kidsCertificate()

export default defineConfig({
  captureGitInfo: { diff: false },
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
        MP_ONLINE_STACK_KIDS_TLS_CERT: tls.cert,
        MP_ONLINE_STACK_KIDS_TLS_KEY: tls.key,
        NODE_EXTRA_CA_CERTS: tls.cert,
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
