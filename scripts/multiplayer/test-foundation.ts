import { resolve } from 'node:path'
import { buildKernel } from '../../packages/multiplayer-sim/scripts/build'
import { createDisposableServices } from './disposable-services'
import { buildVerifiedChildEnvironment } from './test-env'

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
await buildKernel(true)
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
