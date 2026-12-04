import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import { and, eq } from 'drizzle-orm'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { RevokeEntitlementService } from '../../src/application/revoke-entitlement/revoke-entitlement.service'
import { DrizzleAdultJourneyRepository } from '../../src/infrastructure/persistence/drizzle/adult-journey.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleFinancialSourceUnitOfWork } from '../../src/infrastructure/persistence/drizzle/financial-source.transaction'
import { financialEntitlementSourceHeads } from '../../src/infrastructure/persistence/drizzle/financial-source-schema'
import { DrizzleStudioUnlockRepository } from '../../src/infrastructure/persistence/drizzle/studio-unlock.repository'
import { FakeCatalogGateway } from '../fakes/in-memory'
import { grantProvedFinancialFixture } from '../fixtures/proved-financial-purchase'
import { openAccessRightsDatabase } from './access-rights-database'

/**
 * O fim do acesso pelo SQL de verdade: a varredura `expireLapsed`, o `expired` e o `canceled` da
 * assinatura só mexem em `entitlements`. A jornada adulta (capacidades congeladas e piso), o
 * posto Kids (`kids_journey_earned`) e a paleta do Estúdio (`studio_block_grants`) ficam iguais.
 *
 * A suíte cria seu próprio banco, aplica a cadeia oficial e o remove ao terminar. A varredura
 * global nunca alcança os dados das outras suítes. A compra adulta de 1985 continua histórica; a autorização usa o relógio de processamento,
 * depois do recebimento SQL real da compra. O ponto de encerramento é controlado separadamente.
 */
const url = process.env.TEST_DATABASE_URL
if (url !== undefined && !url.trim())
  throw new Error('TEST_DATABASE_URL foi definida, mas está vazia.')
