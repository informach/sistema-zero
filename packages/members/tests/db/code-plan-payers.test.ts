import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { applyMembersHistory } from '../../../multiplayer/tests/helpers/members-history'
import { createMultiplayerRig } from '../../../multiplayer/tests/helpers/rig'
import { GrantManualEntitlementService } from '../../src/application/grant-manual-entitlement/grant-manual-entitlement.service'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleIndependentEntitlementGrantWriter } from '../../src/infrastructure/persistence/drizzle/independent-entitlement-grant.transaction'
import { FakeCatalogGateway, InMemoryCourseRepository, silentLogger } from '../fakes/in-memory'
import { grantProvedFinancialFixture } from '../fixtures/proved-financial-purchase'
import { openKidsJourneyTestDatabase, optInKidsJourneyDatabase } from './kids-journey-database'

// Payment classification and current financial authority are separate requirements. Run with
// the protected disposable SQL runner, using the full owner migrations and original grants.
const target = process.env.MP_TEST_DATABASE_URL
  ? assertDisposableEnvironment(process.env).databaseUrl
  : optInKidsJourneyDatabase('CODE_PLAN_ACCESS_TEST_DATABASE_URL')
describe.skipIf(!target)('pagantes do plano pelo código: prova SQL real', () => {
  let rig: Awaited<ReturnType<typeof createMultiplayerRig>>
  let conn: ReturnType<typeof createDbConnection>
  const at = new Date(),
    day = 86_400_000
  const users = Array.from({ length: 14 }, () => randomUUID())
  const user = (index: number) => {
    const id = users[index]
    if (!id) throw new Error('Fixture account is absent')
    return id
  }
  beforeAll(async () => {
    if (!target) throw new Error('Banco descartável não configurado')
    try {
      if (process.env.MP_TEST_DATABASE_URL) {
        rig = await createMultiplayerRig()
        await applyMembersHistory(rig.db.sql)
        conn = createDbConnection(target)
      } else conn = await openKidsJourneyTestDatabase(target)
    } catch (error) {
      await rig?.dispose()
      throw error
    }
  }, 60_000)
  afterAll(async () => {
    try {
      await conn?.close()
    } finally {
      await rig?.dispose()
    }
  })

  async function purchase(
    index: number,
    slug: string,
    options: { subscription?: boolean; canceled?: boolean; ended?: boolean } = {},
  ) {
    const catalog = new FakeCatalogGateway(),
      productId = randomUUID()
    catalog.set(slug, {
      offerId: randomUUID(),
      offerSlug: slug,
      items: [
        {
          productId,
          sku: 'todos-os-cursos-kids',
          name: 'Plano de teste',
          kind: 'course',
          isPrimary: true,
          fulfillment: { accessType: 'all_kids_courses' },
        },
        {
          productId: randomUUID(),
          sku: 'pensa',
          name: 'Pensa',
          kind: 'tool',
          isPrimary: false,
          fulfillment: { accessType: 'community', courseRef: 'pensa' },
        },
      ],
    })
    const grantedAt = new Date(at.getTime() - (options.ended ? 400 : 1) * day)
    await grantProvedFinancialFixture(
      conn.db,
      {
        userId: user(index),
        offerRef: slug,
        paymentId: randomUUID(),
        grantedAt,
        ...(options.subscription
          ? { subscription: { subscriptionId: randomUUID(), intervalMonths: 1 } }
          : {
              accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
            }),
      },
      catalog,
      options.canceled ? { canceledAt: new Date(grantedAt.getTime() + 3_600_000) } : {},
    )
  }

  async function manual(index: number, sourceId: string) {
    const catalog = new FakeCatalogGateway(),
      slug = 'plano-familia-codigo-mensal'
    catalog.set(slug, {
      offerId: randomUUID(),
      offerSlug: slug,
      items: [
        {
          productId: randomUUID(),
          sku: 'todos-os-cursos-kids',
          name: 'Plano de teste',
          kind: 'course',
          isPrimary: true,
          fulfillment: { accessType: 'all_kids_courses' },
        },
      ],
    })
    const clock = () => new Date(at.getTime() - day)
    await new GrantManualEntitlementService({
      catalog,
      courses: new InMemoryCourseRepository(),
      entitlements: new DrizzleEntitlementRepository(conn.db),
      grantWriter: new DrizzleIndependentEntitlementGrantWriter(conn.db, clock),
      clock,
      newId: randomUUID,
      logger: silentLogger,
    }).execute(
      { mode: 'offer', userId: user(index), offerRef: slug, sourceId },
      { kind: 'admin', actorId: randomUUID() },
    )
  }

  async function unqualified(index: number, snapshot: unknown) {
    // A legacy receipt is deliberately not an original authority, even with a paid label.
    await conn.sql`insert into members.entitlements
      (id,user_id,product_id,product_kind,access_type,source_kind,source_id,snapshot,
       status,granted_at,expires_at,idempotency_key,created_at,updated_at)
      values (${randomUUID()},${user(index)},${randomUUID()},'course','all_kids_courses','payment',
        ${randomUUID()},${JSON.stringify(snapshot)}::jsonb,'active',${new Date(at.getTime() - day).toISOString()},
        null,${randomUUID()},${at.toISOString()},${at.toISOString()})`
  }

  test('contam somente períodos pagos comprovados; cancelamento não apaga o mês já pago', async () => {
    await purchase(0, 'plano-familia-codigo-mensal', { subscription: true })
    await purchase(1, 'plano-familia-codigo-mensal', { subscription: true, canceled: true })
    await purchase(2, 'plano-familia-codigo-6-meses')
    await purchase(3, 'plano-familia-codigo')
    await manual(4, `institution:${randomUUID()}:cortesia:teste`)
    await manual(5, `scholarship:${randomUUID()}`)
    await purchase(6, 'plano-familia-codigo-6-meses', { ended: true })
    await purchase(7, 'comunidade-dos-criadores-mensal', { subscription: true })
    await purchase(8, 'plano_familia_codigo-x')
    await unqualified(9, { offerSlug: 'plano-familia-codigo-6-meses' })
    await unqualified(10, { offerSlug: ['plano-familia-codigo-mensal'] })
    await manual(11, 'admin:liberado')
    await purchase(12, 'plano-familia-codigo-6-meses')
    const [clock] = await conn.sql<{ at: string }[]>`select clock_timestamp() as at`
    if (!clock) throw new Error('SQL clock unavailable')
    const readAt = new Date(Math.max(new Date(clock.at).getTime(), Date.now()))
    const repo = new DrizzleEntitlementRepository(conn.db)
    expect((await repo.listCodePlanPayerAccounts(users.slice(0, 12), readAt)).sort()).toEqual(
      users.slice(0, 4).sort(),
    )
    expect(await repo.listCodePlanPayerAccounts([], readAt)).toEqual([])
    expect(
      await repo.listCodePlanPayerAccounts([user(2)], new Date(at.getTime() + 400 * day)),
    ).toEqual([])
  }, 30_000)
})
