import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { PurgeUserDataService } from '../../src/application/admin/purge-user-data/purge-user-data.service'
import { ManageEntitlementService } from '../../src/application/manage-entitlement/manage-entitlement.service'
import type { AccessType } from '../../src/domain/entitlement/fulfillment'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAdminUnitOfWork } from '../../src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { DrizzleRenewalReminderRepository } from '../../src/infrastructure/persistence/drizzle/renewal-reminder.repository'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { FakeCatalogGateway } from '../fakes/in-memory'
import { grantProvedFinancialFixture } from '../fixtures/proved-financial-purchase'
import { grantProvedIndependentResource } from '../fixtures/proved-independent-course'
import { openKidsJourneyTestDatabase, optInKidsJourneyDatabase } from './kids-journey-database'

const url = optInKidsJourneyDatabase('RENEWAL_REMINDERS_TEST_DATABASE_URL')
const DAY = 86_400_000
const NOW = new Date()
const at = (days: number) => new Date(NOW.getTime() + days * DAY)

describe.skipIf(!url)('renovação: originais e continuidade no Postgres real', () => {
  let conn: DbConnection
  let repo: DrizzleRenewalReminderRepository
  const accounts = new Set<string>()
  const courseIds = new Set<string>()
  beforeAll(async () => {
    if (!url) throw new Error('Banco descartável não configurado')
    conn = await openKidsJourneyTestDatabase(url)
    repo = new DrizzleRenewalReminderRepository(conn.db)
    for (const [slug, audience] of [
      ['desafio-primeiro-jogo', 'kids'],
      ['desafio-primeiro-jogo-adulto', 'adult'],
    ] as const) {
      const id = randomUUID()
      await conn.sql`insert into members.courses (id,slug,title,status,audience,created_at,updated_at)
        values (${id},${slug},'Desafio','published',${audience},now(),now())`
      courseIds.add(id)
    }
  }, 60_000)
  afterEach(async () => {
    const purge = new PurgeUserDataService(new DrizzleUserDataPurgeRepository(conn.db))
    for (const userId of accounts) await purge.execute({ userId, profileIds: [] })
    accounts.clear()
  })
  afterAll(async () => {
    if (!conn) return
    for (const id of courseIds) await conn.sql`delete from members.courses where id = ${id}`
    await conn.close()
  })
  async function clock() {
    const [row] = await conn.sql<{ at: string }[]>`select clock_timestamp() as at`
    if (!row) throw new Error('Relógio SQL indisponível')
    return new Date(Math.max(Date.now(), new Date(row.at).getTime()))
  }
  async function purchase(
    input: {
      userId?: string
      courseRef?: string
      accessType?: AccessType
      offerSlug?: string
      paidAt?: Date
      days?: number
      months?: number
      items?: number
      stack?: boolean
    } = {},
  ) {
    const userId = input.userId ?? randomUUID()
    accounts.add(userId)
    const offerSlug = input.offerSlug ?? `oficina-${randomUUID()}`
    const paymentId = randomUUID(),
      catalog = new FakeCatalogGateway()
    catalog.set(offerSlug, {
      offerId: randomUUID(),
      offerSlug,
      items: Array.from({ length: input.items ?? 1 }, (_, index) => ({
        productId: randomUUID(),
        sku: `curso-${index}`,
        name: 'Oficina',
        kind: 'course' as const,
        isPrimary: index === 0,
        fulfillment: {
          accessType: input.accessType ?? 'course',
          ...((input.accessType ?? 'course') === 'course'
            ? { courseRef: input.courseRef ?? `oficina-${index}` }
            : {}),
        },
      })),
    })
    await grantProvedFinancialFixture(
      conn.db,
      {
        userId,
        paymentId,
        offerRef: offerSlug,
        grantedAt: input.paidAt ?? at(-25),
        accessPolicy: input.months
          ? { mode: 'fixed', durationValue: input.months, durationUnit: 'months' }
          : { mode: 'fixed', durationValue: input.days ?? 30, durationUnit: 'days' },
        ...(input.stack ? { stackOnActiveSameOffer: true } : {}),
      },
      catalog,
    )
    const rows = await conn.sql<{ id: string; expires_at: string }[]>`
      select id::text as id, expires_at from members.entitlements
      where user_id = ${userId} and source_id = ${paymentId} order by id`
    const first = rows[0]
    if (!first) throw new Error('Compra original sem matrícula')
    return {
      userId,
      offerSlug,
      ids: rows.map((row) => row.id),
      id: first.id,
      end: new Date(first.expires_at),
    }
  }
  async function independent(
    userId: string,
    accessType: AccessType,
    courseRef: string | null,
    startsAt = at(-1),
    endsAt: Date | null = null,
  ) {
    accounts.add(userId)
    return grantProvedIndependentResource(conn.db, {
      userId,
      accessType,
      courseRef,
      grantedAt: startsAt,
      expiresAt: endsAt,
      asOf: await clock(),
    })
  }
  const challenge = (adult = false) => ({
    courseRef: adult ? 'desafio-primeiro-jogo-adulto' : 'desafio-primeiro-jogo',
    offerSlug: adult ? 'desafio-primeiro-jogo-adulto-30-dias' : 'desafio-primeiro-jogo-30-dias',
  })

  test('lote conta compras sem separar combo; dedupe só do vencimento enviado', async () => {
    const first = await purchase({ items: 3 })
    await purchase({ paidAt: at(-24) })
    const rows = await repo.listExpiringTermEntitlements(await clock(), at(7), 1, await clock())
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set(first.ids))
    // Marking only one item after delivery must not change the next payload.
    const marked = rows[0]
    if (!marked) throw new Error('Combo sem itens')
    await repo.markReminded(marked.id, marked.expiresAt.toISOString().slice(0, 10), await clock())
    expect(
      new Set(
        (await repo.listExpiringTermEntitlements(await clock(), at(7), 1, await clock())).map(
          (row) => row.id,
        ),
      ),
    ).toEqual(new Set(first.ids))
    for (const row of rows)
      await repo.markReminded(row.id, row.expiresAt.toISOString().slice(0, 10), await clock())
    const remaining = await repo.listExpiringTermEntitlements(
      await clock(),
      at(7),
      1,
      await clock(),
    )
    expect(remaining).toHaveLength(1)
    expect(remaining[0]?.userId).not.toBe(first.userId)
  })

  test('recibo legado não ocupa lote; incerteza no mesmo recurso impede afirmar seu fim', async () => {
    const valid = await purchase(),
      unknownAccount = randomUUID()
    accounts.add(unknownAccount)
    const insert = (userId: string, courseRef: string) => conn.sql`insert into members.entitlements
      (id,user_id,product_id,product_kind,access_type,course_ref,snapshot,status,source_kind,source_id,
        granted_at,expires_at,idempotency_key,created_at,updated_at)
      values (${randomUUID()},${userId},${randomUUID()},'course','course',${courseRef},
        '{"offerSlug":"legado"}'::jsonb,'active','payment',${randomUUID()},${at(-25).toISOString()},
        ${at(4).toISOString()},${randomUUID()},now(),now())`
    await insert(unknownAccount, 'curso-legado')
    expect(
      (await repo.listExpiringTermEntitlements(await clock(), at(7), 1, await clock())).map(
        (row) => row.id,
      ),
    ).toEqual(valid.ids)
    await insert(valid.userId, 'oficina-0')
    expect(
      await repo.listExpiringTermEntitlements(await clock(), at(7), 10, await clock()),
    ).toEqual([])
  })

  test('três períodos pagos: só o fim final é renovável, com relógio de prova explícito', async () => {
    const first = await purchase({ months: 6, paidAt: at(-1), offerSlug: 'renovacao-encadeada' })
    await purchase({
      userId: first.userId,
      months: 6,
      paidAt: at(-1),
      offerSlug: first.offerSlug,
      stack: true,
    })
    const last = await purchase({
      userId: first.userId,
      months: 6,
      paidAt: at(-1),
      offerSlug: first.offerSlug,
      stack: true,
    })
    const proofAt = await clock()
    expect(
      await repo.listExpiringTermEntitlements(
        new Date(first.end.getTime() - DAY),
        first.end,
        10,
        proofAt,
      ),
    ).toEqual([])
    expect(
      (
        await repo.listExpiringTermEntitlements(
          new Date(last.end.getTime() - DAY),
          last.end,
          10,
          proofAt,
        )
      ).map((row) => row.id),
    ).toEqual(last.ids)
  })

  test('visitante permanente do Mural e outro curso não prolongam o curso que vence', async () => {
    const item = await purchase()
    await independent(item.userId, 'community', 'mural-visitante')
    await independent(item.userId, 'course', 'outro-curso')
    expect(
      (await repo.listExpiringTermEntitlements(await clock(), at(7), 10, await clock())).map(
        (row) => row.id,
      ),
    ).toEqual(item.ids)
    await independent(item.userId, 'course', 'oficina-0', at(-1), at(60))
    expect(
      await repo.listExpiringTermEntitlements(await clock(), at(7), 10, await clock()),
    ).toEqual([])
  })

  test('reserva futura separada por corte não atravessa a lacuna nem oculta o fim atual', async () => {
    const first = await purchase({ offerSlug: 'renovacao-com-lacuna' })
    const middle = await purchase({ userId: first.userId, offerSlug: first.offerSlug, stack: true })
    const last = await purchase({ userId: first.userId, offerSlug: first.offerSlug, stack: true })
    await new ManageEntitlementService(
      new DrizzleEntitlementAdminUnitOfWork(conn.db),
      new DrizzleEntitlementRepository(conn.db),
    ).execute({ id: middle.id, action: 'revoke', actorId: randomUUID() })
    expect(last.end.getTime()).toBeGreaterThan(first.end.getTime())
    expect(
      (await repo.listExpiringTermEntitlements(await clock(), at(7), 10, await clock())).map(
        (row) => row.id,
      ),
    ).toEqual(first.ids)
  })

  test.each([
    'days',
    'months',
  ] as const)('Desafio %s tem faixas próprias e dedupe por faixa', async (unit) => {
    const item = await purchase({ ...challenge(), ...(unit === 'months' ? { months: 1 } : {}) })
    const initial = await clock()
    expect(await repo.listExpiringTermEntitlements(initial, at(7), 10, initial)).toEqual([])
    expect(
      (await repo.listFixedAccessLifecycleEntitlements(initial, 10)).map((row) => [
        row.id,
        row.messageKind,
      ]),
    ).toEqual([[item.id, 'expiry_7d']])
    await repo.markLifecycleMessageSent(
      item.id,
      item.end.toISOString().slice(0, 10),
      'expiry_7d',
      initial,
    )
    expect(await repo.listFixedAccessLifecycleEntitlements(initial, 10)).toEqual([])
    expect(
      (
        await repo.listFixedAccessLifecycleEntitlements(new Date(item.end.getTime() - 2 * DAY), 10)
      ).map((row) => row.messageKind),
    ).toEqual(['expiry_3d'])
  })

  test('Desafio adulto: chave da audiência; vitalício não recebe cadência', async () => {
    const item = await purchase({ ...challenge(true) })
    await independent(item.userId, 'all_kids_courses', null)
    expect(
      (await repo.listFixedAccessLifecycleEntitlements(await clock(), 10)).map((row) => row.id),
    ).toEqual(item.ids)
    await independent(item.userId, 'all_courses', null)
    expect(await repo.listFixedAccessLifecycleEntitlements(await clock(), 10)).toEqual([])
    await independent(randomUUID(), 'course', challenge().courseRef)
    expect(await repo.listFixedAccessLifecycleEntitlements(await clock(), 10)).toEqual([])
  })

  test('fim natural é elegível; corte antecipado não vira vencimento; novo acesso atual suprime fim antigo', async () => {
    const expired = await purchase({ ...challenge(), paidAt: at(-31) })
    const cut = await purchase({ ...challenge() })
    await new ManageEntitlementService(
      new DrizzleEntitlementAdminUnitOfWork(conn.db),
      new DrizzleEntitlementRepository(conn.db),
    ).execute({ id: cut.id, action: 'revoke', actorId: randomUUID() })
    expect(
      (await repo.listFixedAccessLifecycleEntitlements(await clock(), 10)).map((row) => [
        row.id,
        row.messageKind,
      ]),
    ).toEqual([[expired.id, 'expired']])
    await independent(expired.userId, 'course', challenge().courseRef, at(-0.5), at(10))
    expect(await repo.listFixedAccessLifecycleEntitlements(await clock(), 10)).toEqual([])
  })

  test('dois recibos com o mesmo fim elegem um representante sem se anularem', async () => {
    const first = await purchase({ ...challenge(), stack: false })
    const second = await purchase({ ...challenge(), userId: first.userId, stack: false })
    const rows = await repo.listFixedAccessLifecycleEntitlements(await clock(), 10)
    expect(rows).toHaveLength(1)
    const representative = rows[0]
    if (!representative) throw new Error('Faltou o representante do vencimento')
    expect([first.id, second.id]).toContain(representative.id)
  })
})
