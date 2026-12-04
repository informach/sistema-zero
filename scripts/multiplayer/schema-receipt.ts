import { isDeepStrictEqual } from 'node:util'
import { readMultiplayerSchemaReport } from '../../packages/multiplayer/src/infrastructure/persistence/drizzle/schema-report'
import { applyMembersHistory } from '../../packages/multiplayer/tests/helpers/members-history'
import { createMultiplayerRig } from '../../packages/multiplayer/tests/helpers/rig'
import { createDisposableServices } from './disposable-services'
import { currentFamilySchemaReceipt } from './schema-receipt-file'
import { buildVerifiedChildEnvironment } from './test-env'

/** Metadata only. The parent always provisions and retires its own database. */
async function verifyReceipt(write: boolean) {
  const rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    const report = await readMultiplayerSchemaReport(rig.db.sql)
    const multiplayer = await rig.db.sql`
    select hash,created_at from drizzle.multiplayer_migrations order by created_at`
    const members = await rig.db.sql`
    select hash,created_at from drizzle.members_migrations order by created_at`
    const collected = {
      ...report,
      journals: { multiplayer: [...multiplayer], members: [...members] },
    }
    const serialized = `${JSON.stringify(collected, null, 2)}\n`
    if (write) {
      await Bun.write(currentFamilySchemaReceipt, serialized)
    } else if (
      !isDeepStrictEqual(await Bun.file(currentFamilySchemaReceipt).json(), JSON.parse(serialized))
    ) {
      throw new Error(
        'O recibo atual diverge do banco. Gere com schema-receipt.ts --write no banco descartável e confira o diff.',
      )
    }
  } finally {
    await rig.dispose()
  }
}

const flags = process.argv.slice(2)
const write = flags.includes('--write')
if (
  flags[0] === '--verified-child' &&
  (flags.length === 1 || (flags.length === 2 && flags[1] === '--write'))
) {
  await verifyReceipt(write)
} else if (flags.length === 0 || (flags.length === 1 && flags[0] === '--write')) {
  const services = await createDisposableServices()
  try {
    const env = buildVerifiedChildEnvironment({
      ...process.env,
      MP_TEST_DATABASE_URL: services.databaseUrl,
      MP_TEST_REDIS_URL: services.redisUrl,
      MP_TEST_NAMESPACE: services.namespace,
    })
    const child = Bun.spawn(
      [
        process.execPath,
        '--no-env-file',
        import.meta.path,
        '--verified-child',
        ...(write ? ['--write'] : []),
      ],
      { env, stdout: 'inherit', stderr: 'inherit' },
    )
    process.exitCode = await child.exited
  } finally {
    await services.dispose()
  }
} else {
  throw new Error('Use bun --no-env-file scripts/multiplayer/schema-receipt.ts [--write]')
}
