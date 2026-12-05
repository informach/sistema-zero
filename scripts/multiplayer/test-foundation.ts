import { resolve } from 'node:path'
import { buildKernel } from '../../packages/multiplayer-sim/scripts/build'
import { createDisposableServices } from './disposable-services'
import { readQualifiedKernel } from './qualified-kernel'
import { buildVerifiedChildEnvironment } from './test-env'

const requiredQualified = process.env.MULTIPLAYER_REQUIRE_QUALIFIED_KERNEL
if (requiredQualified !== undefined && requiredQualified !== '1')
  throw new Error('A exigência de kernel qualificado deve usar o valor explícito 1.')

if (process.env.MULTIPLAYER_TEST_ARTIFACT)
  throw new Error('A qualificação exige o artefato reproduzível padrão.')

const contracts = Bun.spawn(
  [process.execPath, 'run', '--cwd', 'packages/multiplayer-sim', 'test:contracts'],
  {
    cwd: resolve(import.meta.dir, '../..'),
    stdout: 'inherit',
    stderr: 'inherit',
  },
)
if ((await contracts.exited) !== 0) throw new Error('Contratos de regras divergentes.')
// The CI producer already built twice. Its consumer must fail closed if that exact
// artifact is missing or invalid, rather than hiding a broken handoff with a rebuild.
// Local use still builds reproducibly by default and passes the same qualification.
if (requiredQualified !== '1') await buildKernel(true)
await readQualifiedKernel()
const services = await createDisposableServices()
try {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      'scripts/multiplayer',
      'packages/multiplayer/tests',
      'packages/multiplayer-sim/tests',
      'packages/multiplayer-client/tests',
      'packages/funnel/tests/integration/financial-source-recovery.db.test.ts',
      'packages/members/tests/integration/first-financial-purchase.test.ts',
    ],
    {
      cwd: resolve(import.meta.dir, '../..'),
      env: buildVerifiedChildEnvironment({
        ...process.env,
        MP_TEST_DATABASE_URL: services.databaseUrl,
        MP_TEST_REDIS_URL: services.redisUrl,
        MP_TEST_NAMESPACE: services.namespace,
      }),
      stdout: 'inherit',
      stderr: 'inherit',
    },
  )
  if ((await child.exited) !== 0) throw new Error('A fundação Multiplayer não passou nos testes.')
} finally {
  await services.dispose()
}
for (const dimension of ['2d', '3d']) {
  const parity = Bun.spawn(
    [
      process.execPath,
      'run',
      '--cwd',
      'packages/multiplayer-sim',
      'test:parity',
      '--',
      `--dimension=${dimension}`,
    ],
    { cwd: resolve(import.meta.dir, '../..'), stdout: 'inherit', stderr: 'inherit' },
  )
  if ((await parity.exited) !== 0) throw new Error(`Paridade ${dimension} reprovada.`)
}
