/**
 * MP-56: roda, numa ordem só e com a mesma semente, as provas integradas de direitos, corridas e
 * contratos (modelos puros, contratos HTTP/HMAC e as provas no PostgreSQL descartável).
 *
 *   bun --no-env-file scripts/multiplayer/test-integration.ts            # tudo
 *   bun --no-env-file scripts/multiplayer/test-integration.ts --sem-banco # só o que não usa banco
 *   MP56_SEED=123 MP56_CASE=42 bun --no-env-file scripts/multiplayer/test-integration.ts
 *
 * O banco sobe em container próprio desta execução (`createDisposableServices`, o mesmo da
 * fundação do Multiplayer) e é removido no fim; nenhum banco real é tocado. No CI, os MESMOS
 * arquivos já rodam nos passos de sempre (`ci-pacotes`, `ci-banco` e `ci-multiplayer`): este
 * comando existe para repetir a MP-56 inteira com uma semente, em qualquer máquina com Docker.
 */
import { resolve } from 'node:path'
import postgres from 'postgres'
import { createDisposableServices } from './disposable-services'
import { buildVerifiedChildEnvironment } from './test-env'

const ROOT = resolve(import.meta.dir, '../..')

/** Pacote → arquivos (um processo por arquivo, como o pedido de memória baixa da máquina local). */
const WITHOUT_DATABASE: [string, string[]][] = [
  [
    'packages/multiplayer',
    [
      'tests/model/rights-intervals.test.ts',
      'tests/model/room-state.test.ts',
      'tests/integration/revocation-contract.test.ts',
    ],
  ],
  [
    'packages/members',
    [
      'tests/unit/purchase-delivery-stopped.test.ts',
      'tests/integration/hosted-play-gateway-contract.test.ts',
      'tests/integration/multiplayer-s2s-contract.test.ts',
      'tests/unit/studio-hosted-play.test.ts',
      'tests/unit/multiplayer-hosting.test.ts',
      'tests/unit/multiplayer-hosting-coverage.test.ts',
      'tests/unit/multiplayer-play-people.test.ts',
    ],
  ],
  ['packages/member-shell', ['tests/hosted-play-client-route.test.ts']],
  ['packages/funnel', ['tests/integration/payments-webhook-gateway-contract.test.ts']],
  ['packages/hub', ['tests/integration/showcase.test.ts']],
  ['packages/api-gateway', ['tests/unit/config.test.ts']],
  [
    'packages/core',
    [
      'src/multiplayer/hosting-policy.test.ts',
      'src/multiplayer/hosted-play.test.ts',
      'src/multiplayer/hosting-source-change.test.ts',
    ],
  ],
]
const WITH_DATABASE: [string, string[], 'multiplayer' | 'members'][] = [
  ['packages/multiplayer', ['tests/db/room-interleavings.test.ts'], 'multiplayer'],
  [
    'packages/members',
    ['tests/db/hosting-lifecycle-order.test.ts', 'tests/db/commerce-fulfillment.test.ts'],
    'members',
  ],
]

async function run(cwd: string, file: string, env: Record<string, string | undefined>) {
  const started = performance.now()
  const child = Bun.spawn([process.execPath, '--no-env-file', 'test', file], {
    cwd: resolve(ROOT, cwd),
    env,
    stdout: 'inherit',
    stderr: 'inherit',
  })
  const code = await child.exited
  const seconds = ((performance.now() - started) / 1000).toFixed(1)
  console.info(`[MP-56] ${code === 0 ? 'ok' : 'FALHOU'} ${cwd}/${file} (${seconds}s)`)
  return code === 0
}

const failures: string[] = []
const seed = process.env.MP56_SEED ?? '(padrão 1444947474)'
console.info(
  `[MP-56] semente base: ${seed}${process.env.MP56_CASE ? `, caso ${process.env.MP56_CASE}` : ''}`,
)
for (const [cwd, files] of WITHOUT_DATABASE)
  for (const file of files)
    if (!(await run(cwd, file, { ...process.env }))) failures.push(`${cwd}/${file}`)

if (!process.argv.includes('--sem-banco')) {
  const services = await createDisposableServices()
  try {
    // O Members só aceita um banco local identificado (`/sistemazero`) e cria os próprios bancos
    // descartáveis a partir dele.
    const admin = postgres(services.databaseUrl, { max: 1, onnotice: () => {} })
    try {
      await admin.unsafe('create database sistemazero')
    } finally {
      await admin.end({ timeout: 5 })
    }
    const members = new URL(services.databaseUrl)
    members.pathname = '/sistemazero'
    for (const [cwd, files, kind] of WITH_DATABASE)
      for (const file of files) {
        const env =
          kind === 'multiplayer'
            ? buildVerifiedChildEnvironment({
                ...process.env,
                MP_TEST_DATABASE_URL: services.databaseUrl,
                MP_TEST_REDIS_URL: services.redisUrl,
                MP_TEST_NAMESPACE: services.namespace,
              })
            : {
                ...process.env,
                ACCESS_RIGHTS_TEST_DATABASE_URL: members.toString(),
                ACCESS_RIGHTS_TEST_REQUIRED: '1',
              }
        if (!(await run(cwd, file, env))) failures.push(`${cwd}/${file}`)
      }
  } finally {
    await services.dispose()
  }
}

if (failures.length) {
  console.error(`[MP-56] ${failures.length} arquivo(s) reprovado(s):\n  ${failures.join('\n  ')}`)
  console.error(
    `[MP-56] repetir com a mesma semente: MP56_SEED=${process.env.MP56_SEED ?? 1444947474}`,
  )
  process.exit(1)
}
console.info('[MP-56] todas as provas passaram.')
