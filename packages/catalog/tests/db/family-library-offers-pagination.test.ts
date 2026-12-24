import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  ActivityLibraryCommercialAnswerSchema,
  ActivityLibraryCommercialQuerySchema,
} from '@sistemazero/core/activity-library'
import { CommercialTermsSchema } from '@sistemazero/core/family-commerce'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createAccountLibrary } from '../../../funnel/src/server/family-order/account-library'
import { syntheticFamilyAccountAuthority } from '../../../funnel/tests/fixtures/family-account-authority'
import { FamilyPricingService } from '../../src/application/family-pricing/family-pricing.service'
import { FamilyPriceRevisionSchema } from '../../src/domain/pricing/family-price-revision'
import { buildFamilyLibraryPriceDrafts } from '../../src/domain/pricing/pricing-table'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyPricingRepository } from '../../src/infrastructure/persistence/drizzle/family-pricing.repository'
import {
  familyPriceHeads,
  familyPriceRevisions,
  familyPricingQuotes,
  offers,
  products,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { libraryIdentityFixture } from '../support/family-library-fixture'

const configured = process.env.FAMILY_PRICING_TEST_DATABASE_URL
if (process.env.FAMILY_PRICING_TEST_REQUIRED === '1' && !configured)
  throw new Error('FAMILY_PRICING_TEST_DATABASE_URL obrigatÃ³ria.')

/** Real Catalog PG/read service. Published fixture rows use canonical price drafts, no provider/charge. */
describe.skipIf(!configured)('dynamic standalone library offer pages', () => {
  let connection: ReturnType<typeof createDbConnection>
  let admin: ReturnType<typeof postgres>
  let service: FamilyPricingService
  const name = `library_offer_pages_${randomUUID().replaceAll('-', '')}`
  const now = new Date('2026-12-05T12:00:00.000Z')
  const libraries = Array.from({ length: 103 }, (_, index) =>
    libraryIdentityFixture(
      `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      `library_${index + 1}`,
      `Biblioteca ${index + 1}`,
    ),
  )
  const terms = CommercialTermsSchema.parse({
    version: 'terms-fixture-v1',
    sha256: 'a'.repeat(64),
    documentUrl: 'https://terms.example.invalid/library',
  })
  let created = false
  const productIds = new Map<string, string>()
  const accountId = randomUUID(),
    familyId = randomUUID()
  beforeAll(async () => {
    if (!configured) throw new Error('URL absent')
    const url = new URL(configured)
    if (
      !['127.0.0.1', 'localhost'].includes(url.hostname) ||
      !['/fase1_auth', '/sistemazero'].includes(url.pathname)
    )
      throw new Error('A disposable identified local PG base is required')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    await admin.unsafe(`create database "${name}"`)
    created = true
    url.pathname = `/${name}`
    connection = createDbConnection(url.toString(), { max: 5 })
    const migrations = {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'catalog_migrations',
      migrationsSchema: 'drizzle',
    }
    await migrate(connection.db, migrations)
    await migrate(connection.db, migrations)
    const repository = new DrizzleFamilyPricingRepository(connection.db, {
      librarySales: 'legacy',
      newId: randomUUID,
      quoteTtlSeconds: 900,
      checkoutTermsVersion: 'checkout-fixture-v1',
      // Current commercial-directory facts are a declared double. Catalog quote/PG is real.
      libraryDirectory: {
        async read(input) {
          const request = ActivityLibraryCommercialQuerySchema.parse(input)
          const answer = ActivityLibraryCommercialAnswerSchema.parse({
            request,
            checkedAt: now.toISOString(),
            validUntil: new Date(now.getTime() + 2000).toISOString(),
            entries: request.values.map((lookupKey) => {
              const library =
                libraries.find(
                  (item) => (request.by === 'id' ? item.libraryId : item.slug) === lookupKey,
                ) ?? null
              return { lookupKey, library, sellable: library !== null }
            }),
          })
          return { answer, deadline: now.getTime() + 2000, assertCurrent: () => now.getTime() }
        },
      },
    })
    service = new FamilyPricingService(repository, () => now, true)
    const productRows: (typeof products.$inferInsert)[] = []
    const offerRows: (typeof offers.$inferInsert)[] = []
    const revisionRows: (typeof familyPriceRevisions.$inferInsert)[] = []
    const headRows: (typeof familyPriceHeads.$inferInsert)[] = []
    for (const library of libraries) {
      const productId = randomUUID()
      productIds.set(library.libraryId, productId)
      productRows.push({
        id: productId,
        audience: 'kids',
        sku: productId,
        slug: productId,
        name: library.title,
        status: 'active',
        metadata: { familyLibrary: library },
        createdAt: now,
        updatedAt: now,
      })
      for (const draft of buildFamilyLibraryPriceDrafts(library, {
        scheduleIdForCode: () => randomUUID(),
        version: 1,
        validFrom: now.toISOString(),
      })) {
        const offerId = randomUUID(),
          revisionId = randomUUID(),
          price = draft.schedule.bands[0]?.unitPriceCents
        if (price === undefined) throw new Error('Canonical draft has no price')
        offerRows.push({
          id: offerId,
          productId,
          code: draft.code,
          slug: offerId,
          name: library.title,
          status: 'active',
          priceCents: price,
          pricingMode: draft.pricingMode,
          billingIntervalMonths: draft.billingIntervalMonths,
          accessMode: draft.accessPolicy.mode,
          accessDurationValue:
            draft.accessPolicy.mode === 'fixed' ? draft.accessPolicy.months : null,
          accessDurationUnit: draft.accessPolicy.mode === 'fixed' ? 'months' : null,
          installmentsMax: 1,
          trialDays: null,
          guaranteeDays: 7,
          content: {
            commerceModel: 'family_v2',
            checkoutTerms: { version: terms.version, url: terms.documentUrl },
          },
          createdAt: now,
          updatedAt: now,
        })
        const document = FamilyPriceRevisionSchema.parse({
          id: revisionId,
          offerId,
          productId,
          description: library.title,
          revision: 1,
          draft,
          terms,
          guaranteeDays: 7,
          createdAt: now.toISOString(),
          createdBy: randomUUID(),
        })
        revisionRows.push({
          id: revisionId,
          offerId,
          productId,
          revision: 1,
          document,
          state: 'published',
          requestHash: 'b'.repeat(64),
          createdAt: now,
        })
        headRows.push({ offerId, revisionId })
      }
    }
    await connection.db.insert(products).values(productRows)
    await connection.db.insert(offers).values(offerRows)
    await connection.db.insert(familyPriceRevisions).values(revisionRows)
    await connection.db.insert(familyPriceHeads).values(headRows)
  }, 60_000)
  afterAll(async () => {
    try {
      await connection?.close()
      if (created) await admin.unsafe(`drop database "${name}"`)
    } finally {
      await admin?.end({ timeout: 2 })
    }
  }, 30_000)

  test('library 101+ and both purchase conditions remain reachable without fetch-all or raised cap', async () => {
    const collected = new Map<string, { mensal: unknown; anual: unknown }>()
    let after: unknown
    for (let page = 0; page < 10; page++) {
      const result = await service.libraryOffers({
        limit: 50,
        ...(after ? { after: JSON.stringify(after) } : {}),
      })
      for (const item of result.items) collected.set(item.libraryId, item)
      if (!result.hasMore) break
      expect(result.items.length <= 50).toBe(true)
      after = result.nextCursor
    }
    expect(collected.size).toBe(103)
    const target = libraries[102]
    if (!target) throw new Error('103rd fixture missing')
    const item = collected.get(target.libraryId)
    expect(item?.mensal !== null && item?.mensal !== undefined).toBe(true)
    expect(item?.anual !== null && item?.anual !== undefined).toBe(true)
  })

  test('query scope is correlated and invalid continuation never becomes an empty catalogue', async () => {
    const first = await service.libraryOffers({ limit: 1, q: 'biblioteca' })
    expect(first.hasMore).toBe(true)
    expect(first.items).toHaveLength(1)
    await expect(
      service.libraryOffers({
        limit: 1,
        q: 'biblioteca 103',
        after: JSON.stringify(first.nextCursor),
      }),
    ).rejects.toThrow('busca')
    await expect(service.libraryOffers({ limit: 1, after: 'not-json' })).rejects.toThrow('busca')
    const filtered = await service.libraryOffers({ limit: 1, q: 'Biblioteca 103' })
    expect(filtered.items.map((item) => item.libraryId)).toEqual([
      '00000000-0000-4000-8000-000000000103',
    ])
    expect(filtered.hasMore).toBe(false)
  })

  test('sellable filtering precedes the page cut and listing/lookup have no quote side effect', async () => {
    const before = await connection.db
      .select({ count: sql<number>`count(*)::int` })
      .from(familyPricingQuotes)
    const expired = Array.from(productIds.values()).slice(0, 100)
    await connection.db
      .update(offers)
      .set({ availableUntil: new Date(now.getTime() - 1) })
      .where(
        sql`${offers.productId} in (${sql.join(
          expired.map((id) => sql`${id}`),
          sql`,`,
        )})`,
      )
    try {
      const page = await service.libraryOffers({ limit: 2 })
      expect(page.items.map((item) => item.libraryId)).toEqual(
        libraries.slice(100, 102).map((item) => item.libraryId),
      )
      expect(page.hasMore).toBe(true)
      const target = libraries[102]
      if (!target) throw new Error('Missing target')
      const exact = await service.libraryOffer({ libraryId: target.libraryId, slug: target.slug })
      expect(exact.item).toMatchObject({
        libraryId: target.libraryId,
        mensal: { priceCents: 1990 },
        anual: { priceCents: 19900 },
      })
      expect(
        await connection.db.select({ count: sql<number>`count(*)::int` }).from(familyPricingQuotes),
      ).toEqual(before)
    } finally {
      await connection.db.update(offers).set({ availableUntil: null })
    }
  })

  test('a page can be qualified-empty with continuation; corrupt exact identity is unavailable, not absent', async () => {
    const first = libraries[0]
    if (!first) throw new Error('Missing target')
    const productId = productIds.get(first.libraryId)
    if (!productId) throw new Error('Missing product')
    await connection.db
      .update(products)
      .set({ metadata: { familyLibrary: { ...first, title: 'Unproven replacement' } } })
      .where(eq(products.id, productId))
    try {
      const page = await service.libraryOffers({ limit: 1 })
      expect(page.items).toEqual([])
      expect(page.hasMore).toBe(true)
      expect(page.nextCursor?.libraryId).toBe(first.libraryId)
      const next = await service.libraryOffers({ limit: 1, after: JSON.stringify(page.nextCursor) })
      expect(next.items[0]?.libraryId).toBe(libraries[1]?.libraryId)
      const failure = await service
        .libraryOffer({ libraryId: first.libraryId, slug: first.slug })
        .then(
          () => null,
          (error: unknown) => error,
        )
      expect(failure).toBeInstanceOf(Error)
      expect(failure instanceof Error ? failure.message : '').toContain('bibliotecas')
    } finally {
      await connection.db
        .update(products)
        .set({ metadata: { familyLibrary: first } })
        .where(eq(products.id, productId))
    }
  })

  test('exact lookup quotes both monthly and annual library103 through the real Catalog rather than the first page', async () => {
    const target = libraries[102]
    if (!target) throw new Error('Missing target')
    const source = createAccountLibrary({
      enabled: true,
      family: {
        async buyerFamily() {
          return { familyId, remainingMs: () => 2000, assertCurrent() {} }
        },
        async coverage(input) {
          return {
            asOf: now.toISOString(),
            activeFamilyPlan: null,
            admittedProfiles: 0,
            gameCoveredProfiles: 0,
            freeToolsCoveredProfiles: 0,
            libraries: input.libraries.map((library) => ({ library, coveredProfiles: 0 })),
          }
        },
      },
      catalog: {
        libraryOffers: () => {
          throw new Error('A quote must not scan pages')
        },
        libraryOffer: (input) => service.libraryOffer(input),
        async offerId(code) {
          const [offer] = await connection.db
            .select({ id: offers.id })
            .from(offers)
            .where(eq(offers.code, code))
          if (!offer) throw new Error('Missing offer')
          return offer.id
        },
        quote: (input) => service.quote(input),
      },
    })
    for (const plano of ['mensal', 'anual'] as const) {
      const request = { libraryId: target.libraryId, slug: target.slug, plano }
      const authority = await syntheticFamilyAccountAuthority(
        'library-quote',
        accountId,
        request,
        () => now,
      )
      const quote = await source.quoteForAccount(accountId, request, authority)
      expect(quote).toMatchObject({
        libraryId: target.libraryId,
        plano,
        component: { recurring: plano === 'mensal' },
      })
      expect(quote.component.netCents).toBe(plano === 'mensal' ? 1990 : 19900)
      expect(quote.quoteId).not.toBe(quote.checkoutContextId)
    }
    const exact = await service.libraryOffer({ libraryId: target.libraryId, slug: 'another_slug' })
    expect(exact.item).toBeNull()
    expect(exact.request).toEqual({ libraryId: target.libraryId, slug: 'another_slug' })
  })
})
