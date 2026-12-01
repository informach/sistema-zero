import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { ManageEntitlementService } from '../../../members/src/application/manage-entitlement/manage-entitlement.service'
import { EntitlementAggregate } from '../../../members/src/domain/entitlement/entitlement.aggregate'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAdminUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { DrizzleGamificationRepository } from '../../../members/src/infrastructure/persistence/drizzle/gamification.repository'
import { DrizzleIndependentEntitlementGrantWriter } from '../../../members/src/infrastructure/persistence/drizzle/independent-entitlement-grant.transaction'
import {
  courses,
  gamificationProfiles,
} from '../../../members/src/infrastructure/persistence/drizzle/schema'
import { eq } from '../../../members/tests/drizzle-operators'
import { FakeCatalogGateway } from '../../../members/tests/fakes/in-memory'
import { grantProvedFinancialFixture } from '../../../members/tests/fixtures/proved-financial-purchase'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>
let connection: ReturnType<typeof createDbConnection>
const at = new Date('2026-11-29T12:00:00.000Z')
const origin = { kind: 'admin' as const, actorId: randomUUID() }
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

async function course() {
  const item = {
    id: randomUUID(),
    slug: `proved-sql-${randomUUID()}`,
    title: 'Curso de teste local',
    audience: 'kids' as const,
    status: 'published' as const,
    createdAt: at,
    updatedAt: at,
  }
  await connection.db.insert(courses).values(item)
  return item
}
async function entitlement(
  ownerId: string,
  ref: string | null,
  options: {
    proved?: boolean
    sourceId?: string
    ended?: boolean
    paid?: boolean
    offerSlug?: string
  } = {},
) {
  const productId = randomUUID(),
    id = randomUUID(),
    kind = ref ? ('course' as const) : ('download' as const)
  const grantedAt = new Date(at.getTime() - 86400000)
  const item = EntitlementAggregate.grant({
    id,
    userId: ownerId,
    productId,
    productKind: kind,
    accessType: kind,
    courseRef: ref,
    offerId: null,
    sourceKind: options.paid ? 'payment' : 'manual',
    sourceId: options.sourceId ?? 'manual-test',
    subscriptionId: null,
    idempotencyKey: `proved-sql:${id}`,
    grantedAt,
    expiresAt: new Date(at.getTime() + (options.ended ? -3600000 : 86400000)),
    snapshot: {
      offerId: '',
      offerSlug: options.offerSlug ?? '',
      productId,
      sku: 'proved-sql-fixture',
      name: 'Curso de teste local',
      kind,
      accessType: kind,
      courseRef: ref,
      fulfillment: ref ? { accessType: 'course', courseRef: ref } : { accessType: 'download' },
      resolvedAt: grantedAt.toISOString(),
      accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
    },
  })
  if (options.proved)
    expect(
      await new DrizzleIndependentEntitlementGrantWriter(connection.db, () => new Date(at)).commit({
        accountId: ownerId,
        items: [item],
        origin,
      }),
    ).toBe('committed')
  else expect(await new DrizzleEntitlementRepository(connection.db).save(item)).toBe(true)
  return item
}

test('an unqualified active receipt does not grant SQL audience access', async () => {
  const c = await course(),
    ownerId = randomUUID()
  await entitlement(ownerId, c.slug)
  const repo = new DrizzleGamificationRepository(connection.db)
  expect(await repo.hasActiveAudienceAccess(ownerId, 'kids', at, { ignoreFamilyTier: true })).toBe(
    false,
  )
  expect(await repo.hasActiveAudienceAccess(ownerId, 'adult', at, { ignoreFamilyTier: true })).toBe(
    false,
  )
})

test('Admin counts and active membership use proved access while retaining every physical receipt', async () => {
  const c = await course(),
    ownerId = randomUUID()
  await entitlement(ownerId, c.slug, { proved: true })
  await entitlement(ownerId, c.slug)
  await entitlement(ownerId, c.slug, { proved: true, ended: true })
  const repo = new DrizzleEntitlementRepository(connection.db)
  const view = await repo.listMembers({ courseRef: c.slug, limit: 10, offset: 0 }, at)
  expect(view.items).toHaveLength(1)
  expect(view.items[0]).toMatchObject({ userId: ownerId, totalCount: 3, activeCount: 1 })
})

