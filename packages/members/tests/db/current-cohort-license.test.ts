/** PostgreSQL real; apenas a testemunha temporal dos predicados V1, sem ranking calculado. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CODE_PLAN_PRODUCT_SKU, INSTITUTION_SOURCE_PREFIX } from '@sistemazero/core/family-tier'
import { sql } from 'drizzle-orm'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { readCohortLicenseSupportOn } from '../../src/infrastructure/persistence/drizzle/gamification-cohort-license.sql'
import { FakeCatalogGateway } from '../fakes/in-memory'
import { grantProvedFinancialFixture } from '../fixtures/proved-financial-purchase'
import { grantProvedIndependentResource } from '../fixtures/proved-independent-course'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const now = new Date('2026-12-03T12:00:00.000Z')
describe.skipIf(!accessRightsDatabaseUrl)('testemunha V1 suficiente da coorte — SQL real', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const db = () => database.connection.db
  const courseId = randomUUID(),
    courseSlug = `cohort-witness-${courseId}`
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    await db().execute(
      sql`insert into members.courses(id,slug,title,status,audience,created_at,updated_at) values(${courseId}::uuid,${courseSlug},'Curso sintético','published','kids',${now.toISOString()}::timestamptz,${now.toISOString()}::timestamptz)`,
    )
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  async function grant(
    accountId: string,
    input: {
      expiresAt: Date | null
      accessType?: 'course' | 'all_kids_courses' | 'community'
      courseRef?: string
      sourceId?: string
      sku?: unknown
    },
  ) {
    if (input.sku === undefined || typeof input.sku === 'string') {
      return grantProvedIndependentResource(db(), {
        userId: accountId,
        courseRef: input.courseRef ?? courseSlug,
        accessType: input.accessType,
        sourceId: input.sourceId,
        sku: input.sku,
        grantedAt: new Date(now.getTime() - 1000),
        asOf: now,
        expiresAt: input.expiresAt,
      })
    }
    // A corrupt historical row is deliberately unregistered and cannot prove a current license.
    const id = randomUUID(),
      snapshot = { name: 'Fixture', ...(input.sku === undefined ? {} : { sku: input.sku }) }
    await db().execute(sql`insert into members.entitlements(id,user_id,product_id,product_kind,access_type,course_ref,snapshot,status,source_kind,source_id,granted_at,expires_at,idempotency_key,created_at,updated_at)
      values(${id}::uuid,${accountId}::uuid,${randomUUID()}::uuid,'course',${input.accessType ?? 'course'},${input.courseRef ?? courseSlug},${JSON.stringify(snapshot)}::jsonb,'active','manual',${input.sourceId ?? id},${now.toISOString()}::timestamptz,${input.expiresAt?.toISOString() ?? null}::timestamptz,${id},${now.toISOString()}::timestamptz,${now.toISOString()}::timestamptz)`)
  }
  test('fonte indefinida suficiente evita encurtar por compra irrelevante que vence antes', async () => {
    const account = randomUUID()
    await grant(account, { expiresAt: new Date(now.getTime() + 10) })
    await grant(account, { expiresAt: null })
    expect(await readCohortLicenseSupportOn(db(), [account], 'kids', now)).toEqual([
      { accountId: account, audienceUntil: null, fullPlanUntil: null },
    ])
  })
  test('entre fontes suficientes escolhe maior vigência, sem transformar matrícula expirada em witness', async () => {
    const account = randomUUID(),
      later = new Date(now.getTime() + 1000)
    await grant(account, { expiresAt: new Date(now.getTime() - 1) })
    await grant(account, { expiresAt: new Date(now.getTime() + 10) })
    await grant(account, { expiresAt: later })
    expect(await readCohortLicenseSupportOn(db(), [account], 'kids', now)).toEqual([
      {
        accountId: account,
        audienceUntil: later.toISOString(),
        fullPlanUntil: later.toISOString(),
      },
    ])
  })
  test('testemunhas de audiência e degrau são conjunção, sem renovar pela fonte mais longa', async () => {
    const account = randomUUID(),
      audienceUntil = new Date(now.getTime() + 100),
      fullPlanUntil = new Date(now.getTime() + 800)
    await grant(account, {
      expiresAt: audienceUntil,
      sourceId: `${INSTITUTION_SOURCE_PREFIX}${randomUUID()}`,
    })
    await grant(account, {
      expiresAt: fullPlanUntil,
      accessType: 'community',
      courseRef: 'clube-adulto-nao-da-audiencia',
    })
    expect(await readCohortLicenseSupportOn(db(), [account], 'kids', now)).toEqual([
      {
        accountId: account,
        audienceUntil: audienceUntil.toISOString(),
        fullPlanUntil: fullPlanUntil.toISOString(),
      },
    ])
  })
  test('somente instituição ou código continua fora, neutralidade e tipo de snapshot preservam V1', async () => {
    const institution = randomUUID(),
      code = randomUUID(),
      nonText = randomUUID()
    await grant(institution, {
      expiresAt: null,
      sourceId: `${INSTITUTION_SOURCE_PREFIX}${randomUUID()}`,
    })
    await grant(code, { expiresAt: null, sku: CODE_PLAN_PRODUCT_SKU })
    await grant(nonText, { expiresAt: null, sku: { invalid: true } })
    expect(await readCohortLicenseSupportOn(db(), [institution, code], 'kids', now)).toEqual([])
    expect(await readCohortLicenseSupportOn(db(), [nonText], 'kids', now)).toEqual([])
  })
  test('renewed subscription cohort uses the proved current period rather than the first receipt deadline', async () => {
    const accountId = randomUUID(),
      offerSlug = `renewal-${randomUUID()}`,
      subscriptionId = randomUUID(),
      firstPaymentId = randomUUID(),
      catalog = new FakeCatalogGateway()
    catalog.offers.set(offerSlug, {
      offerId: randomUUID(),
      offerSlug,
      items: [
        {
          productId: randomUUID(),
          sku: 'renewed-course',
          name: 'Curso',
          kind: 'course',
          isPrimary: true,
          fulfillment: { accessType: 'course', courseRef: courseSlug },
        },
      ],
    })
    await grantProvedFinancialFixture(
      db(),
      {
        userId: accountId,
        paymentId: firstPaymentId,
        offerRef: offerSlug,
        grantedAt: new Date('2026-10-03T12:00:00.000Z'),
        subscription: { subscriptionId, intervalMonths: 1 },
      },
      catalog,
      {
        additionalCaptures: [
          {
            paymentId: randomUUID(),
            providerPaymentId: `native-renewal-${randomUUID()}`,
            state: 'PAID',
            amountInCents: '9700',
            currency: 'BRL',
            paidAt: now.toISOString(),
            refundedAt: null,
            ledgerConfirmed: true,
            billingPeriod: { startsAt: now.toISOString(), endsAt: '2027-01-03T12:00:00.000Z' },
          },
        ],
      },
    )
    const checkedAt = new Date(),
      repository = new DrizzleEntitlementRepository(db()),
      originals = await repository.listByUserId(accountId),
      current = await repository.listActiveByUser(accountId, checkedAt)
    expect(originals[0]?.expiresAt?.getTime()).toBeLessThan(now.getTime())
    expect(current[0]?.resolution).toMatchObject({
      status: 'active',
      window: { endsAt: '2027-01-06T12:00:00.000Z' },
    })
    expect(await readCohortLicenseSupportOn(db(), [accountId], 'kids', checkedAt)).toEqual([
      {
        accountId,
        audienceUntil: '2027-01-06T12:00:00.000Z',
        fullPlanUntil: '2027-01-06T12:00:00.000Z',
      },
    ])
  })
  test('a mesma licença não autoriza outra audiência nem outra conta C', async () => {
    const account = randomUUID()
    await grant(account, { expiresAt: null })
    expect(await readCohortLicenseSupportOn(db(), [account], 'adult', now)).toEqual([])
    expect(await readCohortLicenseSupportOn(db(), [randomUUID()], 'kids', now)).toEqual([])
  })
})
