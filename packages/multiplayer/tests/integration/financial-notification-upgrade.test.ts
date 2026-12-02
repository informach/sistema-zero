import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleFinancialSourceNotificationQueue } from '../../../members/src/infrastructure/persistence/drizzle/financial-source-notification-queue.repository'
import { grantProvedIndependentResource } from '../../../members/tests/fixtures/proved-independent-course'
import { applyMembersHistory, REVIEWED_MEMBERS_MIGRATION_COUNT } from '../helpers/members-history'
import { createMultiplayerRig, OWNED_RIG_CLEANUP_TIMEOUT_MS } from '../helpers/rig'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig({ isolatedDatabase: true })
  try {
    await applyMembersHistory(rig.db.sql, 'before-financial-notifications')
    connection = createDbConnection(rig.db.databaseUrl)
  } catch (error) {
    await connection?.close()
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await connection?.close()
  } finally {
    await rig?.dispose()
  }
}, OWNED_RIG_CLEANUP_TIMEOUT_MS)

test('generated snapshots add only the two queue tables and retain the custom migration chain', async () => {
  const snapshot = z.looseObject({
    id: z.string(),
    prevId: z.string(),
    tables: z.record(z.string(), z.unknown()),
  })
  const prior = snapshot.parse(
      await Bun.file(
        new URL(
          '../../../members/src/infrastructure/persistence/drizzle/migrations/meta/0211_snapshot.json',
          import.meta.url,
        ),
      ).json(),
    ),
    generated = snapshot.parse(
      await Bun.file(
        new URL(
          '../../../members/src/infrastructure/persistence/drizzle/migrations/meta/0212_snapshot.json',
          import.meta.url,
        ),
      ).json(),
    ),
    custom = snapshot.parse(
      await Bun.file(
        new URL(
          '../../../members/src/infrastructure/persistence/drizzle/migrations/meta/0213_snapshot.json',
          import.meta.url,
        ),
      ).json(),
    )
  expect(generated.prevId).toBe(prior.id)
  expect(custom.prevId).toBe(generated.id)
  expect(
    Object.keys(generated.tables)
      .filter((key) => !Object.hasOwn(prior.tables, key))
      .sort(),
  ).toEqual(['members.financial_notification_sources', 'members.financial_source_notifications'])
  for (const [name, table] of Object.entries(prior.tables))
    expect(generated.tables[name]).toEqual(table)
  const { id: _generatedId, prevId: _generatedPrior, ...generatedBody } = generated,
    { id: _customId, prevId: _customPrior, ...customBody } = custom
  expect(customBody).toEqual(generatedBody)
})

test('0212/0213 upgrade a populated previous database without reinterpreting original or historical access, and replay idempotently', async () => {
  const userId = randomUUID(),
    unknownId = randomUUID(),
    unknownProductId = randomUUID(),
    now = new Date()
  const native = await grantProvedIndependentResource(connection.db, {
    userId,
    courseRef: 'notification-upgrade-original',
    grantedAt: now,
    asOf: now,
  })
  const historicalSnapshot = {
    productId: unknownProductId,
    offerId: '',
    offerSlug: '',
    sku: 'historical',
    name: 'Recibo histórico não qualificado',
    kind: 'course',
    accessType: 'course',
    courseRef: 'notification-upgrade-unknown',
    fulfillment: { accessType: 'course', courseRef: 'notification-upgrade-unknown' },
    resolvedAt: now.toISOString(),
  }
  await connection.sql`insert into members.entitlements
    (id,user_id,product_id,product_kind,access_type,course_ref,snapshot,status,source_kind,source_id,granted_at,idempotency_key,created_at,updated_at)
    values (${unknownId},${userId},${unknownProductId},'course','course','notification-upgrade-unknown',${JSON.stringify(historicalSnapshot)}::jsonb,'active','manual','historical',${now.toISOString()},${randomUUID()},${now.toISOString()},${now.toISOString()})`
  const priorAccess = await new DrizzleEntitlementRepository(connection.db).readAccessByIds(
    userId,
    [native.id, unknownId],
    new Date(),
  )
  expect(priorAccess.get(native.id)?.resolution.status).toBe('active')
  expect(priorAccess.get(unknownId)?.resolution.status).toBe('review')
  const [missing] = await connection.sql<
    { table_name: string | null }[]
  >`select to_regclass('members.financial_source_notifications')::text as table_name`
  expect(missing?.table_name).toBeNull()
  const before = await connection.sql<{ body: unknown }[]>`select jsonb_build_object(
    'receipts',(select jsonb_agg(to_jsonb(e) order by e.id) from members.entitlements e where user_id=${userId}),
    'originals',(select jsonb_agg(to_jsonb(g) order by g.entitlement_id) from members.independent_entitlement_grants g where account_id=${userId}),
    'heads',(select jsonb_agg(to_jsonb(h) order by h.entitlement_id) from members.independent_entitlement_access_heads h where account_id=${userId})
  ) as body`
  await applyMembersHistory(rig.db.sql)
  const after = await connection.sql<{ body: unknown }[]>`select jsonb_build_object(
    'receipts',(select jsonb_agg(to_jsonb(e) order by e.id) from members.entitlements e where user_id=${userId}),
    'originals',(select jsonb_agg(to_jsonb(g) order by g.entitlement_id) from members.independent_entitlement_grants g where account_id=${userId}),
    'heads',(select jsonb_agg(to_jsonb(h) order by h.entitlement_id) from members.independent_entitlement_access_heads h where account_id=${userId})
  ) as body`
  expect([...after]).toEqual([...before])
  const reader = new DrizzleEntitlementRepository(connection.db),
    actual = await reader.readAccessByIds(userId, [native.id, unknownId], new Date())
  expect(actual.get(native.id)?.resolution.status).toBe('active')
  expect(actual.get(unknownId)?.resolution.status).toBe('review')
  const ref = {
    version: 1 as const,
    eventId: randomUUID(),
    source: { kind: 'payment' as const, id: randomUUID() },
    consumerId: 'controlled-upgrade-owner',
    sourceVersion: 1,
    snapshotHash: 'a'.repeat(64),
  }
  expect(
    await new DrizzleFinancialSourceNotificationQueue(connection.db).record(ref, {
      expectedConsumerId: ref.consumerId,
    }),
  ).toEqual({ duplicate: false })
  await applyMembersHistory(rig.db.sql)
  const [count] = await connection.sql<
    { n: number }[]
  >`select count(*)::int as n from drizzle.members_migrations`
  expect(count?.n).toBe(REVIEWED_MEMBERS_MIGRATION_COUNT)
  expect(await connection.sql`select 1 from members.financial_source_notifications`).toHaveLength(1)
})