test('the full-plan alias cannot use an unqualified other receipt beside a proved institutional course', async () => {
  const c = await course(),
    ownerId = randomUUID()
  await entitlement(ownerId, c.slug, {
    proved: true,
    sourceId: `institution:${randomUUID()}:seat:test`,
  })
  await entitlement(ownerId, null)
  const repo = new DrizzleGamificationRepository(connection.db)
  expect(await repo.hasActiveAudienceAccess(ownerId, 'kids', at, { ignoreFamilyTier: true })).toBe(
    true,
  )
  expect(await repo.hasActiveAudienceAccess(ownerId, 'kids', at)).toBe(false)
  await entitlement(ownerId, null, { proved: true })
  expect(await repo.hasActiveAudienceAccess(ownerId, 'kids', at)).toBe(true)
})

test('unqualified XP cannot change ranking, profile positions or filtered pagination', async () => {
  const c = await course(),
    ownerId = randomUUID(),
    unknownOwner = randomUUID()
  await entitlement(ownerId, c.slug, { proved: true })
  await entitlement(unknownOwner, c.slug)
  const viewerId = randomUUID(),
    unknownId = randomUUID()
  await connection.db.insert(gamificationProfiles).values([
    {
      id: randomUUID(),
      userId: viewerId,
      accountId: ownerId,
      audience: 'kids',
      xp: 10,
      createdAt: at,
      updatedAt: at,
    },
    {
      id: randomUUID(),
      userId: unknownId,
      accountId: unknownOwner,
      audience: 'kids',
      xp: 0,
      createdAt: at,
      updatedAt: at,
    },
  ])
  const repo = new DrizzleGamificationRepository(connection.db)
  const before = await repo.getRanking(viewerId, ownerId, 'kids', at)
  expect(before).not.toBeNull()
  await connection.db
    .update(gamificationProfiles)
    .set({ xp: 1000 })
    .where(eq(gamificationProfiles.userId, unknownId))
  expect(await repo.getRanking(viewerId, ownerId, 'kids', at)).toEqual(before)
  expect((await repo.rankProfiles(ownerId, [viewerId], 'kids', at)).get(viewerId)).toBe(
    before?.position,
  )
  const page = await repo.listRanking({
    audience: 'kids',
    now: at,
    limit: 10,
    offset: 0,
    userIds: [viewerId, unknownId],
  })
  expect(page.entries.map((item) => item.userId)).toEqual([viewerId])
  expect(page.totalMatches).toBe(1)
})

test('unqualified payments and proved independent gifts cannot reserve future paid periods or count as payers', async () => {
  const ownerId = randomUUID(),
    offerSlug = 'plano-familia-codigo-6-meses'
  await entitlement(ownerId, null, { paid: true, sourceId: randomUUID(), offerSlug })
  await entitlement(ownerId, null, { proved: true, offerSlug })
  const repo = new DrizzleEntitlementRepository(connection.db)
  expect(await rejection(repo.latestActiveFixedExpiry(ownerId, offerSlug, at))).toMatchObject({
    code: 'ENTITLEMENT_ACCESS_UNAVAILABLE',
  })
  // The independent gift remains an original access authority, without reserving paid time.
  const giftOwner = randomUUID()
  await entitlement(giftOwner, null, { proved: true, offerSlug })
  expect(await repo.latestActiveFixedExpiry(giftOwner, offerSlug, at)).toBeNull()
  expect(await repo.listCodePlanPayerAccounts([ownerId], at)).toEqual([])
  expect(
    await rejection(
      repo.latestActiveFixedExpiry(ownerId, offerSlug, at, undefined, new Date(Number.NaN)),
    ),
  ).toMatchObject({ code: 'ENTITLEMENT_ACCESS_UNAVAILABLE' })
})

