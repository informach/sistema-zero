import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bindPostgresServiceEnvironment } from './postgres-service-environment.mjs'

test('porta alocada conserva bancos, protocolo, credenciais e opt-ins sem alterar o contrato original', () => {
  const input = {
    DATABASE_URL: 'postgres://postgres:synthetic@127.0.0.1:55432/fiscal_invoice_ci',
    ACCESS_RIGHTS_TEST_DATABASE_URL:
      'postgresql://postgres:synthetic@localhost:55432/sistemazero?application_name=fixture',
    FISCAL_TEST_REQUIRED: '1',
  }
  const result = bindPostgresServiceEnvironment(input, '32791', '55432')
  expect(result).toEqual({
    DATABASE_URL: 'postgres://postgres:synthetic@127.0.0.1:32791/fiscal_invoice_ci',
    ACCESS_RIGHTS_TEST_DATABASE_URL:
      'postgresql://postgres:synthetic@localhost:32791/sistemazero?application_name=fixture',
    FISCAL_TEST_REQUIRED: '1',
  })
  expect(input.DATABASE_URL).toContain(':55432/')
})

test('não aponta a suíte para banco remoto nem aceita porta, flags ou arquivo de ambiente injetados', () => {
  const input = { TEST_DATABASE_URL: 'postgres://postgres:synthetic@127.0.0.1:55432/test' }
  for (const port of ['', '0', '65536', '32791\nEXTRA=1'])
    expect(() => bindPostgresServiceEnvironment(input, port, '55432')).toThrow()
  expect(() =>
    bindPostgresServiceEnvironment(
      {
        TEST_DATABASE_URL: input.TEST_DATABASE_URL.replace('127.0.0.1', 'database.example.invalid'),
      },
      '32791',
      '55432',
    ),
  ).toThrow()
  expect(() => bindPostgresServiceEnvironment(input, '32791', '15439')).toThrow()
  expect(() =>
    bindPostgresServiceEnvironment(
      { ...input, FISCAL_TEST_REQUIRED: '1\nEXTRA=1' },
      '32791',
      '55432',
    ),
  ).toThrow()
  expect(() =>
    bindPostgresServiceEnvironment({ ...input, PATH: '/temporary' }, '32791', '55432'),
  ).toThrow()
})

test('AI recebe a porta explícita para o bootstrap que só cria seu banco GUID', () => {
  const bound = bindPostgresServiceEnvironment(
    { AI_TEST_DATABASE_URL: 'postgres://qa:qa@127.0.0.1:55432/sistemazero' },
    '32791',
    '55432',
  )
  expect(bound.AI_TEST_BOOTSTRAP_PORT).toBe('32791')
})

test('CLI real grava as variáveis do passo seguinte sem imprimir endereços ou credenciais', () => {
  const folder = mkdtempSync(join(tmpdir(), 'sz-postgres-env-'))
  const envFile = join(folder, 'github-env')
  writeFileSync(envFile, 'EXISTING=kept\n')
  try {
    const result = spawnSync('node', [join(import.meta.dir, 'postgres-service-environment.mjs')], {
      encoding: 'utf-8',
      env: {
        ...process.env,
        GITHUB_ENV: envFile,
        SQL_PORT: '32791',
        SQL_DECLARED_PORT: '15439',
        SQL_DATABASE_ENV: JSON.stringify({
          DATABASE_URL: 'postgres://postgres:synthetic@127.0.0.1:15439/marketing_review_tests',
          FAMILY_IDENTITY_TEST_REQUIRED: '1',
        }),
      },
    })
    expect(result.status).toBe(0)
    expect(result.stdout).toBe('')
    expect(result.stderr).toBe('')
    expect(readFileSync(envFile, 'utf-8')).toBe(
      'EXISTING=kept\nDATABASE_URL=postgres://postgres:synthetic@127.0.0.1:32791/marketing_review_tests\nFAMILY_IDENTITY_TEST_REQUIRED=1\n',
    )
  } finally {
    unlinkSync(envFile)
    rmdirSync(folder)
  }
})

test('todos os contratos do workflow passam a usar o serviço alocado sem perder bancos ou flags', () => {
  const workflow = Bun.YAML.parse(
    readFileSync('.github/workflows/familias-escolas-sql.yml', 'utf-8'),
  ) as {
    jobs: {
      sql: {
        strategy: { matrix: { include: { port: string; database_env: Record<string, string> }[] } }
      }
    }
  }
  const entries = workflow.jobs.sql.strategy.matrix.include
  expect(entries.length).toBeGreaterThan(0)
  for (const entry of entries) {
    const bound = bindPostgresServiceEnvironment(entry.database_env, '32791', entry.port)
    expect(Object.keys(bound)).toEqual([
      ...Object.keys(entry.database_env),
      ...(entry.database_env.AI_TEST_DATABASE_URL ? ['AI_TEST_BOOTSTRAP_PORT'] : []),
    ])
    for (const [name, value] of Object.entries(entry.database_env)) {
      if (!name.endsWith('DATABASE_URL')) expect(bound[name]).toBe(value)
      else {
        const expected = new URL(value)
        expected.port = '32791'
        expect(bound[name]).toBe(expected.toString())
      }
    }
  }
})
