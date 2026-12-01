import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { PurgeUserDataService } from '../../src/application/admin/purge-user-data/purge-user-data.service'
import { GrantManualEntitlementService } from '../../src/application/grant-manual-entitlement/grant-manual-entitlement.service'
import { ManageEntitlementService } from '../../src/application/manage-entitlement/manage-entitlement.service'
import type { AccessType } from '../../src/domain/entitlement/fulfillment'
import { MURAL_GIFT_ACCESS } from '../../src/domain/entitlement/mural-visitor'
import { expiresOnKey } from '../../src/domain/ports/renewal-reminder-repository.port'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAdminUnitOfWork } from '../../src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { DrizzleIndependentEntitlementGrantWriter } from '../../src/infrastructure/persistence/drizzle/independent-entitlement-grant.transaction'
import { DrizzleRenewalReminderRepository } from '../../src/infrastructure/persistence/drizzle/renewal-reminder.repository'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { FakeCatalogGateway } from '../fakes/in-memory'
import { grantProvedFinancialFixture } from '../fixtures/proved-financial-purchase'
import { grantProvedIndependentResource } from '../fixtures/proved-independent-course'
import { openKidsJourneyTestDatabase, optInKidsJourneyDatabase } from './kids-journey-database'

const url = optInKidsJourneyDatabase('ACCESS_ENDED_TEST_DATABASE_URL')
const DAY = 86_400_000,
  HOUR = 3_600_000,
  WINDOW = 72 * HOUR
const NOW = new Date()
const at = (days: number) => new Date(NOW.getTime() + days * DAY)

