import { readMultiplayerSchemaReport } from '../../packages/multiplayer/src/infrastructure/persistence/drizzle/schema-report'
import { applyMembersHistory } from '../../packages/multiplayer/tests/helpers/members-history'
import { createMultiplayerRig } from '../../packages/multiplayer/tests/helpers/rig'
import { createDisposableServices } from './disposable-services'
import { buildVerifiedChildEnvironment } from './test-env'

/** Metadata only. The parent always provisions and retires its own database. */
async function writeReceipt() {
  const rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    const report = await readMultiplayerSchemaReport(rig.db.sql)
    const multiplayer = await rig.db.sql`
    select hash,created_at from drizzle.multiplayer_migrations order by created_at`
    const members = await rig.db.sql`
    select hash,created_at from drizzle.members_migrations order by created_at`
    await Bun.write(
      new URL('../../docs/qa/multiplayer/MP-09-banco-familia-20261203.json', import.meta.url),
      `${JSON.stringify({ ...report, journals: { multiplayer: [...multiplayer], members: [...members] } }, null, 2)}\n`,
    )
  } finally {
    await rig.dispose()
  }
}

if (process.argv.length === 3 && process.argv[2] === '--verified-child') {
  await writeReceipt()
} else if (process.argv.length === 2) {
  const services = await createDisposableServices()
  try {
    const env = buildVerifiedChildEnvironment({
      ...process.env,
      MP_TEST_DATABASE_URL: services.databaseUrl,
      MP_TEST_REDIS_URL: services.redisUrl,
      MP_TEST_NAMESPACE: services.namespace,
    })
    const child = Bun.spawn(
      [process.execPath, '--no-env-file', import.meta.path, '--verified-child'],
      { env, stdout: 'inherit', stderr: 'inherit' },
    )
    process.exitCode = await child.exited
  } finally {
    await services.dispose()
  }
} else {
  throw new Error('Use bun --no-env-file scripts/multiplayer/schema-receipt.ts')
}
