import { resolve } from 'node:path'
import { createDisposableServices } from './disposable-services'
import { buildVerifiedChildEnvironment, parseTestCommand } from './test-env'

const command = parseTestCommand(process.argv.slice(2))
const services = await createDisposableServices()
try {
  const env = buildVerifiedChildEnvironment({
    ...process.env,
    MP_TEST_DATABASE_URL: services.databaseUrl,
    MP_TEST_REDIS_URL: services.redisUrl,
    MP_TEST_NAMESPACE: services.namespace,
  })
  const child = Bun.spawn([process.execPath, '--no-env-file', ...command.slice(1)], {
    cwd: resolve(import.meta.dir, '../..'),
    env,
    stdout: 'inherit',
    stderr: 'inherit',
  })
  process.exitCode = await child.exited
} finally {
  await services.dispose()
}
