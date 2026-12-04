import { resolve } from 'node:path'
import { createDisposableServices } from './disposable-services'
import { buildVerifiedChildEnvironment } from './test-env'

const services = await createDisposableServices()
try {
  const child = Bun.spawn([process.execPath, '--no-env-file', 'test', ...process.argv.slice(2)], {
    cwd: resolve(import.meta.dir, '../..'),
    env: {
      ...buildVerifiedChildEnvironment({
        ...process.env,
        MP_TEST_DATABASE_URL: services.databaseUrl,
        MP_TEST_REDIS_URL: services.redisUrl,
        MP_TEST_NAMESPACE: services.namespace,
      }),
      ACCESS_RIGHTS_TEST_DATABASE_URL: services.databaseUrl,
      TEAM_AUTHORITY_TEST_DATABASE_URL: services.databaseUrl,
      TEAM_AUTHORITY_TEST_REQUIRED: '1',
    },
    stdout: 'inherit',
    stderr: 'inherit',
  })
  const code = await child.exited
  if (code !== 0) throw new Error(`Owned SQL verification failed: ${code}`)
} finally {
  await services.dispose()
}
