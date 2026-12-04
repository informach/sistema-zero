import { resolve } from 'node:path'
import { createDbConnection } from '../../packages/members/src/infrastructure/persistence/drizzle/db'
import { createDisposableServices } from './disposable-services'
import { buildVerifiedChildEnvironment } from './test-env'

const services = await createDisposableServices()
const adminUrl = new URL(services.databaseUrl)
adminUrl.pathname = '/postgres'
const adminConnection = createDbConnection(adminUrl.toString(), { max: 1 })
const admin = adminConnection.sql
const extra: Record<string, string> = {}
const created: string[] = []
try {
  for (const [variable, label] of [
    ['CHALLENGE_LIFECYCLE_TEST_DATABASE_URL', 'challenge'],
    ['COURSE_REMINDERS_TEST_DATABASE_URL', 'reminders'],
  ] as const) {
    const name = 'kids_journey_' + label + '_' + services.namespace.slice(-16)
    if (!/^kids_journey_[a-z0-9_]+$/.test(name)) throw new Error('Unsafe owned database name')
    await admin.unsafe('create database "' + name + '"')
    created.push(name)
    const url = new URL(services.databaseUrl)
    url.pathname = '/' + name
    extra[variable] = url.toString()
  }
  const child = Bun.spawn([process.execPath, '--no-env-file', 'test', ...process.argv.slice(2)], {
    cwd: resolve(import.meta.dir, '../..'),
    env: {
      ...buildVerifiedChildEnvironment({
        ...process.env,
        MP_TEST_DATABASE_URL: services.databaseUrl,
        MP_TEST_REDIS_URL: services.redisUrl,
        MP_TEST_NAMESPACE: services.namespace,
      }),
      ...extra,
      ACCESS_RIGHTS_TEST_DATABASE_URL: services.databaseUrl,
      ACCESS_RIGHTS_TEST_REQUIRED: '1',
      TEAM_AUTHORITY_TEST_DATABASE_URL: services.databaseUrl,
      TEAM_AUTHORITY_TEST_REQUIRED: '1',
    },
    stdout: 'inherit',
    stderr: 'inherit',
  })
  const code = await child.exited
  if (code !== 0) throw new Error('Owned SQL verification failed: ' + code)
} finally {
  try {
    for (const name of created) await admin.unsafe('drop database "' + name + '"')
  } finally {
    try {
      await adminConnection.close()
    } finally {
      await services.dispose()
    }
  }
}