describe.skipIf(!url)('jornada sobrevive ao fim do acesso (Postgres real)', () => {
  let conn: DbConnection
  let owned: Awaited<ReturnType<typeof openAccessRightsDatabase>> | undefined
  let entitlements: DrizzleEntitlementRepository
  const subscriptions = { adult: randomUUID(), kids: randomUUID(), pinta: randomUUID() }
  const adult = randomUUID()
  const account = randomUUID()
  const child = randomUUID()
  const course = randomUUID()
  let now = new Date()
  beforeAll(async () => {
    if (!url) throw new Error('URL de ensaio ausente.')
    owned = await openAccessRightsDatabase(url)
    conn = owned.connection
    entitlements = new DrizzleEntitlementRepository(conn.db)
  }, 120_000)

  afterAll(async () => {
    await owned?.close()
  })

  async function journeyRows() {
    return {
      grants: await conn.sql`select user_id, capability, policy_version, granted_at
        from members.adult_journey_grants where user_id = ${adult} order by capability`,
      reached: await conn.sql`select * from members.adult_journey_reached where user_id = ${adult}`,
      kids: await conn.sql`select * from members.kids_journey_earned where user_id = ${child}`,
      palette: await conn.sql`select user_id, audience, course_id, blocks::text, granted_at
        from members.studio_block_grants where user_id in (${adult}, ${child}) order by user_id`,
    }
  }

  test('expireLapsed, expired e canceled da assinatura não tocam em jornada nem paleta', async () => {
    const seed = async (userId: string, ref: string, subscriptionId: string, grantedAt: Date) => {
      const catalog = new FakeCatalogGateway(),
        offerSlug = `journey-retention-${randomUUID()}`
      catalog.set(offerSlug, {
        offerId: randomUUID(),
        offerSlug,
        items: [
          {
            productId: randomUUID(),
            sku: ref,
            name: 'Ferramenta de teste',
            kind: 'tool',
            isPrimary: true,
            fulfillment: { accessType: 'community', courseRef: ref },
          },
        ],
      })
      const result = await grantProvedFinancialFixture(
        conn.db,
        {
          userId,
          offerRef: offerSlug,
          paymentId: randomUUID(),
          grantedAt,
          subscription: { subscriptionId, intervalMonths: 1 },
          accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
        },
        catalog,
      )
      expect(result.granted).toBe(1)
    }
    await seed(
      adult,
      'adult-estudio-completo',
      subscriptions.adult,
      new Date('1985-04-01T00:00:00Z'),
    )
    await seed(account, 'estudio-completo', subscriptions.kids, now)
    await seed(account, 'pinta', subscriptions.pinta, now)
    // The immutable fulfillment receipt is stamped by PostgreSQL, not the fixture clock.
    // Authorization must never claim a processing instant before that original receipt.
    const [databaseTime] = await conn.sql<{ millis: string }[]>`
      select ceil(extract(epoch from clock_timestamp()) * 1000)::bigint as millis`
    if (!databaseTime) throw new Error('Relógio SQL ausente.')
    now = new Date(Math.max(Date.now(), Number(databaseTime.millis)))

    // Estado conquistado: capacidades e piso adultos pelo repositório real, posto Kids e paleta.
    await conn.sql`insert into members.adult_journey_policy
      (id, version, policy, updated_at)
      values ('adult', 1, '{"schemaVersion":1,"stages":[]}'::jsonb, ${now.toISOString()})
      on conflict (id) do nothing`
    const [policy] = await conn.sql<{ version: number }[]>`
      select version from members.adult_journey_policy where id = 'adult'`
    const adultJourney = new DrizzleAdultJourneyRepository(conn.db)
    if (!policy) throw new Error('Política de ensaio ausente.')
    expect(
      await adultJourney.freezeGranted(adult, policy.version, ['studio', 'pinta'], now, 2),
    ).toBe(true)
    await conn.sql`insert into members.kids_journey_earned
      (user_id, account_id, level, capabilities, entry_tiers, policy_version, updated_at)
      values (${child}, ${account}, 'hacker', '["studio","pinta","molda"]'::jsonb,
        array['primeiros-passos-2d','iniciante-2d']::text[], 1, ${now.toISOString()})`
    const unlocks = new DrizzleStudioUnlockRepository(conn.db)
    await unlocks.saveGrants(adult, 'adult', [{ courseId: course, blocks: ['sz_a'] }])
    await unlocks.saveGrants(child, 'kids', [{ courseId: course, blocks: ['sz_k'] }])
    const before = await journeyRows()
    expect(before.grants).toHaveLength(2)
    expect(before.reached[0]?.position).toBe(2)
    expect(before.kids).toHaveLength(1)
    expect(before.palette).toHaveLength(2)

    const access = (userId: string, ref: string, at: Date) =>
      new AccessCheckService(entitlements, () => at).execute(userId, [ref])
    const beforeAccess = await conn.sql<
      { course_ref: string; status: string; reason: string | null }[]
    >`
      select e.course_ref, p.status, p.reason from members.entitlements e
      cross join lateral members.projected_entitlement_access_window(e.user_id,e.id,${now.toISOString()}) p
      where e.user_id=${account} order by e.course_ref`
    expect(Array.from(beforeAccess)).toEqual([
      { course_ref: 'estudio-completo', status: 'active', reason: null },
      { course_ref: 'pinta', status: 'active', reason: null },
    ])
    expect((await access(account, 'estudio-completo', now)).communities).toContain(
      'estudio-completo',
    )

    // 1) Natural expiry uses the recorded deadline. Subscription events below retain the
    // real financial writer, completed receipt and normalization in the same transaction.
    await entitlements.expireLapsed(now, 1000)
    const closedAt = new Date(now.getTime() + 90 * 86_400_000)
    const endSubscription = async (subscriptionId: string, status: 'EXPIRED' | 'CANCELED') => {
      const [head] = await conn.db
        .select()
        .from(financialEntitlementSourceHeads)
        .where(
          and(
            eq(financialEntitlementSourceHeads.sourceKind, 'subscription'),
            eq(financialEntitlementSourceHeads.sourceId, subscriptionId),
          ),
        )
      if (!head) throw new Error('A compra original da assinatura está ausente.')
      // Controlled provider boundary: a later original source event, never a fabricated receipt row.
      const snapshot = {
        ...head.snapshot,
        sourceVersion: head.sourceVersion + 1,
        capturedAt: closedAt.toISOString(),
        facts: {
          ...head.snapshot.facts,
          status,
          renewalStoppedAt: status === 'CANCELED' ? closedAt.toISOString() : null,
        },
      }
      const reference = {
        version: 1 as const,
        eventId: randomUUID(),
        source: snapshot.facts.source,
        consumerId: head.consumerId,
        sourceVersion: snapshot.sourceVersion,
        snapshotHash: await sha256Hex(canonicalJson(snapshot)),
      }
      await new DrizzleFinancialSourceUnitOfWork(conn.db, () => closedAt).run(
        {
          accountId: head.accountId,
          expectedConsumerId: head.consumerId,
          requested: reference,
          observation: { version: 1, reference, snapshot, observedAt: closedAt.toISOString() },
          contractHash: head.contractHash,
        },
        async (scope) => {
          const lifecycle = new RevokeEntitlementService({
            entitlements: scope.entitlements,
            clock: scope.clock,
          })
          const result = await (status === 'CANCELED'
            ? lifecycle.cancel(subscriptionId)
            : lifecycle.expire(subscriptionId))
          expect(result.affected).toBe(1)
          await scope.normalizeRights()
        },
      )
    }
    // 2) Provider expiry and 3) cancellation, after the actual paid period has ended.
    await endSubscription(subscriptions.kids, 'EXPIRED')
    await endSubscription(subscriptions.pinta, 'CANCELED')
    const statuses = await conn.sql<{ course_ref: string; status: string }[]>`
      select course_ref, status from members.entitlements where user_id in (${adult}, ${account})
      order by course_ref`
    expect(Array.from(statuses)).toEqual([
      { course_ref: 'adult-estudio-completo', status: 'expired' },
      { course_ref: 'estudio-completo', status: 'expired' },
      { course_ref: 'pinta', status: 'revoked' },
    ])

    // Ferramentas voltam a exigir licença...
    expect((await access(adult, 'adult-estudio-completo', closedAt)).communities).toEqual([])
    expect((await access(account, 'estudio-completo', closedAt)).communities).toEqual([])
    // ...e nada do que foi conquistado mudou.
    expect(await journeyRows()).toEqual(before)
    expect(await adultJourney.listGranted(adult)).toEqual(
      expect.arrayContaining(['studio', 'pinta']),
    )
    expect(await adultJourney.getReached(adult)).toBe(2)
    expect((await unlocks.listGrants(adult, 'adult'))[0]?.blocks).toEqual(['sz_a'])
  })
})
