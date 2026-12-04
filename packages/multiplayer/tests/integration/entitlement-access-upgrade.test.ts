import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { FakeCatalogGateway } from '../../../members/tests/fakes/in-memory'
import { grantProvedFinancialFixture } from '../../../members/tests/fixtures/proved-financial-purchase'
import { grantProvedIndependentResource } from '../../../members/tests/fixtures/proved-independent-course'
import { applyMembersHistory, REVIEWED_MEMBERS_HISTORY_STAGES } from '../helpers/members-history'
import { createMultiplayerRig, OWNED_RIG_CLEANUP_TIMEOUT_MS } from '../helpers/rig'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>
let connection: ReturnType<typeof createDbConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig({ isolatedDatabase: true })
  try {
    await applyMembersHistory(rig.db.sql, 'before-access-point')
    connection = createDbConnection(rig.db.databaseUrl)
  } catch (error) {
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  const started = performance.now()
  try {
    await connection?.close()
    console.info(
      `access-upgrade cleanup: owner pool closed in ${Math.round(performance.now() - started)}ms`,
    )
  } finally {
    const disposalStarted = performance.now()
    await rig?.dispose()
    console.info(
      `access-upgrade cleanup: isolated rig disposed in ${Math.round(performance.now() - disposalStarted)}ms`,
    )
  }
}, OWNED_RIG_CLEANUP_TIMEOUT_MS)

test('current access-point migration preserves populated originals without qualifying historical receipts', async () => {
  const userId = randomUUID(),
    productId = randomUUID(),
    paymentId = randomUUID()
  const now = new Date(),
    paidAt = new Date(now.getTime() - 3 * 86_400_000)
  const catalog = new FakeCatalogGateway(),
    offerSlug = `upgrade-${randomUUID()}`
  catalog.set(offerSlug, {
    offerId: randomUUID(),
    offerSlug,
    items: [
      {
        productId,
        sku: 'upgrade-paid',
        name: 'Curso pago',
        kind: 'course',
        isPrimary: true,
        fulfillment: { accessType: 'course', courseRef: 'upgrade-paid' },
      },
    ],
  })
  await grantProvedFinancialFixture(
    connection.db,
    {
      userId,
      paymentId,
      offerRef: offerSlug,
      grantedAt: paidAt,
      accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
    },
    catalog,
  )
  const native = await grantProvedIndependentResource(connection.db, {
    userId,
    courseRef: 'upgrade-gift',
    sourceId: `scholarship:${randomUUID()}`,
    grantedAt: paidAt,
    expiresAt: new Date(now.getTime() + 7 * 86_400_000),
    asOf: new Date(),
  })
  const unknownId = randomUUID()
  await connection.sql`insert into members.entitlements
    (id,user_id,product_id,product_kind,access_type,course_ref,snapshot,status,source_kind,source_id,
      granted_at,expires_at,idempotency_key,created_at,updated_at)
    values (${unknownId},${userId},${randomUUID()},'course','course','upgrade-legacy','{}'::jsonb,
      'active','manual','legacy',${paidAt.toISOString()},${native.expiresAt?.toISOString() ?? null},
      ${randomUUID()},${paidAt.toISOString()},${paidAt.toISOString()})`
  const [clock] = await connection.sql<{ at: string }[]>`select clock_timestamp() as at`
  if (!clock) throw new Error('SQL clock unavailable')
  const proofAt = new Date(Math.max(Date.now(), new Date(clock.at).getTime()))
  const repository = new DrizzleEntitlementRepository(connection.db)
  const before = await repository.resolveCourseAccessBatch(
    userId,
    ['upgrade-paid', 'upgrade-gift', 'upgrade-legacy'],
    proofAt,
  )
  expect(before.get('upgrade-paid')?.status).toBe('active')
  expect(before.get('upgrade-gift')?.status).toBe('active')
  expect(before.get('upgrade-legacy')?.status).toBe('review')
  const [functionBefore] = await connection.sql<{ name: string | null }[]>`
    select to_regprocedure('members.projected_entitlement_access_at(uuid,uuid,timestamptz,timestamptz)')::text as name`
  expect(functionBefore?.name).toBeNull()
  async function data() {
    const result: Record<string, unknown> = {}
    // Fixed internal identifiers. This captures exact rows, not just counts.
    for (const name of [
      'entitlements',
      'entitlement_access_heads',
      'independent_entitlement_access_heads',
      'entitlement_access_snapshots',
      'entitlement_access_definitions',
      'entitlement_access_intervals',
    ]) {
      const rows = await connection.sql.unsafe(
        `select to_jsonb(t) as row from members.${name} t order by to_jsonb(t)::text`,
      )
      result[name] = rows.map((row) => row.row)
    }
    return result
  }
  const original = await data()
  // Qualify the access-point SQL itself; final queue guards have a separate populated-data proof.
  await applyMembersHistory(rig.db.sql, 'before-financial-notifications')
  expect(await data()).toEqual(original)
  const after = await repository.resolveCourseAccessBatch(
    userId,
    ['upgrade-paid', 'upgrade-gift', 'upgrade-legacy'],
    proofAt,
  )
  for (const ref of ['upgrade-paid', 'upgrade-gift']) {
    const previous = before.get(ref),
      current = after.get(ref)
    expect(previous?.status).toBe('active')
    expect(current?.status).toBe('active')
    if (previous?.status !== 'active' || current?.status !== 'active')
      throw new Error('Upgrade lost original access')
    expect(current.entitlement.toSnapshot()).toEqual(previous.entitlement.toSnapshot())
    expect(current.window).toEqual(previous.window)
  }
  expect(after.get('upgrade-legacy')).toEqual(before.get('upgrade-legacy'))
  const [point] = await connection.sql<{ status: string }[]>`
    select status from members.projected_entitlement_access_at(${userId},${native.id},${proofAt.toISOString()},${paidAt.toISOString()})`
  expect(point?.status).toBe('active')
  const [journal] = await rig.db.sql<
    { count: number }[]
  >`select count(*)::int as count from drizzle.members_migrations`
  expect(journal?.count).toBe(REVIEWED_MEMBERS_HISTORY_STAGES['before-financial-notifications'])
  // Replaying the verified history is idempotent on this populated database.
  await applyMembersHistory(rig.db.sql, 'before-financial-notifications')
  expect(await data()).toEqual(original)
}, 30_000)