describe.skipIf(!url)('fim do acesso: originais e SQL canônico', () => {
  let conn: DbConnection
  let repo: DrizzleRenewalReminderRepository
  const accounts = new Set<string>()
  const courses = {
    kids: { id: randomUUID(), slug: 'cade-fixture-kids' },
    adult: { id: randomUUID(), slug: 'cade-fixture-adult' },
  }
  beforeAll(async () => {
    if (!url) throw new Error('Banco descartável não configurado')
    conn = await openKidsJourneyTestDatabase(url)
    repo = new DrizzleRenewalReminderRepository(conn.db)
    for (const audience of ['kids', 'adult'] as const) {
      const course = courses[audience]
      await conn.sql`insert into members.courses (id,slug,title,status,audience,created_at,updated_at)
        values (${course.id},${course.slug},'Curso do presente','published',${audience},now(),now())`
    }
  }, 60_000)
  afterEach(async () => {
    const purge = new PurgeUserDataService(new DrizzleUserDataPurgeRepository(conn.db))
    for (const userId of accounts) await purge.execute({ userId, profileIds: [] })
    accounts.clear()
  })
  afterAll(async () => {
    if (!conn) return
    for (const course of Object.values(courses))
      await conn.sql`delete from members.courses where id = ${course.id}`
    await conn.close()
  })
  async function clock() {
    const [row] = await conn.sql<{ at: string }[]>`select clock_timestamp() as at`
    if (!row) throw new Error('Relógio SQL indisponível')
    return new Date(Math.max(Date.now(), new Date(row.at).getTime()))
  }
  async function gift(end: Date, audience: 'kids' | 'adult' = 'kids', userId = randomUUID()) {
    accounts.add(userId)
    const sourceId = `scholarship:${randomUUID()}`,
      offerSlug = `presente-${randomUUID()}`
    const anchor = new Date(end.getTime() - 15 * DAY),
      catalog = new FakeCatalogGateway()
    catalog.set(offerSlug, {
      offerId: randomUUID(),
      offerSlug,
      advertisedAccessDays: 7,
      accessPolicy: { mode: 'fixed', durationValue: 15, durationUnit: 'days' },
      items: [
        {
          productId: randomUUID(),
          sku: 'curso',
          name: 'Curso do presente',
          kind: 'course',
          isPrimary: true,
          fulfillment: { accessType: 'course', courseRef: courses[audience].slug },
        },
        {
          productId: randomUUID(),
          sku: 'mural',
          name: 'Mural',
          kind: 'community',
          isPrimary: false,
          fulfillment: { accessType: 'community', courseRef: MURAL_GIFT_ACCESS[audience].fullRef },
        },
      ],
    })
    // Simulate the original delivery clock. No existing receipt is promoted or edited into proof.
    await new GrantManualEntitlementService({
      catalog,
      courses: new DrizzleCourseRepository(conn.db),
      entitlements: new DrizzleEntitlementRepository(conn.db),
      grantWriter: new DrizzleIndependentEntitlementGrantWriter(conn.db, () => anchor),
      newId: randomUUID,
      clock: () => anchor,
    }).execute(
      {
        mode: 'offer',
        userId,
        offerRef: offerSlug,
        sourceId,
        useOfferAccessPolicy: true,
        anchorAt: anchor,
        audience,
      },
      { kind: 'internal-command', deliveryId: randomUUID() },
    )
    const rows = await conn.sql<{ id: string; access_type: string; expires_at: string | null }[]>`
      select id::text as id, access_type, expires_at from members.entitlements
      where user_id = ${userId} and source_id = ${sourceId}`
    const course = rows.find((row) => row.access_type === 'course')
    if (!course) throw new Error('Presente original sem curso')
    return {
      userId,
      sourceId,
      courseId: course.id,
      ids: rows.filter((row) => row.expires_at !== null).map((row) => row.id),
    }
  }
  async function independent(
    userId: string,
    accessType: AccessType,
    courseRef: string | null,
    end: Date | null = null,
  ) {
    accounts.add(userId)
    return grantProvedIndependentResource(conn.db, {
      userId,
      accessType,
      courseRef,
      grantedAt: at(-10),
      expiresAt: end,
      asOf: await clock(),
    })
  }
  async function plan(
    input: {
      userId?: string
      code?: boolean
      subscription?: boolean
      audience?: 'kids' | 'adult'
      end?: Date
      stack?: boolean
    } = {},
  ) {
    const userId = input.userId ?? randomUUID(),
      audience = input.audience ?? 'kids'
    accounts.add(userId)
    const subscription = input.subscription !== false
    const offerSlug = input.code
      ? subscription
        ? 'plano-familia-codigo-mensal'
        : 'plano-familia-codigo-6-meses'
      : audience === 'adult'
        ? 'comunidade-dos-criadores-adulto-mensal'
        : 'comunidade-dos-criadores-mensal'
    const end = input.end ?? at(-1 / 24)
    const paidAt = subscription
      ? addUtcCalendarMonths(new Date(end.getTime() - 3 * DAY), -1)
      : addUtcCalendarMonths(end, -6)
    const paymentId = randomUUID(),
      subscriptionId = subscription ? randomUUID() : null
    const catalog = new FakeCatalogGateway()
    catalog.set(offerSlug, {
      offerId: randomUUID(),
      offerSlug,
      items: [
        {
          productId: randomUUID(),
          sku: 'chave',
          name: 'Cursos',
          kind: 'course',
          isPrimary: true,
          fulfillment: { accessType: audience === 'adult' ? 'all_courses' : 'all_kids_courses' },
        },
        {
          productId: randomUUID(),
          sku: 'pinta',
          name: 'Pinta',
          kind: 'community',
          isPrimary: false,
          fulfillment: {
            accessType: 'community',
            courseRef: audience === 'adult' ? 'adult-pinta' : 'pinta',
          },
        },
      ],
    })
    await grantProvedFinancialFixture(
      conn.db,
      {
        userId,
        paymentId,
        offerRef: offerSlug,
        grantedAt: paidAt,
        ...(subscriptionId
          ? {
              subscription: { subscriptionId, intervalMonths: 1 },
              accessPolicy: {
                mode: 'billing_cycle',
                durationValue: null,
                durationUnit: null,
              } as const,
            }
          : { accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' } as const }),
        ...(input.stack ? { stackOnActiveSameOffer: true } : {}),
      },
      catalog,
    )
    const sourceId = subscriptionId ?? paymentId
    const rows = await conn.sql<{ id: string }[]>`select id::text as id from members.entitlements
      where user_id = ${userId} and source_id = ${sourceId}`
    return { userId, sourceId, ids: rows.map((row) => row.id) }
  }

  test('presente: calendário de São Paulo, janela, curso e Mural juntos; visitante não prolonga curso', async () => {
    const soon = await gift(at(1)),
      recent = await gift(at(-2 / 24)),
      missed = await gift(at(-50 / 24))
    await gift(at(4))
    await gift(at(-80 / 24))
    const rows = await repo.listGiftLifecycleEntitlements(await clock(), WINDOW, 50)
    expect(new Set(rows.map((row) => row.id))).toEqual(
      new Set([...soon.ids, ...recent.ids, ...missed.ids]),
    )
    expect(rows.find((row) => row.id === soon.courseId)).toMatchObject({
      messageKind: 'gift_expiry_2d',
      courseTitle: 'Curso do presente',
    })
    expect(
      rows
        .filter((row) => row.userId === recent.userId)
        .every((row) => row.messageKind === 'gift_expired'),
    ).toBe(true)
    for (const row of rows)
      await repo.markAccessEndedMessageSent(
        row.id,
        expiresOnKey(row.expiresAt),
        row.messageKind,
        await clock(),
      )
    expect(await repo.listGiftLifecycleEntitlements(await clock(), WINDOW, 50)).toEqual([])
  })

  test('limite do presente conta resgates, sem separar curso e Mural; a faixa muda no fim', async () => {
    const first = await gift(at(1))
    await gift(at(1.5))
    const rows = await repo.listGiftLifecycleEntitlements(await clock(), WINDOW, 1)
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set(first.ids))
    // A crash after one marker must retry the full payload with the same group key.
    await repo.markAccessEndedMessageSent(
      first.courseId,
      expiresOnKey(at(1)),
      'gift_expiry_2d',
      await clock(),
    )
    expect(
      new Set(
        (await repo.listGiftLifecycleEntitlements(await clock(), WINDOW, 1)).map((row) => row.id),
      ),
    ).toEqual(new Set(first.ids))
    for (const row of rows)
      await repo.markAccessEndedMessageSent(
        row.id,
        expiresOnKey(row.expiresAt),
        row.messageKind,
        await clock(),
      )
    expect(
      (await repo.listGiftLifecycleEntitlements(at(1.1), WINDOW, 50))
        .filter((row) => row.userId === first.userId)
        .map((row) => row.messageKind),
    ).toEqual(['gift_expired', 'gift_expired'])
  })

  test('audiência correta e recurso exato: não enviar fim de curso já coberto só porque seu Mural acabou', async () => {
    const adult = await gift(at(1), 'adult')
    await independent(adult.userId, 'all_kids_courses', null)
    expect(
      (await repo.listGiftLifecycleEntitlements(await clock(), WINDOW, 50)).map(
        (row) => row.audience,
      ),
    ).toEqual(['adult', 'adult'])
    await independent(adult.userId, 'all_courses', null)
    expect(await repo.listGiftLifecycleEntitlements(await clock(), WINDOW, 50)).toEqual([])
    const kids = await gift(at(1))
    await independent(kids.userId, 'community', MURAL_GIFT_ACCESS.kids.fullRef)
    expect(
      (await repo.listGiftLifecycleEntitlements(await clock(), WINDOW, 50)).map((row) => row.id),
    ).toEqual([kids.courseId])
  })

  test('corte antecipado não gera aviso de fim do curso, mesmo que o Mural continue vigente', async () => {
    const item = await gift(at(1))
    await new ManageEntitlementService(
      new DrizzleEntitlementAdminUnitOfWork(conn.db),
      new DrizzleEntitlementRepository(conn.db),
    ).execute({ id: item.courseId, action: 'revoke', actorId: randomUUID() })
    expect(await repo.listGiftLifecycleEntitlements(await clock(), WINDOW, 50)).toEqual([])
  })

  test('assinatura: fim natural inclui carência e independe do sweep; updated_at recente não revive fim antigo', async () => {
    const kids = await plan(),
      adult = await plan({ audience: 'adult' })
    await plan({ end: at(-80 / 24) })
    const rows = await repo.listEndedCommunitySubscriptions(await clock(), WINDOW, 50)
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set([...kids.ids, ...adult.ids]))
    expect(
      rows.filter((row) => row.userId === adult.userId).every((row) => row.audience === 'adult'),
    ).toBe(true)
    expect(
      new Set(
        (await repo.listEndedCommunitySubscriptions(await clock(), WINDOW, 1)).map(
          (row) => row.subscriptionId,
        ),
      ).size,
    ).toBe(1)
    for (const row of rows)
      await repo.markAccessEndedMessageSent(
        row.id,
        expiresOnKey(row.endedAt),
        'subscription_ended',
        await clock(),
      )
    expect(await repo.listEndedCommunitySubscriptions(await clock(), WINDOW, 50)).toEqual([])
  })

  test('assinatura: acesso de outra audiência não suprime; parte ainda coberta impede mensagem de perda total', async () => {
    const item = await plan({ audience: 'adult' })
    await independent(item.userId, 'all_kids_courses', null)
    expect(
      new Set(
        (await repo.listEndedCommunitySubscriptions(await clock(), WINDOW, 50)).map(
          (row) => row.id,
        ),
      ),
    ).toEqual(new Set(item.ids))
    await independent(item.userId, 'community', 'adult-pinta')
    expect(await repo.listEndedCommunitySubscriptions(await clock(), WINDOW, 50)).toEqual([])
  })

  test('plano pelo código: mensal e seis meses terminam por origem; nenhuma oferta alheia entra', async () => {
    const monthly = await plan({ code: true }),
      fixed = await plan({ code: true, subscription: false })
    await plan({ code: true, end: at(-80 / 24) })
    await plan()
    const rows = await repo.listEndedCodePlans(await clock(), WINDOW, 50)
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set([...monthly.ids, ...fixed.ids]))
    expect(
      rows
        .filter((row) => row.userId === monthly.userId)
        .every((row) => row.messageKind === 'code_plan_subscription_ended'),
    ).toBe(true)
    expect(
      rows
        .filter((row) => row.userId === fixed.userId)
        .every((row) => row.messageKind === 'code_plan_ended'),
    ).toBe(true)
    expect(
      new Set((await repo.listEndedCodePlans(await clock(), WINDOW, 1)).map((row) => row.groupId))
        .size,
    ).toBe(1)
    for (const row of rows)
      await repo.markAccessEndedMessageSent(
        row.id,
        expiresOnKey(row.endedAt),
        row.messageKind,
        await clock(),
      )
    expect(await repo.listEndedCodePlans(await clock(), WINDOW, 50)).toEqual([])
  })

  test('plano renovado ou com outra chave atual não recebe fim; cortesia escolar não vira assinatura', async () => {
    const item = await plan({ code: true, subscription: false })
    await plan({ code: true, subscription: false, userId: item.userId, end: at(170), stack: true })
    const other = await plan({ code: true })
    await independent(other.userId, 'all_kids_courses', null)
    await independent(randomUUID(), 'all_kids_courses', null, at(-1))
    expect(await repo.listEndedCodePlans(await clock(), WINDOW, 50)).toEqual([])
  })

  test('dias extras: promessa original, ambos os públicos, uma vez por matrícula e sem renovação já coberta', async () => {
    const kids = await gift(at(7)),
      adult = await gift(at(7.5), 'adult')
    await gift(at(3))
    await gift(at(12))
    const rows = await repo.listBonusDaysEntitlements(await clock(), WINDOW, 50)
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set([kids.courseId, adult.courseId]))
    expect(rows.find((row) => row.id === kids.courseId)).toMatchObject({
      audience: 'kids',
      extraDays: 8,
      courseTitle: 'Curso do presente',
    })
    expect(rows.find((row) => row.id === adult.courseId)).toMatchObject({
      audience: 'adult',
      extraDays: 8,
    })
    await independent(kids.userId, 'course', courses.kids.slug)
    expect(
      (await repo.listBonusDaysEntitlements(await clock(), WINDOW, 50)).map((row) => row.id),
    ).toEqual([adult.courseId])
    await repo.markAccessEndedMessageSent(
      adult.courseId,
      expiresOnKey(at(7.5)),
      'gift_bonus_days',
      await clock(),
    )
    expect(await repo.listBonusDaysEntitlements(await clock(), WINDOW, 50)).toEqual([])
  })

  test('extensão administrativa mantém o fim divulgado original ao calcular os dias extras', async () => {
    const item = await gift(at(7))
    await new ManageEntitlementService(
      new DrizzleEntitlementAdminUnitOfWork(conn.db),
      new DrizzleEntitlementRepository(conn.db),
    ).execute({ id: item.courseId, action: 'extend', expiresAt: at(10), actorId: randomUUID() })
    const rows = await repo.listBonusDaysEntitlements(await clock(), WINDOW, 50)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ id: item.courseId, extraDays: 11, expiresAt: at(10) })
  })

  test('recibos legados ativos ou vencidos não viram mensagens pela aparência do snapshot', async () => {
    for (const kind of ['gift', 'subscription', 'code'] as const) {
      const userId = randomUUID()
      accounts.add(userId)
      const sourceKind =
        kind === 'gift' ? 'manual' : kind === 'subscription' ? 'subscription' : 'payment'
      const sourceId = kind === 'gift' ? `scholarship:${randomUUID()}` : randomUUID()
      const offerSlug =
        kind === 'subscription'
          ? 'comunidade-dos-criadores-mensal'
          : kind === 'code'
            ? 'plano-familia-codigo-6-meses'
            : 'presente'
      await conn.sql`insert into members.entitlements
        (id,user_id,product_id,product_kind,access_type,course_ref,snapshot,status,source_kind,source_id,
          subscription_id,granted_at,expires_at,idempotency_key,created_at,updated_at)
        values (${randomUUID()},${userId},${randomUUID()},'course','course',${courses.kids.slug},
          ${JSON.stringify({ offerSlug, accessPolicy: { mode: 'fixed', durationValue: 15, durationUnit: 'days' } })}::jsonb,
          'expired',${sourceKind},${sourceId},${kind === 'subscription' ? sourceId : null},${at(-16).toISOString()},
          ${at(-1).toISOString()},${randomUUID()},now(),now())`
    }
    expect(await repo.listGiftLifecycleEntitlements(await clock(), WINDOW, 50)).toEqual([])
    expect(await repo.listEndedCommunitySubscriptions(await clock(), WINDOW, 50)).toEqual([])
    expect(await repo.listEndedCodePlans(await clock(), WINDOW, 50)).toEqual([])
  })

  test('dias extras antigos: apenas original comprovado sem data gravada usa cálculo; dados inválidos não derrubam o job', async () => {
    const userId = randomUUID()
    accounts.add(userId)
    const base = {
      userId,
      accessType: 'course' as const,
      grantedAt: at(-8),
      expiresAt: at(7),
      asOf: await clock(),
    }
    const original = await grantProvedIndependentResource(conn.db, {
      ...base,
      courseRef: 'bonus-legado-original',
      sourceId: `scholarship:${randomUUID()}`,
      commercial: {
        accessPolicy: { mode: 'fixed', durationValue: 15, durationUnit: 'days' },
        advertisedAccessDays: 7,
      },
    })
    await grantProvedIndependentResource(conn.db, {
      ...base,
      courseRef: 'bonus-data-invalida',
      commercial: {
        accessPolicy: { mode: 'fixed', durationValue: 15, durationUnit: 'days' },
        advertisedAccessDays: 7,
        advertisedEndsAt: '2026-99-99T15:00:00Z',
      },
    })
    await grantProvedIndependentResource(conn.db, {
      ...base,
      courseRef: 'bonus-duracao-impossivel',
      commercial: {
        accessPolicy: { mode: 'fixed', durationValue: 2_000_000_000, durationUnit: 'days' },
        advertisedAccessDays: 7,
      },
    })
    const rows = await repo.listBonusDaysEntitlements(await clock(), WINDOW, 50)
    expect(rows.map((row) => row.id)).toEqual([original.id])
    expect(rows[0]?.extraDays).toBe(8)
  })
})