test('paid allocation keeps future reservations, excludes its own payment and refuses an unknown prior purchase', async () => {
  const ownerId = randomUUID(),
    offerSlug = `allocation-${randomUUID()}`,
    productId = randomUUID(),
    paidAt = new Date(Date.now() - 86400000),
    catalog = new FakeCatalogGateway()
  catalog.set(offerSlug, {
    offerId: randomUUID(),
    offerSlug,
    items: [
      {
        productId,
        sku: 'allocation-course',
        name: 'Curso de teste',
        kind: 'course',
        isPrimary: true,
        fulfillment: { accessType: 'all_kids_courses' },
      },
    ],
  })
  const command = {
    userId: ownerId,
    offerRef: offerSlug,
    paymentId: randomUUID(),
    grantedAt: paidAt,
    accessPolicy: { mode: 'fixed' as const, durationValue: 6, durationUnit: 'months' as const },
  }
  await grantProvedFinancialFixture(connection.db, command, catalog)
  const secondPayment = randomUUID()
  await grantProvedFinancialFixture(
    connection.db,
    { ...command, paymentId: secondPayment, stackOnActiveSameOffer: true },
    catalog,
  )
  const [clock] = await connection.sql<{ at: string }[]>`select clock_timestamp() as at`
  if (!clock) throw new Error('SQL clock unavailable')
  const readAt = new Date(Math.max(new Date(clock.at).getTime(), Date.now()))
  const repo = new DrizzleEntitlementRepository(connection.db)
  expect(
    (
      await repo.latestActiveFixedExpiry(ownerId, offerSlug, paidAt, undefined, readAt)
    )?.toISOString(),
  ).toBe(addUtcCalendarMonths(paidAt, 12).toISOString())
  expect(
    (
      await repo.latestActiveFixedExpiry(ownerId, offerSlug, paidAt, secondPayment, readAt)
    )?.toISOString(),
  ).toBe(addUtcCalendarMonths(paidAt, 6).toISOString())
  // Same offer, different source kind: recurring and lifetime purchases do not reserve fixed periods.
  await grantProvedFinancialFixture(
    connection.db,
    {
      userId: ownerId,
      offerRef: offerSlug,
      paymentId: randomUUID(),
      grantedAt: paidAt,
      subscription: { subscriptionId: randomUUID(), intervalMonths: 24 },
    },
    catalog,
  )
  await grantProvedFinancialFixture(
    connection.db,
    { userId: ownerId, offerRef: offerSlug, paymentId: randomUUID(), grantedAt: paidAt },
    catalog,
  )
  await grantProvedFinancialFixture(
    connection.db,
    {
      ...command,
      userId: randomUUID(),
      paymentId: randomUUID(),
      accessPolicy: { mode: 'fixed', durationValue: 60, durationUnit: 'months' },
    },
    catalog,
  )
  expect(
    (
      await repo.latestActiveFixedExpiry(ownerId, offerSlug, paidAt, undefined, readAt)
    )?.toISOString(),
  ).toBe(addUtcCalendarMonths(paidAt, 12).toISOString())
  const second = await repo.findByIdempotencyKey(`payment:${secondPayment}:${productId}`)
  if (!second) throw new Error('Second actual allocation is absent')
  await new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, () => readAt),
    repo,
  ).execute({
    id: second.id,
    actorId: randomUUID(),
    action: 'revoke',
  })
  expect(
    (
      await repo.latestActiveFixedExpiry(ownerId, offerSlug, paidAt, undefined, readAt)
    )?.toISOString(),
  ).toBe(addUtcCalendarMonths(paidAt, 6).toISOString())
  await entitlement(ownerId, null, { paid: true, sourceId: randomUUID(), offerSlug })
  expect(
    await rejection(repo.latestActiveFixedExpiry(ownerId, offerSlug, paidAt, undefined, readAt)),
  ).toMatchObject({ code: 'ENTITLEMENT_ACCESS_UNAVAILABLE' })
  const attemptedPayment = randomUUID(),
    before = (await repo.listByUserId(ownerId)).map((row) => row.id).sort()
  expect(
    await rejection(
      grantProvedFinancialFixture(
        connection.db,
        {
          ...command,
          paymentId: attemptedPayment,
          stackOnActiveSameOffer: true,
        },
        catalog,
      ),
    ),
  ).toMatchObject({ code: 'ENTITLEMENT_ACCESS_UNAVAILABLE' })
  expect((await repo.listByUserId(ownerId)).map((row) => row.id).sort()).toEqual(before)
  expect(
    await connection.sql`select 1 from members.financial_entitlement_source_heads where source_id=${attemptedPayment}`,
  ).toHaveLength(0)
  expect(
    await connection.sql`select 1 from members.purchase_fulfillment_contracts where source_id=${attemptedPayment}`,
  ).toHaveLength(0)
}, 30_000)

async function rejection(work: Promise<unknown>) {
  try {
    await work
  } catch (error) {
    return error
  }
  throw new Error('Expected access proof to be unavailable')
}
