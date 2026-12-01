import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { courses } from '../../../members/src/infrastructure/persistence/drizzle/schema'
import { FakeCatalogGateway } from '../../../members/tests/fakes/in-memory'
import { grantProvedFinancialFixture } from '../../../members/tests/fixtures/proved-financial-purchase'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>
let connection: ReturnType<typeof createDbConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    connection = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl)
  } catch (error) {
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
})

/** Positive financial originals, not 511 missing IDs beside one proof. No SQL grants/fences are
 * replaced. This measures local read capacity; it is not a production throughput guarantee. */
test('4096 bought courses retain complete resource windows, immutable receipts and account isolation', async () => {
  const accountId = randomUUID(),
    catalog = new FakeCatalogGateway()
  const paidAt = new Date(Date.now() - 86_400_000)
  const repository = new DrizzleEntitlementRepository(connection.db)
  const allRefs: string[] = [],
    allIds: string[] = []
  for (let batch = 0; batch < 32; batch++) {
    const offerSlug = `financial-capacity-${accountId}-${batch}`
    const items = Array.from({ length: 128 }, (_, index) => ({
      productId: randomUUID(),
      sku: `capacity-${batch}-${index}`,
      name: 'Curso de capacidade',
      kind: 'course' as const,
      isPrimary: index === 0,
      fulfillment: {
        accessType: 'course' as const,
        courseRef: `capacity-${accountId}-${batch}-${index}`,
      },
    }))
    await connection.db.insert(courses).values(
      items.map((item) => ({
        id: randomUUID(),
        slug: item.fulfillment.courseRef,
        title: item.name,
        audience: 'kids' as const,
        status: 'published' as const,
        createdAt: paidAt,
        updatedAt: paidAt,
      })),
    )
    catalog.set(offerSlug, { offerId: randomUUID(), offerSlug, items })
    const writeStart = performance.now()
    await grantProvedFinancialFixture(
      connection.db,
      {
        userId: accountId,
        paymentId: randomUUID(),
        offerRef: offerSlug,
        grantedAt: paidAt,
        accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
      },
      catalog,
    )
    const writeMs = Math.round(performance.now() - writeStart)
    allRefs.push(...items.map((item) => item.fulfillment.courseRef))
    console.info(
      `financial-access-capacity: bought ${allRefs.length} courses; last 128-item grant ${writeMs}ms`,
    )
    if (![128, 512, 2048, 4096].includes(allRefs.length)) continue
    const [clock] = await connection.sql<{ at: string }[]>`select clock_timestamp() as at`
    if (!clock) throw new Error('SQL clock unavailable')
    const asOf = new Date(Math.max(Date.now(), new Date(clock.at).getTime()))
    const started = performance.now()
    const decisions = await repository.resolveCourseAccessBatch(accountId, allRefs, asOf, {
      masterType: 'all_kids_courses',
    })
    const readMs = Math.round(performance.now() - started)
    expect(decisions.size).toBe(allRefs.length)
    for (const ref of allRefs) {
      const decision = decisions.get(ref)
      expect(decision?.status).toBe('active')
      if (decision?.status !== 'active') throw new Error('Capacity batch lost a proved course')
      const receipt = decision.entitlement.toSnapshot()
      expect(receipt.userId).toBe(accountId)
      expect(receipt.grantedAt).toEqual(paidAt)
      if (!receipt.expiresAt) throw new Error('Fixed purchase lost its finite receipt deadline')
      expect(decision.window.endsAt).toBe(receipt.expiresAt.toISOString())
      if (batch === 31) allIds.push(receipt.id)
    }
    console.info(
      `financial-access-capacity: ${allRefs.length} positive courses; last grant ${writeMs}ms; resource batch ${readMs}ms`,
    )
  }
  const [clock] = await connection.sql<{ at: string }[]>`select clock_timestamp() as at`
  if (!clock) throw new Error('SQL clock unavailable')
  const asOf = new Date(Math.max(Date.now(), new Date(clock.at).getTime()))
  const readStart = performance.now()
  const models = await repository.readAccessByIds(accountId, allIds, asOf)
  console.info(
    `financial-access-capacity: ${models.size} positive receipts read in ${Math.round(performance.now() - readStart)}ms`,
  )
  expect(models.size).toBe(4096)
  expect([...models.values()].every((model) => model?.isActiveAt(asOf))).toBe(true)
  const firstRef = allRefs[0]
  if (!firstRef) throw new Error('Capacity fixture has no course ref')
  const aggregateStart = performance.now()
  const summary = await repository.listMembers(
    { status: 'active', courseRef: firstRef, limit: 1, offset: 0 },
    asOf,
  )
  console.info(
    `financial-access-capacity: Admin counts for 4096 receipts in ${Math.round(performance.now() - aggregateStart)}ms`,
  )
  expect(summary.total).toBe(1)
  expect(summary.items[0]).toMatchObject({ userId: accountId, totalCount: 4096, activeCount: 4096 })
  const foreign = await repository.resolveCourseAccessBatch(randomUUID(), allRefs, asOf, {
    masterType: 'all_kids_courses',
  })
  expect(foreign.size).toBe(4096)
  expect([...foreign.values()].every((result) => result.status === 'inactive')).toBe(true)
}, 240_000)
