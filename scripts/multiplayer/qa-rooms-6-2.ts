// SOMENTE QA (lote 6.2): Postgres e Redis descartáveis e os testes do serviço de salas, sem
// reconstruir o kernel (a sala online usa o kernel versionado, conferido pelo hash).
import { resolve } from 'node:path'
import { createDisposableServices } from './disposable-services'
import { buildVerifiedChildEnvironment } from './test-env'

const services = await createDisposableServices()
try {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      'packages/multiplayer/tests/unit',
      'packages/multiplayer/tests/integration',
      'packages/multiplayer/tests/db',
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
  if ((await child.exited) !== 0) throw new Error('Os testes do serviço de salas falharam.')
} finally {
  await services.dispose()
}
