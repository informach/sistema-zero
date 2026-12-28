import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  CommercialTermsSchema,
  FamilyCatalogSourceViewSchema,
} from '@sistemazero/core/family-commerce'
import { createLogger } from '@sistemazero/core/logging'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { buildFamilyOrder } from '../../../funnel/src/server/family-order/build-order'
import { CreateOfferService } from '../../src/application/create-offer/create-offer.service'
import { FamilyPricingService } from '../../src/application/family-pricing/family-pricing.service'
import { GetOfferService } from '../../src/application/get-offer/get-offer.service'
import { QuoteOfferService } from '../../src/application/quote-offer/quote-offer.service'
import { ResolveOfferEntitlementsService } from '../../src/application/resolve-offer-entitlements/resolve-offer-entitlements.service'
import { UpdateOfferService } from '../../src/application/update-offer/update-offer.service'
import { familyCatalogSourceView } from '../../src/domain/pricing/family-catalog'
import type { ClaimFamilyQuote } from '../../src/domain/pricing/family-price-revision'
import { familyPricingSource } from '../../src/domain/pricing/pricing-table'
import { DrizzleCouponRepository } from '../../src/infrastructure/persistence/drizzle/coupon.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyPricingRepository } from '../../src/infrastructure/persistence/drizzle/family-pricing.repository'
import {
  activateFamilySale,
  activateFamilyStaging,
  familySaleTerms,
  stagingEvidence,
  stagingTerms,
} from '../../src/infrastructure/persistence/drizzle/family-staging-activation'
import { DrizzleOfferRepository } from '../../src/infrastructure/persistence/drizzle/offer.repository'
import { DrizzleProductRepository } from '../../src/infrastructure/persistence/drizzle/product.repository'
import {
  familyCatalogPreparations,
  familyPriceHeads,
  familyPriceRevisions,
  familyPricingQuotes,
  offers,
  products,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyPricingRoutes } from '../../src/interfaces/http/routes/family-pricing.routes'
import {
  autonomyLibrary,
  draftsWithExampleLibraries,
  fixtureLibraryDirectory,
  libraryCode,
  schoolLibrary,
} from '../support/family-library-fixture'

const configuredUrl = process.env.FAMILY_PRICING_TEST_DATABASE_URL
if (process.env.FAMILY_PRICING_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('FAMILY_PRICING_TEST_DATABASE_URL obrigatória.')
if (configuredUrl) {
  const parsed = new URL(configuredUrl)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) ||
    !['/fase1_auth', '/sistemazero'].includes(parsed.pathname)
  )
    throw new Error('Prova comercial exige PostgreSQL local descartável identificado.')
}
const databaseName = `family_pricing_catalog_${randomUUID().replaceAll('-', '')}`
const now = new Date('2026-11-29T12:00:00.000Z')
const terms = CommercialTermsSchema.parse({
  version: 'terms-test-v1',
  sha256: 'a'.repeat(64),
  documentUrl: 'https://terms.example.invalid/familias-v1',
})
// Família nova, sem plano nem perfis admitidos: nenhuma regra de recompra se aplica.
const noCoverage = {
  asOf: now.toISOString(),
  activeFamilyPlan: null,
  admittedProfiles: 0,
  gameCoveredProfiles: 0,
  freeToolsCoveredProfiles: 0,
  libraries: [
    { library: 'school', coveredProfiles: 0 },
    { library: 'autonomy_coexistence', coveredProfiles: 0 },
  ],
}
let connection: DbConnection | null = null
let admin: ReturnType<typeof postgres> | null = null
let created = false
function current() {
  if (!connection) throw new Error('Banco não preparado.')
  return connection
}
async function failureMessage(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (error) {
    if (!(error instanceof Error)) throw error
    return error.message
  }
  throw new Error('Operação deveria ter sido recusada.')
}

describe.skipIf(!configuredUrl)('preço e cotação familiares no PostgreSQL real', () => {
  let repository: DrizzleFamilyPricingRepository
  /** Reserva com cobertura medida no próprio instante da reserva (família nova, sem plano). */
  function claimEnabled(
    command: Omit<ClaimFamilyQuote, 'coverage'> & Partial<Pick<ClaimFamilyQuote, 'coverage'>>,
    at: Date,
  ) {
    return repository.claim(
      { coverage: { ...noCoverage, asOf: at.toISOString() }, ...command },
      () => at,
      true,
    )
  }
  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL ausente.')
    const url = new URL(configuredUrl)
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {}, connect_timeout: 3 })
    if (!/^family_pricing_catalog_[0-9a-f]{32}$/.test(databaseName))
      throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${databaseName}"`)
    created = true
    url.pathname = `/${databaseName}`
    connection = createDbConnection(url.toString(), { max: 5 })
    const options = {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'catalog_migrations',
      migrationsSchema: 'drizzle',
    }
    await migrate(connection.db, options)
    await migrate(connection.db, options)
    repository = new DrizzleFamilyPricingRepository(connection.db, {
      // Exercita também o modelo anterior e seus recibos, antes da mudança para pacote único.
      librarySales: 'legacy',
      newId: () => crypto.randomUUID(),
      quoteTtlSeconds: 900,
      checkoutTermsVersion: 'checkout-test-v1',
      libraryDirectory: fixtureLibraryDirectory(() => now),
    })
  }, 60_000)
  afterAll(async () => {
    if (connection) await connection.close()
    if (admin) {
      try {
        if (created) await admin.unsafe(`drop database "${databaseName}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
    }
  })
  beforeEach(async () => {
    // Banco aleatório criado por este arquivo; nenhuma tabela compartilhada é alcançada.
    await current()
      .sql`truncate catalog.family_catalog_preparations, catalog.products, catalog.offers, catalog.family_price_revisions, catalog.family_price_heads, catalog.family_price_publications, catalog.family_pricing_quotes, catalog.family_price_approvals cascade`
  })

  async function draftOffer(code = 'familia-completa-12-meses-v2') {
    const draft = draftsWithExampleLibraries({
      scheduleIdForCode: () => randomUUID(),
      version: 1,
      validFrom: now.toISOString(),
    }).find((item) => item.code === code)
    if (!draft) throw new Error('Código de teste ausente.')
    const offerId = randomUUID(),
      productId = randomUUID()
    await current()
      .db.insert(products)
      .values({
        id: productId,
        audience: 'kids',
        sku: `product-${productId}`,
        slug: `product-${productId}`,
        name: 'Produto sintético',
        metadata: draft.library
          ? {
              commerceModel: 'family_v2',
              familyCatalogKey: `biblioteca-${draft.library.libraryId}`,
              familyLibrary: draft.library,
            }
          : null,
        kind: 'service',
        status: 'active',
        createdAt: now,
        updatedAt: now,
      })
    await current()
      .db.insert(offers)
      .values({
        id: offerId,
        productId,
        code,
        slug: `offer-${offerId}`,
        name: 'Oferta familiar de teste',
        status: 'draft',
        priceCents: 1,
        pricingMode: draft.pricingMode,
        billingIntervalMonths: draft.billingIntervalMonths,
        accessMode: draft.accessPolicy.mode,
        accessDurationValue: draft.accessPolicy.mode === 'fixed' ? draft.accessPolicy.months : null,
        accessDurationUnit: draft.accessPolicy.mode === 'fixed' ? 'months' : null,
        content: { commerceModel: 'family_v2' },
        createdAt: now,
        updatedAt: now,
      })
    const command = {
      revisionId: randomUUID(),
      offerId,
      expectedPreviousRevision: 0,
      sourceCode: code,
      actorUserId: randomUUID(),
      terms,
      guaranteeDays: 7,
    }
    const revision = await repository.createDraft(command, now)
    return { offerId, productId, revision, command }
  }
  /** Aceites reais de preço e de entrega (escopo de homologação) para a oferta. */
  async function approvals(revisionId: string) {
    const register = (kind: 'pricing' | 'delivery_qualification') =>
      repository.registerApproval(
        {
          approvalId: randomUUID(),
          kind,
          scope: 'homologation',
          revisionIds: [revisionId],
          documentUrl: 'https://aceites.example.invalid/familias/homologacao',
          documentSha256: 'e'.repeat(64),
          actorUserId: randomUUID(),
        },
        now,
      )
    const pricing = await register('pricing')
    const delivery = await register('delivery_qualification')
    return {
      pricingApprovalRecordRef: pricing.id,
      deliveryQualificationRecordRef: delivery.id,
    }
  }
  async function publish(revisionId: string, expectedHeadId: string | null = null) {
    return repository.publish(
      {
        operationId: randomUUID(),
        revisionId,
        expectedHeadId,
        actorUserId: randomUUID(),
        ...(await approvals(revisionId)),
      },
      now,
    )
  }
  async function active(code?: string) {
    const item = await draftOffer(code)
    await publish(item.revision.id)
    await current().db.update(offers).set({ status: 'active' }).where(eq(offers.id, item.offerId))
    return item
  }
  function selection(offerId: string, quantity = 1) {
    return {
      quoteId: randomUUID(),
      checkoutContextId: randomUUID(),
      items: [{ offerId, quantity }],
      coverage: noCoverage,
    }
  }

  for (const extras of [2, 3]) {
    test(`FAM51: cotação, escopo, claim e replay preservam ${extras} extras individuais`, async () => {
      const base = await active('familia-completa-mensal-v2')
      const extra = await active('perfil-extra-mensal-v2')
      const command = {
        ...selection(base.offerId),
        items: [
          { offerId: base.offerId, quantity: 1 },
          { offerId: extra.offerId, quantity: extras },
        ],
      }
      const quote = await repository.quote(command, now)
      expect(quote.components).toHaveLength(1 + extras)
      expect(quote.components.every((item) => item.quantity === 1)).toBe(true)
      expect(new Set(quote.components.map((item) => item.componentId)).size).toBe(1 + extras)
      expect(quote.snapshot.saleTotalCents).toBe(29700 + extras * 4990)
      const scope = await repository.scope({
        quoteId: command.quoteId,
        checkoutContextId: command.checkoutContextId,
      })
      expect(scope.quoteId).toBe(command.quoteId)
      const claim = {
        quoteId: command.quoteId,
        checkoutContextId: command.checkoutContextId,
        orderId: randomUUID(),
      }
      const accepted = await claimEnabled(claim, now)
      expect(accepted.quote).toEqual(quote)
      expect(await claimEnabled(claim, new Date(now.getTime() + 3600000))).toEqual(accepted)
      const built = buildFamilyOrder({
        orderId: claim.orderId,
        accountId: randomUUID(),
        quote: accepted.quote,
        acceptances: quote.components.map((item) => ({
          componentId: item.componentId,
          termsVersion: item.terms.version,
          termsSha256: item.terms.sha256,
          acceptedAt: now.toISOString(),
        })),
        libraryIds: {},
        workshops: [],
        courseCredit: null,
        acceptedAt: now.toISOString(),
      })
      expect(
        built.snapshot.components.flatMap((item) =>
          item.delivery.kind === 'family_profile_extension'
            ? [item.delivery.additionalProfiles]
            : [],
        ),
      ).toEqual(Array(extras).fill(1))
    })
  }

  test('FAM51: compartilhar revisão não permite trocar produto, oferta ou termos de uma extra', async () => {
    const base = await active('familia-completa-mensal-v2')
    const extra = await active('perfil-extra-mensal-v2')
    const command = {
      ...selection(base.offerId),
      items: [
        { offerId: base.offerId, quantity: 1 },
        { offerId: extra.offerId, quantity: 2 },
      ],
    }
    const quote = await repository.quote(command, now)
    const component = quote.components.find((item) => item.offerId === extra.offerId)
    if (!component) throw new Error('Extra ausente.')
    for (const changed of [
      { ...component, productId: base.productId },
      { ...component, priceRevisionId: base.revision.id },
      {
        ...component,
        terms: { ...component.terms, sha256: 'c'.repeat(64) },
        renewal:
          component.renewal.kind === 'automatic_cycle'
            ? { ...component.renewal, terms: { ...component.terms, sha256: 'c'.repeat(64) } }
            : component.renewal,
      },
    ]) {
      await current()
        .db.update(familyPricingQuotes)
        .set({
          document: {
            ...quote,
            components: quote.components.map((item) =>
              item.componentId === changed.componentId ? changed : item,
            ),
          },
        })
        .where(eq(familyPricingQuotes.id, quote.snapshot.id))
      expect(
        await failureMessage(() =>
          claimEnabled(
            {
              quoteId: command.quoteId,
              checkoutContextId: command.checkoutContextId,
              orderId: randomUUID(),
            },
            now,
          ),
        ),
      ).toContain('Revisão comercial retirada')
      const [row] = await current()
        .db.select()
        .from(familyPricingQuotes)
        .where(eq(familyPricingQuotes.id, quote.snapshot.id))
      expect(row?.claimedOrderId).toBeNull()
    }
  })

  test('FAM51: duas extras coterminais congelam preço e arredondamento por criança', async () => {
    const extra = await active('perfil-extra-mensal-v2')
    const coverage = {
      ...noCoverage,
      admittedProfiles: 2,
      activeFamilyPlan: {
        includesGame: true,
        includesFreeTools: true,
        includesDigitalCatalog: true,
        base: {
          licenseId: randomUUID(),
          licenseVersion: 1,
          pricingMode: 'subscription' as const,
          periodStart: '2026-11-09T12:00:00.000Z',
          periodEnd: '2026-12-09T12:00:00.000Z',
          extraProfiles: 0,
        },
      },
    }
    const command = { ...selection(extra.offerId, 2), coverage }
    const quote = await repository.quote(command, now)
    expect(quote.components).toHaveLength(2)
    expect(
      quote.components.every(
        (item) =>
          item.quantity === 1 &&
          item.coTerm?.proration.referenceCents === 4990 &&
          item.coTerm.proration.chargedCents === 1663,
      ),
    ).toBe(true)
    expect(quote.snapshot.saleTotalCents).toBe(3326)
    const claim = {
      quoteId: command.quoteId,
      checkoutContextId: command.checkoutContextId,
      orderId: randomUUID(),
      coverage,
    }
    const accepted = await repository.claim(claim, () => now, true)
    expect(accepted.quote).toEqual(quote)
    expect(await repository.claim(claim, () => new Date(now.getTime() + 3600000), true)).toEqual(
      accepted,
    )
  })

  test('rascunho é idempotente, provém da fonte e não publica hipótese sozinho', async () => {
    const item = await draftOffer()
    expect(await repository.createDraft(item.command, new Date(now.getTime() + 1_000))).toEqual(
      item.revision,
    )
    expect(item.revision.draft.schedule.bands[0]?.unitPriceCents).toBe(319000)
    expect(
      (await current().db.select().from(offers).where(eq(offers.id, item.offerId)))[0]?.priceCents,
    ).toBe(1)
    expect(await failureMessage(() => repository.quote(selection(item.offerId), now))).toContain(
      'não está disponível',
    )
    expect(
      await failureMessage(() =>
        repository.createDraft({ ...item.command, guaranteeDays: 14 }, now),
      ),
    ).toContain('outros parâmetros')
  })

  test('publicação exige aceites reais de preço e entrega, ativos, da oferta e da mesma fonte', async () => {
    const item = await draftOffer()
    const other = await draftOffer('familia-completa-mensal-v2')
    const valid = await approvals(item.revision.id)
    const attempt = (refs: Partial<typeof valid>) =>
      failureMessage(() =>
        repository.publish(
          {
            operationId: randomUUID(),
            revisionId: item.revision.id,
            expectedHeadId: null,
            actorUserId: randomUUID(),
            ...valid,
            ...refs,
          },
          now,
        ),
      )
    expect(await attempt({ pricingApprovalRecordRef: randomUUID() })).toContain(
      'não foi registrado',
    )
    expect(
      await attempt({ deliveryQualificationRecordRef: valid.pricingApprovalRecordRef }),
    ).toContain('aceites distintos')
    const swapped = {
      pricingApprovalRecordRef: valid.deliveryQualificationRecordRef,
      deliveryQualificationRecordRef: valid.pricingApprovalRecordRef,
    }
    expect(await attempt(swapped)).toContain('outro tipo')
    expect(await attempt(await approvals(other.revision.id))).toContain('não cobre esta revisão')
    const revoked = await approvals(item.revision.id)
    const revocation = {
      approvalId: revoked.pricingApprovalRecordRef,
      actorUserId: randomUUID(),
      reason: 'Preço reavaliado pelo financeiro.',
    }
    const first = await repository.revokeApproval(revocation, now)
    expect(first).toMatchObject({ state: 'revoked', revokeReason: revocation.reason })
    expect(await repository.revokeApproval(revocation, now)).toEqual(first)
    expect(
      await failureMessage(() =>
        repository.revokeApproval({ ...revocation, reason: 'Outro motivo.' }, now),
      ),
    ).toContain('já revogado')
    expect(await attempt(revoked)).toContain('revogado')
    // Nada foi publicado pelas tentativas recusadas.
    expect(
      (await current().db.select().from(offers).where(eq(offers.id, item.offerId)))[0]?.priceCents,
    ).toBe(1)
    const published = await repository.publish(
      {
        operationId: randomUUID(),
        revisionId: item.revision.id,
        expectedHeadId: null,
        actorUserId: randomUUID(),
        ...valid,
      },
      now,
    )
    expect(published.id).toBe(item.revision.id)
  })

  test('aceite dado para uma revisão não autoriza revisão posterior da mesma oferta', async () => {
    const item = await active('familia-completa-mensal-v2')
    const oldRefs = await approvals(item.revision.id)
    const next = await repository.createDraft(
      {
        revisionId: randomUUID(),
        offerId: item.offerId,
        expectedPreviousRevision: 1,
        sourceCode: item.command.sourceCode,
        actorUserId: randomUUID(),
        guaranteeDays: 0,
        terms: { ...terms, version: 'terms-test-v3', sha256: 'c'.repeat(64) },
      },
      now,
    )
    expect(
      await failureMessage(() =>
        repository.publish(
          {
            operationId: randomUUID(),
            revisionId: next.id,
            expectedHeadId: item.revision.id,
            actorUserId: randomUUID(),
            ...oldRefs,
          },
          now,
        ),
      ),
    ).toContain('não cobre esta revisão')
    expect((await publish(next.id, item.revision.id)).id).toBe(next.id)
  })

  test('aceite é idempotente, cobre só ofertas familiares e outra identidade com o mesmo id conflita', async () => {
    const item = await draftOffer()
    const command = {
      approvalId: randomUUID(),
      kind: 'pricing' as const,
      scope: 'homologation' as const,
      revisionIds: [item.revision.id],
      documentUrl: 'https://aceites.example.invalid/familias/v1',
      documentSha256: 'e'.repeat(64),
      actorUserId: randomUUID(),
    }
    const approval = await repository.registerApproval(command, now)
    expect(approval).toMatchObject({
      state: 'active',
      kind: 'pricing',
      revisionIds: [item.revision.id],
      offerIds: [item.offerId],
      sourceSha256: familyPricingSource().sourceSha256,
    })
    expect(await repository.registerApproval(command, new Date(now.getTime() + 5_000))).toEqual(
      approval,
    )
    expect(
      await failureMessage(() => repository.registerApproval({ ...command, scope: 'sale' }, now)),
    ).toContain('outro registro')
    expect(
      await failureMessage(() =>
        repository.registerApproval(
          { ...command, approvalId: randomUUID(), revisionIds: [randomUUID()] },
          now,
        ),
      ),
    ).toContain('revisões vigentes')
  })

  test('publicação e retry preservam a revisão, sem transformar o anual em assinatura', async () => {
    const item = await draftOffer()
    const command = {
      operationId: randomUUID(),
      revisionId: item.revision.id,
      expectedHeadId: null,
      actorUserId: randomUUID(),
      ...(await approvals(item.revision.id)),
    }
    expect(await repository.publish(command, now)).toEqual(item.revision)
    expect(await repository.publish(command, now)).toEqual(item.revision)
    const row = (await current().db.select().from(offers).where(eq(offers.id, item.offerId)))[0]
    expect(row).toMatchObject({
      status: 'draft',
      priceCents: 319000,
      pricingMode: 'one_time',
      billingIntervalMonths: null,
      accessMode: 'fixed',
      accessDurationValue: 12,
    })
    expect(
      await failureMessage(() =>
        repository.publish({ ...command, pricingApprovalRecordRef: randomUUID() }, now),
      ),
    ).toContain('outro comando')
  })

  test('cotação anual congela termos, preço e dois perfis; claim não inicia renovação automática', async () => {
    const item = await active()
    const command = selection(item.offerId)
    const quote = await repository.quote(command, now)
    expect(quote.snapshot.saleTotalCents).toBe(319000)
    expect(item.revision.draft.benefits.familyProfileCapacity).toBe(2)
    expect(item.revision.draft.benefits.game).toBe(true)
    expect(quote.components[0]).toMatchObject({
      pricingMode: 'one_time',
      billingIntervalMonths: null,
      accessPolicy: { mode: 'fixed', months: 12 },
      benefits: {
        familyProfileCapacity: 2,
        additionalProfileCapacity: 0,
        libraryProfileCapacity: 0,
        journey: true,
        game: true,
        freeTools: true,
      },
      terms,
      paymentMethods: ['pix', 'card'],
      installmentsMax: 1,
    })
    const benefits = quote.components[0]?.benefits
    if (!benefits) throw new Error('Benefícios ausentes.')
    expect(Reflect.set(benefits, 'game', false)).toBe(false)
    expect(await repository.quote(command, new Date(now.getTime() + 1_000))).toEqual(quote)
    const result = await claimEnabled(
      {
        quoteId: command.quoteId,
        checkoutContextId: command.checkoutContextId,
        orderId: randomUUID(),
      },
      now,
    )
    expect(result.quote).toEqual(quote)
  })

  test('fontes mensal, extra e biblioteca conservam centavos e unidades distintas', async () => {
    const base = await active('familia-completa-mensal-v2')
    const extra = await active('perfil-extra-mensal-v2')
    const library = await active(libraryCode(schoolLibrary, '12-meses'))
    const command = {
      quoteId: randomUUID(),
      checkoutContextId: randomUUID(),
      items: [
        { offerId: base.offerId, quantity: 1 },
        { offerId: extra.offerId, quantity: 2 },
      ],
      coverage: noCoverage,
    }
    const quote = await repository.quote(command, now)
    expect(quote.snapshot.saleTotalCents).toBe(29700 + 2 * 4990)
    // Biblioteca avulsa é para quem não assina: a assinatura já inclui todas.
    const standalone = await repository.quote(
      {
        quoteId: randomUUID(),
        checkoutContextId: randomUUID(),
        items: [{ offerId: library.offerId, quantity: 2 }],
        coverage: { ...noCoverage, admittedProfiles: 4 },
      },
      now,
    )
    expect(standalone.snapshot.saleTotalCents).toBe(2 * 19900)
    expect(quote.snapshot.lines.reduce((sum, line) => sum + line.newMoneyCents, 0)).toBe(
      quote.snapshot.newMoneyChargedCents,
    )
    expect(
      quote.components.find((component) => component.offerId === extra.offerId)?.benefits,
    ).toMatchObject({
      familyProfileCapacity: 0,
      additionalProfileCapacity: 1,
      libraryProfileCapacity: 0,
    })
    expect(
      standalone.components.find((component) => component.offerId === library.offerId)?.benefits,
    ).toMatchObject({
      familyProfileCapacity: 0,
      additionalProfileCapacity: 0,
      libraryProfileCapacity: 2,
      includesNewLibraryPublications: true,
    })
    expect(extra.revision.draft.schedule.unit).toBe('additional_profile')
    expect(library.revision.draft.schedule.unit).toBe('library_family_license')
    expect(
      quote.components.find((component) => component.offerId === base.offerId)?.paymentMethods,
    ).toEqual(['card'])
  })

  test('dois pedidos concorrentes não consomem a mesma cotação', async () => {
    const item = await active()
    const command = selection(item.offerId)
    await repository.quote(command, now)
    const orderA = randomUUID(),
      orderB = randomUUID()
    const results = await Promise.allSettled(
      [orderA, orderB].map((orderId) =>
        claimEnabled(
          { quoteId: command.quoteId, checkoutContextId: command.checkoutContextId, orderId },
          now,
        ),
      ),
    )
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
  })

  test('borda de validade é exclusiva e retry não aumenta a vigência', async () => {
    const item = await active('familia-completa-mensal-v2')
    const command = selection(item.offerId)
    const quote = await repository.quote(command, now)
    const end = new Date(quote.snapshot.expiresAt)
    expect(await failureMessage(() => repository.quote(command, end))).toContain('expirada')
    expect(
      await failureMessage(() =>
        claimEnabled(
          {
            quoteId: quote.snapshot.id,
            checkoutContextId: quote.checkoutContextId,
            orderId: randomUUID(),
          },
          end,
        ),
      ),
    ).toContain('expirada')
    const persisted = (
      await current()
        .db.select()
        .from(familyPricingQuotes)
        .where(eq(familyPricingQuotes.id, command.quoteId))
    )[0]
    expect(persisted?.expiresAt).toEqual(end)
  })

  test('escopo de checkout errado não lê/consome cotação nem troca seus componentes', async () => {
    const item = await active('familia-completa-mensal-v2')
    const command = selection(item.offerId)
    await repository.quote(command, now)
    expect(
      await failureMessage(() =>
        claimEnabled(
          { quoteId: command.quoteId, checkoutContextId: randomUUID(), orderId: randomUUID() },
          now,
        ),
      ),
    ).toContain('não encontrada')
    expect(
      await failureMessage(() =>
        repository.quote({ ...command, items: [{ offerId: item.offerId, quantity: 2 }] }, now),
      ),
    ).toContain('outra seleção')
  })

  test('nova revisão não altera cotação anterior nem os termos aceitos pelo pedido', async () => {
    const item = await active('familia-completa-mensal-v2')
    const original = await repository.quote(selection(item.offerId), now)
    const oldRevision = original.components[0]
    if (!oldRevision) throw new Error('Componente ausente.')
    const next = await repository.createDraft(
      {
        revisionId: randomUUID(),
        offerId: item.offerId,
        expectedPreviousRevision: 1,
        sourceCode: item.command.sourceCode,
        actorUserId: randomUUID(),
        guaranteeDays: 14,
        terms: { ...terms, version: 'terms-test-v2', sha256: 'b'.repeat(64) },
      },
      now,
    )
    await publish(next.id, oldRevision.priceRevisionId)
    // Edição comum da oferta no editor antigo também não reescreve a cotação emitida.
    const editor = new UpdateOfferService(
      new DrizzleOfferRepository(current().db),
      new DrizzleProductRepository(current().db),
      new ResolveOfferEntitlementsService(new DrizzleProductRepository(current().db)),
      createLogger({ level: 'error' }),
    )
    await editor.execute({ id: item.offerId, name: 'Nome editado depois da cotação' })
    const [stored] = await current()
      .db.select({ document: familyPricingQuotes.document })
      .from(familyPricingQuotes)
      .where(eq(familyPricingQuotes.id, original.snapshot.id))
    expect(stored?.document).toEqual(original)
    const newQuote = await repository.quote(selection(item.offerId), now)
    expect(newQuote.components[0]?.terms.version).toBe('terms-test-v2')
    const claimed = await claimEnabled(
      {
        quoteId: original.snapshot.id,
        checkoutContextId: original.checkoutContextId,
        orderId: randomUUID(),
      },
      now,
    )
    expect(claimed.quote).toEqual(original)
    expect(claimed.quote.components[0]?.terms.version).toBe('terms-test-v1')
  })

  test('oferta com preço divergente ou sem qualificação publicada não é cobrada', async () => {
    const item = await active(libraryCode(schoolLibrary, 'mensal'))
    await current().db.update(offers).set({ priceCents: 2 }).where(eq(offers.id, item.offerId))
    expect(await failureMessage(() => repository.quote(selection(item.offerId), now))).toContain(
      'diverge',
    )
    const draft = await draftOffer(libraryCode(autonomyLibrary, '12-meses'))
    await current().db.update(offers).set({ status: 'active' }).where(eq(offers.id, draft.offerId))
    expect(await failureMessage(() => repository.quote(selection(draft.offerId), now))).toContain(
      'sem preço publicado',
    )
  })

  test('retirar revisão impede novos claims, mas preserva o pedido já reservado e seu retry', async () => {
    const item = await active(libraryCode(autonomyLibrary, 'mensal'))
    const quote = await repository.quote(selection(item.offerId), now)
    const second = await repository.quote(selection(item.offerId), now)
    const claim = {
      quoteId: quote.snapshot.id,
      checkoutContextId: quote.checkoutContextId,
      orderId: randomUUID(),
    }
    const accepted = await claimEnabled(claim, now)
    const withdraw = {
      operationId: randomUUID(),
      revisionId: item.revision.id,
      actorUserId: randomUUID(),
      reason: 'Retirada sintética de QA',
    }
    await repository.withdraw(withdraw, now)
    await repository.withdraw(withdraw, now)
    expect(
      await failureMessage(() =>
        claimEnabled(
          {
            quoteId: second.snapshot.id,
            checkoutContextId: second.checkoutContextId,
            orderId: randomUUID(),
          },
          now,
        ),
      ),
    ).toContain('retirada')
    expect(await claimEnabled(claim, new Date(now.getTime() + 86_400_000))).toEqual(accepted)
    expect(
      (
        await current()
          .db.select()
          .from(familyPriceRevisions)
          .where(eq(familyPriceRevisions.id, item.revision.id))
      )[0]?.document,
    ).toEqual(item.revision)
  })

  test('cenário 4: anual novo é compra única e assinatura anual antiga não é convertida', async () => {
    const productId = randomUUID(),
      legacyId = randomUUID()
    await current()
      .db.insert(products)
      .values({
        id: productId,
        audience: 'kids',
        sku: `legacy-${productId}`,
        slug: `legacy-${productId}`,
        name: 'Comunidade anual antiga',
        kind: 'service',
        status: 'active',
        createdAt: now,
        updatedAt: now,
      })
    await current()
      .db.insert(offers)
      .values({
        id: legacyId,
        productId,
        code: 'comunidade-anual-antiga',
        slug: `legacy-offer-${legacyId}`,
        name: 'Comunidade anual (assinatura antiga)',
        status: 'active',
        priceCents: 319000,
        pricingMode: 'subscription',
        billingIntervalMonths: 12,
        accessMode: 'billing_cycle',
        createdAt: now,
        updatedAt: now,
      })
    const editor = new UpdateOfferService(
      new DrizzleOfferRepository(current().db),
      new DrizzleProductRepository(current().db),
      new ResolveOfferEntitlementsService(new DrizzleProductRepository(current().db)),
      createLogger({ level: 'error' }),
    )
    expect(
      await failureMessage(() =>
        editor.execute({ id: legacyId, content: { commerceModel: 'family_v2' } }),
      ),
    ).toContain('oferta familiar separada')
    expect(
      await failureMessage(() =>
        repository.createDraft(
          {
            revisionId: randomUUID(),
            offerId: legacyId,
            expectedPreviousRevision: 0,
            sourceCode: 'familia-completa-12-meses-v2',
            actorUserId: randomUUID(),
            terms,
            guaranteeDays: 7,
          },
          now,
        ),
      ),
    ).toContain('oferta familiar própria')
    const [legacy] = await current().db.select().from(offers).where(eq(offers.id, legacyId))
    expect(legacy).toMatchObject({
      pricingMode: 'subscription',
      billingIntervalMonths: 12,
      content: null,
    })
    const annual = await active('familia-completa-12-meses-v2')
    const [component] = (await repository.quote(selection(annual.offerId), now)).components
    expect(component).toMatchObject({
      pricingMode: 'one_time',
      billingIntervalMonths: null,
      autoRenew: false,
      renewal: { kind: 'none' },
      paymentMethods: ['pix', 'card'],
    })
  })

  test('reserva reconfere a cobertura medida agora: plano já entregue recusa outro plano', async () => {
    const monthly = await active('familia-completa-mensal-v2')
    const annual = await active('familia-completa-12-meses-v2')
    const first = selection(monthly.offerId)
    const second = selection(annual.offerId)
    await repository.quote(first, now)
    await repository.quote(second, now)
    const paidPlan = {
      ...noCoverage,
      activeFamilyPlan: {
        includesGame: true,
        includesFreeTools: true,
        includesDigitalCatalog: true,
      },
      admittedProfiles: 2,
      gameCoveredProfiles: 2,
      freeToolsCoveredProfiles: 2,
    }
    await claimEnabled(
      { quoteId: first.quoteId, checkoutContextId: first.checkoutContextId, orderId: randomUUID() },
      now,
    )
    // O checkout mede de novo: a primeira compra já foi paga e entregue, a família tem plano.
    const refused = await failureMessage(() =>
      claimEnabled(
        {
          quoteId: second.quoteId,
          checkoutContextId: second.checkoutContextId,
          orderId: randomUUID(),
          coverage: paidPlan,
        },
        now,
      ),
    )
    expect(refused).toContain('troca de plano')
    const [row] = await current()
      .db.select({ claimed: familyPricingQuotes.claimedOrderId })
      .from(familyPricingQuotes)
      .where(eq(familyPricingQuotes.id, second.quoteId))
    expect(row?.claimed).toBeNull()
    const [firstRow] = await current()
      .db.select({ coverage: familyPricingQuotes.claimCoverage })
      .from(familyPricingQuotes)
      .where(eq(familyPricingQuotes.id, first.quoteId))
    expect(firstRow?.coverage).toMatchObject({ activeFamilyPlan: null })
  })

  test('repetir a cotação com cobertura medida de novo devolve a original', async () => {
    const item = await active('familia-completa-mensal-v2')
    const command = selection(item.offerId)
    const original = await repository.quote(command, now)
    const later = new Date(now.getTime() + 5_000)
    expect(
      await repository.quote(
        { ...command, coverage: { ...noCoverage, asOf: later.toISOString() } },
        later,
      ),
    ).toEqual(original)
    expect(
      await failureMessage(() =>
        repository.quote({ ...command, items: [{ offerId: item.offerId, quantity: 2 }] }, later),
      ),
    ).toContain('outra seleção')
  })

  test('cenário 3 no banco: assinatura vigente não recompra biblioteca avulsa', async () => {
    const school = await active(libraryCode(schoolLibrary, 'mensal'))
    const autonomy = await active(libraryCode(autonomyLibrary, '12-meses'))
    const withDirect = {
      ...noCoverage,
      activeFamilyPlan: {
        includesGame: true,
        includesFreeTools: true,
        includesDigitalCatalog: true,
      },
      admittedProfiles: 2,
      gameCoveredProfiles: 2,
      freeToolsCoveredProfiles: 2,
    }
    for (const offerId of [school.offerId, autonomy.offerId]) {
      const command = { ...selection(offerId), coverage: withDirect }
      expect(await failureMessage(() => repository.quote(command, now))).toBe(
        'Incluído na sua assinatura.',
      )
      const [row] = await current()
        .db.select({ id: familyPricingQuotes.id })
        .from(familyPricingQuotes)
        .where(eq(familyPricingQuotes.id, command.quoteId))
      expect(row).toBeUndefined()
    }
    const base = await active('familia-completa-mensal-v2')
    expect(
      await failureMessage(() =>
        repository.quote(
          {
            ...selection(base.offerId),
            items: [
              { offerId: base.offerId, quantity: 1 },
              { offerId: school.offerId, quantity: 1 },
            ],
          },
          now,
        ),
      ),
    ).toBe('Incluído na sua assinatura.')
  })

  test('checkout e manifesto legados recusam o modelo novo, evitando entrega/cobrança errada', async () => {
    const item = await active()
    const [offer] = await current().db.select().from(offers).where(eq(offers.id, item.offerId))
    if (!offer) throw new Error('Oferta ausente.')
    const offerRepo = new DrizzleOfferRepository(current().db),
      productRepo = new DrizzleProductRepository(current().db)
    const resolver = new ResolveOfferEntitlementsService(productRepo)
    const legacy = new QuoteOfferService(
      offerRepo,
      new DrizzleCouponRepository(current().db),
      productRepo,
      resolver,
    )
    expect(await failureMessage(() => legacy.execute({ offerSlug: offer.slug }))).toContain(
      'cotação familiar por componentes',
    )
    const getOffer = new GetOfferService(
      offerRepo,
      productRepo,
      resolver,
      createLogger({ level: 'error' }),
    )
    expect(await failureMessage(() => getOffer.getEntitlements(offer.id))).toContain(
      'entrega familiar por componentes',
    )
  })

  test('um pedido não aceita duas cotações com preços e periodicidades diferentes', async () => {
    const monthly = await active('familia-completa-mensal-v2')
    const annual = await active()
    const checkoutContextId = randomUUID(),
      orderId = randomUUID()
    const first = { ...selection(monthly.offerId), checkoutContextId }
    const second = { ...selection(annual.offerId), checkoutContextId }
    await repository.quote(first, now)
    await repository.quote(second, now)
    const commands = [first, second].map((quote) => ({
      quoteId: quote.quoteId,
      checkoutContextId,
      orderId,
    }))
    const results = await Promise.allSettled(commands.map((command) => claimEnabled(command, now)))
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
    for (const [index, result] of results.entries()) {
      const command = commands[index]
      if (result.status === 'fulfilled' && command)
        expect(await claimEnabled(command, new Date(now.getTime() + 1_000))).toEqual(result.value)
    }
  })

  test('desligar novas vendas impede novo pedido e mantém retomada do aceite anterior', async () => {
    const item = await active()
    const first = selection(item.offerId),
      second = selection(item.offerId)
    await repository.quote(first, now)
    await repository.quote(second, now)
    const claim = {
      quoteId: first.quoteId,
      checkoutContextId: first.checkoutContextId,
      orderId: randomUUID(),
      coverage: noCoverage,
    }
    const accepted = await claimEnabled(claim, now)
    const disabled = new FamilyPricingService(
      repository,
      () => new Date(now.getTime() + 86_400_000),
      false,
    )
    expect(() => disabled.quote(selection(item.offerId))).toThrow('não foram liberadas')
    expect(await disabled.claim(claim)).toEqual(accepted)
    expect(
      await failureMessage(() =>
        disabled.claim({
          quoteId: second.quoteId,
          checkoutContextId: second.checkoutContextId,
          orderId: randomUUID(),
          coverage: noCoverage,
        }),
      ),
    ).toContain('não foram liberadas')
  })

  test('índice único do banco impede associar a segunda cotação ao mesmo pedido fora do DAO', async () => {
    const item = await active()
    const first = selection(item.offerId),
      second = selection(item.offerId),
      orderId = randomUUID()
    await repository.quote(first, now)
    await repository.quote(second, now)
    await claimEnabled(
      { quoteId: first.quoteId, checkoutContextId: first.checkoutContextId, orderId },
      now,
    )
    expect(
      await failureMessage(
        () =>
          current()
            .sql`update catalog.family_pricing_quotes set claimed_order_id = ${orderId}, claimed_at = ${now.toISOString()}::timestamptz where id = ${second.quoteId}`,
      ),
    ).toContain('family_pricing_quote_order_uq')
  })

  function httpApp(enabled = true, activateStaging?: (ids: string[]) => Promise<unknown>) {
    const logger = createLogger({ level: 'error' })
    return new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        familyPricingRoutes({
          activateStaging,
          service: new FamilyPricingService(repository, () => now, enabled),
          internalToken: 'family-prices-test-token',
          invalidateOffer() {},
        }),
      )
  }
  function request(route: string, body: unknown, headers: Record<string, string> = {}) {
    return new Request(`http://test${route}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
  }

  test('API administrativa usa o ator da borda e exige gestão ativa, sem suporte ou autor declarado', async () => {
    const item = await draftOffer()
    const body = {
      revisionId: randomUUID(),
      offerId: item.offerId,
      expectedPreviousRevision: 1,
      sourceCode: item.command.sourceCode,
      guaranteeDays: 7,
      terms,
    }
    const app = httpApp(),
      operatorId = randomUUID()
    const headers = {
      'x-internal-token': 'family-prices-test-token',
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      'x-auth-user-id': operatorId,
    }
    expect((await app.handle(request('/catalog/admin/family-prices/revisions', body))).status).toBe(
      401,
    )
    expect(
      (
        await app.handle(
          request('/catalog/admin/family-prices/revisions', body, {
            ...headers,
            'x-auth-user-role': 'staff',
          }),
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await app.handle(
          request('/catalog/admin/family-prices/revisions', body, {
            ...headers,
            'x-auth-user-status': '',
          }),
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await app.handle(
          request('/catalog/admin/family-prices/revisions', body, {
            ...headers,
            'x-auth-impersonator-id': randomUUID(),
          }),
        )
      ).status,
    ).toBe(403)
    const response = await app.handle(
      request('/catalog/admin/family-prices/revisions', body, headers),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toMatchObject({ createdBy: operatorId, revision: 2 })
  })

  test('leitura administrativa mostra head, histórico, aceites e cotações sem dados de pedido', async () => {
    const item = await active('familia-completa-mensal-v2')
    await repository.quote(selection(item.offerId), now)
    const claimed = selection(item.offerId)
    await repository.quote(claimed, now)
    await claimEnabled(
      {
        quoteId: claimed.quoteId,
        checkoutContextId: claimed.checkoutContextId,
        orderId: randomUUID(),
      },
      now,
    )
    const withdrawal = {
      operationId: randomUUID(),
      revisionId: item.revision.id,
      actorUserId: randomUUID(),
      reason: 'Revisão de termos.',
    }
    await repository.withdraw(withdrawal, now)
    const state = await repository.state(new Date(now.getTime() + 60_000))
    const offer = state.offers.find((entry) => entry.offerId === item.offerId)
    expect(offer).toMatchObject({
      code: 'familia-completa-mensal-v2',
      offerStatus: 'active',
      offerPriceCents: 29700,
      latestRevision: 1,
      head: { revisionId: item.revision.id, revision: 1, state: 'withdrawn' },
    })
    expect(offer?.revisions[0]).toMatchObject({ priceCents: 29700, termsVersion: terms.version })
    expect(offer?.publications.map((entry) => entry.kind)).toEqual(['withdraw', 'publish'])
    expect(offer?.publications[0]?.reason).toBe('Revisão de termos.')
    expect(
      state.approvals.filter((approval) => approval.offerIds.includes(item.offerId)),
    ).toHaveLength(2)
    expect(state.quotes).toEqual({ open: 1, claimed: 1, expired: 0 })
    expect(JSON.stringify(state)).not.toContain(claimed.checkoutContextId)
    const later = await repository.state(new Date(now.getTime() + 3_600_000))
    expect(later.quotes).toEqual({ open: 0, claimed: 1, expired: 1 })
  })

  test('rotas novas de gestão exigem operador ativo; tabelas preparadas são só leitura', async () => {
    const app = httpApp()
    const operatorHeaders = {
      'x-internal-token': 'family-prices-test-token',
      'x-auth-user-id': randomUUID(),
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
    }
    for (const route of ['state', 'prepared']) {
      const denied = await app.handle(
        new Request(`http://test/catalog/admin/family-prices/${route}`, {
          headers: { 'x-internal-token': 'family-prices-test-token' },
        }),
      )
      expect(denied.status).toBe(403)
      const allowed = await app.handle(
        new Request(`http://test/catalog/admin/family-prices/${route}`, {
          headers: operatorHeaders,
        }),
      )
      expect(allowed.status).toBe(200)
      expect(allowed.headers.get('cache-control')).toBe('private, no-store')
    }
    const item = await draftOffer()
    const body = {
      approvalId: randomUUID(),
      kind: 'pricing',
      scope: 'homologation',
      revisionIds: [item.revision.id],
      documentUrl: 'https://aceites.example.invalid/familias/http',
      documentSha256: 'e'.repeat(64),
    }
    expect(
      (
        await app.handle(
          request('/catalog/admin/family-prices/approvals', body, {
            ...operatorHeaders,
            'x-auth-impersonator-id': randomUUID(),
          }),
        )
      ).status,
    ).toBe(403)
    // Autor declarado no corpo não substitui o ator autenticado da borda.
    const injected = await app.handle(
      request(
        '/catalog/admin/family-prices/approvals',
        { ...body, actorUserId: randomUUID() },
        operatorHeaders,
      ),
    )
    expect(injected.status).toBe(200)
    expect(await injected.json()).toMatchObject({ createdBy: operatorHeaders['x-auth-user-id'] })
    const accepted = await app.handle(
      request('/catalog/admin/family-prices/approvals', body, operatorHeaders),
    )
    expect(accepted.status).toBe(200)
    expect(await accepted.json()).toMatchObject({ createdBy: operatorHeaders['x-auth-user-id'] })
    const revoked = await app.handle(
      request(
        `/catalog/admin/family-prices/approvals/${body.approvalId}/revoke`,
        { reason: 'Documento substituído.' },
        operatorHeaders,
      ),
    )
    expect(revoked.status).toBe(200)
    expect(await revoked.json()).toMatchObject({ state: 'revoked' })
  })

  test('API de cotação/claim exige chamada interna e conserva o snapshot do fluxo real', async () => {
    const item = await active()
    const command = selection(item.offerId),
      app = httpApp()
    const path = '/catalog/internal/family-prices/quotes'
    const headers = { 'x-internal-token': 'family-prices-test-token' }
    expect((await app.handle(request(path, command))).status).toBe(401)
    expect(
      (await app.handle(request(path, command, { ...headers, 'x-auth-user-id': randomUUID() })))
        .status,
    ).toBe(403)
    const response = await app.handle(request(path, command, headers))
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ snapshot: { saleTotalCents: 319000 } })
    const accepted = await app.handle(
      request(
        `${path}/${command.quoteId}/claim`,
        {
          checkoutContextId: command.checkoutContextId,
          orderId: randomUUID(),
          coverage: noCoverage,
        },
        headers,
      ),
    )
    expect(accepted.status).toBe(200)
    expect(await accepted.json()).toMatchObject({
      quote: { snapshot: { id: command.quoteId, saleTotalCents: 319000 } },
    })
  })

  test('API antiga não altera preço, termos ou modelo da oferta familiar e não ativa sem qualificação própria', async () => {
    const item = await draftOffer()
    const offerRepo = new DrizzleOfferRepository(current().db),
      productRepo = new DrizzleProductRepository(current().db)
    const resolver = new ResolveOfferEntitlementsService(productRepo),
      logger = createLogger({ level: 'error' })
    const update = new UpdateOfferService(offerRepo, productRepo, resolver, logger)
    expect(
      await failureMessage(() => update.execute({ id: item.offerId, priceCents: 9 })),
    ).toContain('revisão comercial')
    expect(
      await failureMessage(() => update.execute({ id: item.offerId, content: null })),
    ).toContain('não pode ser retirado')
    expect(
      await failureMessage(() => update.execute({ id: item.offerId, status: 'active' })),
    ).toContain('qualificação')
    const create = new CreateOfferService(offerRepo, productRepo, resolver, logger)
    expect(
      await failureMessage(() =>
        create.execute({
          productId: item.productId,
          code: 'invalid-active-family',
          slug: 'invalid-active-family',
          name: 'Inválida',
          priceCents: 29700,
          status: 'active',
          content: { commerceModel: 'family_v2' },
        }),
      ),
    ).toContain('rascunho')
  })

  test('cotação que expira enquanto aguarda trava não é reservada com horário antigo', async () => {
    const item = await active()
    const selected = selection(item.offerId)
    const quote = await repository.quote(selected, now)
    let released: () => void = () => {
      throw new Error('Barreira ainda não preparada.')
    }
    let ready: () => void = () => {
      throw new Error('Barreira ainda não preparada.')
    }
    const release = new Promise<void>((resolve) => {
      released = resolve
    })
    const acquired = new Promise<void>((resolve) => {
      ready = resolve
    })
    let blockerPid: number | null = null
    const blocker = current().sql.begin(async (tx) => {
      await tx`select id from catalog.offers where id = ${item.offerId} for update`
      const rows = await tx`select pg_backend_pid() as pid`
      blockerPid = Number(rows[0]?.pid)
      if (!Number.isSafeInteger(blockerPid))
        throw new Error('Conexão da barreira não identificada.')
      ready()
      await release
    })
    await acquired
    let at = now,
      reads = 0,
      waiting = false
    const result = failureMessage(() =>
      repository.claim(
        {
          quoteId: selected.quoteId,
          checkoutContextId: selected.checkoutContextId,
          orderId: randomUUID(),
          coverage: noCoverage,
        },
        () => {
          reads++
          return at
        },
        true,
      ),
    )
    try {
      // Uma contagem de consultas pode acabar antes de claim abrir sua transação.
      // Esperar a dependência real desta barreira, com limite e sem busy polling.
      const deadline = performance.now() + 2000
      while (!waiting && performance.now() < deadline) {
        const rows = await current().sql`select exists(select 1 from pg_stat_activity
            where datname = current_database() and wait_event_type = 'Lock'
              and ${blockerPid} = any(pg_blocking_pids(pid))) as waiting`
        waiting = rows[0]?.waiting === true
        if (!waiting) await Bun.sleep(10)
      }
      at = new Date(quote.snapshot.expiresAt)
    } finally {
      released()
      await blocker
    }
    expect(await result).toContain('expirada')
    expect(waiting).toBe(true)
    expect(reads).toBe(1)
    expect(
      (
        await current()
          .db.select()
          .from(familyPricingQuotes)
          .where(eq(familyPricingQuotes.id, selected.quoteId))
      )[0]?.claimedOrderId,
    ).toBeNull()
  })

  test('a ação exige operador autenticado e disponibilidade explícita do ambiente', async () => {
    const route = '/catalog/admin/family-prices/activate-staging'
    const headers = {
      'x-internal-token': 'family-prices-test-token',
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      'x-auth-user-id': randomUUID(),
    }
    const body = {
      scope: 'homologation',
      revisionIds: Array.from({ length: 4 }, () => randomUUID()),
    }
    expect((await httpApp().handle(request(route, body, headers))).status).toBe(403)
    let calls = 0
    const app = httpApp(true, async (ids) => {
      calls++
      return { ids }
    })
    expect(
      (
        await app.handle(
          request(route, body, { ...headers, 'x-auth-impersonator-id': randomUUID() }),
        )
      ).status,
    ).toBe(403)
    expect(
      (await app.handle(request(route, body, { ...headers, 'x-auth-user-role': 'customer' })))
        .status,
    ).toBe(403)
    expect((await app.handle(request(route, body, headers))).status).toBe(200)
    expect(calls).toBe(1)
  })

  async function prepareStaging(bad = false, sale = false) {
    const receipt = await repository.prepareCatalog(preparationCommand(), now)
    const ids: string[] = []
    for (const offer of receipt.offers) {
      const revision = await repository.createDraft(
        {
          revisionId: randomUUID(),
          offerId: offer.id,
          expectedPreviousRevision: 0,
          sourceCode: offer.code,
          actorUserId: randomUUID(),
          terms: sale ? familySaleTerms : stagingTerms,
          guaranteeDays: 7,
        },
        now,
      )
      const register = (kind: 'pricing' | 'delivery_qualification') =>
        repository.registerApproval(
          {
            approvalId: randomUUID(),
            kind,
            scope: sale ? 'sale' : 'homologation',
            revisionIds: [revision.id],
            actorUserId: randomUUID(),
            ...(sale
              ? {
                  documentUrl: 'https://example.org/' + kind,
                  documentSha256: (kind === 'pricing' ? 'a' : 'b').repeat(64),
                }
              : stagingEvidence[kind]),
            ...(bad && ids.length === 3 ? { documentSha256: '0'.repeat(64) } : {}),
          },
          now,
        )
      await repository.publish(
        {
          operationId: randomUUID(),
          revisionId: revision.id,
          expectedHeadId: null,
          actorUserId: randomUUID(),
          pricingApprovalRecordRef: (await register('pricing')).id,
          deliveryQualificationRecordRef: (await register('delivery_qualification')).id,
        },
        now,
      )
      ids.push(revision.id)
    }
    return { ids, receipt }
  }
  for (const sale of [false, true]) {
    test(
      sale
        ? 'ativação de venda só com quatro revisões e escopo próprio'
        : 'os quatro aceites de teste não autorizam venda',
      async () => {
        const { ids } = await prepareStaging(false, sale)
        const destination = {
          RAILWAY_PROJECT_ID: '415d5a1c-5f75-432c-8445-b395d0977ce3',
          RAILWAY_ENVIRONMENT_ID: '19c212a5-85c0-493c-9630-a7a0569e8412',
          RAILWAY_ENVIRONMENT_NAME: 'production',
          RAILWAY_SERVICE_ID: '0e59f903-6bd8-4c3e-8792-34ea7479c13c',
          FAMILY_CHECKOUT_TERMS_VERSION: familySaleTerms.version,
        }
        const before = { ...process.env }
        try {
          Object.assign(process.env, destination)
          const activate = (selected = ids) => activateFamilySale(current().db, selected, now)
          await expect(activate(ids.slice(0, 3))).rejects.toThrow(/ativação/)
          if (!sale) {
            await expect(activate()).rejects.toThrow(/ativação/)
            expect(
              (await current().db.select().from(offers)).every((o) => o.status === 'draft'),
            ).toBe(true)
            return
          }
          await expect(activateFamilyStaging(current().db, ids, now)).rejects.toThrow(/homologação/)
          expect(await activate()).toMatchObject({ scope: 'sale', replay: false })
          expect(await activate()).toMatchObject({ scope: 'sale', replay: true })
        } finally {
          for (const key of Object.keys(destination)) {
            if (before[key] === undefined) delete process.env[key]
            else process.env[key] = before[key]
          }
        }
      },
    )
  }
  test('homologação atômica e idempotente cota base e uma criança extra nos dois prazos', async () => {
    const { ids, receipt } = await prepareStaging()
    const activate = (selected = ids) => activateFamilyStaging(current().db, selected, now)
    await expect(activate(ids.slice(1))).rejects.toThrow(/homologação/)
    const results = await Promise.all([activate(), activate()])
    expect(results.map((r) => r.replay).sort()).toEqual([false, true])
    for (const [period, total] of [
      ['mensal', 34690],
      ['12-meses', 372900],
    ] as const) {
      const items = receipt.offers
        .filter((o) => o.code.endsWith(`-${period}-v2`))
        .map((o) => ({ offerId: o.id, quantity: 1 }))
      const quote = await repository.quote(
        { quoteId: randomUUID(), checkoutContextId: randomUUID(), coverage: noCoverage, items },
        now,
      )
      expect(quote.snapshot.saleTotalCents).toBe(total)
      expect(quote.components).toHaveLength(2)
      expect(quote.components.every((c) => c.terms.sha256 === stagingTerms.sha256)).toBe(true)
    }
  })
  test('documento diferente em um aceite impede ativar o lote inteiro', async () => {
    const { ids } = await prepareStaging(true)
    await expect(activateFamilyStaging(current().db, ids, now)).rejects.toThrow(/homologação/)
    expect((await current().db.select().from(offers)).every((o) => o.status === 'draft')).toBe(true)
    expect((await current().db.select().from(products)).every((o) => o.status === 'draft')).toBe(
      true,
    )
  })

  function preparationCommand() {
    return {
      operationId: randomUUID(),
      actorUserId: randomUUID(),
      expectedSourceSha256: familyCatalogSourceView(randomUUID, now).sourceSha256,
    }
  }

  test('preparação concorrente cria dois produtos e quatro ofertas gerais em rascunho, sem preço publicado', async () => {
    const command = preparationCommand()
    const [left, right] = await Promise.all([
      repository.prepareCatalog(command, now),
      repository.prepareCatalog(command, now),
    ])
    expect(right).toEqual(left)
    expect(left.products).toHaveLength(2)
    expect(left.offers).toHaveLength(4)
    expect(left.products.every((item) => item.created)).toBe(true)
    expect(left.offers.every((item) => item.created)).toBe(true)
    const productRows = await current().db.select().from(products)
    const offerRows = await current().db.select().from(offers)
    expect(
      productRows.every(
        (row) => row.status === 'draft' && row.fulfillment === null && row.primaryOfferId === null,
      ),
    ).toBe(true)
    expect(
      offerRows.every(
        (row) => row.status === 'draft' && row.content?.commerceModel === 'family_v2',
      ),
    ).toBe(true)
    expect(await current().db.select().from(familyPriceHeads)).toHaveLength(0)
    expect(await current().db.select().from(familyPriceRevisions)).toHaveLength(0)
    const annual = offerRows.find((row) => row.code === 'familia-completa-12-meses-v2')
    expect(annual).toMatchObject({
      priceCents: 319000,
      pricingMode: 'one_time',
      billingIntervalMonths: null,
      accessMode: 'fixed',
      accessDurationValue: 12,
    })
    expect((await current().db.select().from(familyCatalogPreparations))[0]?.actorUserId).toBe(
      command.actorUserId,
    )
  })

  test('nova preparação encontra os cadastros sem reprecificar nem reativar ofertas editadas', async () => {
    const first = await repository.prepareCatalog(preparationCommand(), now)
    const offerId = first.offers[0]?.id
    if (!offerId) throw new Error('Oferta ausente.')
    await current()
      .db.update(offers)
      .set({ priceCents: 12345, status: 'paused' })
      .where(eq(offers.id, offerId))
    const next = await repository.prepareCatalog(
      preparationCommand(),
      new Date(now.getTime() + 1_000),
    )
    expect(next.products.every((item) => !item.created)).toBe(true)
    expect(next.offers.every((item) => !item.created)).toBe(true)
    expect(
      (await current().db.select().from(offers).where(eq(offers.id, offerId)))[0],
    ).toMatchObject({ priceCents: 12345, status: 'paused' })
    expect(await current().db.select().from(offers)).toHaveLength(4)
  })

  test('colisão tardia desfaz todos os cadastros novos e conserva a oferta alheia', async () => {
    const source = familyCatalogSourceView(randomUUID, now)
    const last = source.offers.at(-1)
    if (!last) throw new Error('Fonte vazia.')
    const foreign = await draftOffer(last.code)
    expect(
      await failureMessage(() => repository.prepareCatalog(preparationCommand(), now)),
    ).toContain('outro cadastro')
    expect(await current().db.select().from(products)).toHaveLength(1)
    expect(await current().db.select().from(offers)).toHaveLength(1)
    expect(await current().db.select().from(familyCatalogPreparations)).toHaveLength(0)
    expect((await current().db.select().from(offers))[0]?.id).toBe(foreign.offerId)
  })

  test('fonte desatualizada ou replay com autor diferente não muda o catálogo', async () => {
    const command = preparationCommand()
    expect(
      await failureMessage(() =>
        repository.prepareCatalog({ ...command, expectedSourceSha256: 'f'.repeat(64) }, now),
      ),
    ).toContain('fonte de preços mudou')
    expect(await current().db.select().from(products)).toHaveLength(0)
    const receipt = await repository.prepareCatalog(command, now)
    expect(
      await failureMessage(() =>
        repository.prepareCatalog({ ...command, actorUserId: randomUUID() }, now),
      ),
    ).toContain('outro comando')
    expect(await repository.prepareCatalog(command, new Date(now.getTime() + 1_000))).toEqual(
      receipt,
    )
  })

  test('fonte e preparo administrativos exigem gestão e não recebem preço ou autor pelo body', async () => {
    const app = httpApp(false)
    const headers = {
      'x-internal-token': 'family-prices-test-token',
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      'x-auth-user-id': randomUUID(),
    }
    const path = '/catalog/admin/family-prices/source'
    expect((await app.handle(new Request(`http://test${path}`))).status).toBe(401)
    expect(
      (
        await app.handle(
          new Request(`http://test${path}`, {
            headers: { ...headers, 'x-auth-user-role': 'staff' },
          }),
        )
      ).status,
    ).toBe(403)
    const response = await app.handle(new Request(`http://test${path}`, { headers }))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const source = FamilyCatalogSourceViewSchema.parse(await response.json())
    expect(source.offers).toHaveLength(4)
    expect(source.approvalState).toBe('hypothesis')
    const body = { operationId: randomUUID(), expectedSourceSha256: source.sourceSha256 }
    const prepared = await app.handle(
      request('/catalog/admin/family-prices/prepare', body, headers),
    )
    expect(prepared.status).toBe(200)
    expect((await current().db.select().from(familyCatalogPreparations))[0]?.actorUserId).toBe(
      headers['x-auth-user-id'],
    )
    expect(
      (
        await app.handle(
          request(
            '/catalog/admin/family-prices/prepare',
            { ...body, actorUserId: randomUUID(), priceCents: 1 },
            headers,
          ),
        )
      ).status,
    ).toBe(200)
    // Elysia normaliza campos extras; a autoridade continua no ator da borda e na fonte.
    expect((await current().db.select().from(familyCatalogPreparations))[0]?.actorUserId).toBe(
      headers['x-auth-user-id'],
    )
    expect(
      (
        await current()
          .db.select()
          .from(offers)
          .where(eq(offers.code, 'familia-completa-12-meses-v2'))
      )[0]?.priceCents,
    ).toBe(319000)
  })
  test('escopo da cotação lê só as bibliotecas persistidas no contexto, sem claim ou expiração artificial do replay', async () => {
    const library = await active(libraryCode(schoolLibrary, '12-meses')),
      command = selection(library.offerId),
      quote = await repository.quote(command, now),
      request = { quoteId: command.quoteId, checkoutContextId: command.checkoutContextId }
    expect(await repository.scope(request)).toEqual({ ...request, libraries: ['school'] })
    const [before] = await current()
      .db.select()
      .from(familyPricingQuotes)
      .where(eq(familyPricingQuotes.id, command.quoteId))
    expect(before?.claimedOrderId).toBeNull()
    expect(before?.document).toEqual(quote)
    const wrong = await repository.scope({ ...request, checkoutContextId: randomUUID() }).then(
      () => null,
      (error: unknown) => error,
    )
    expect(wrong).toMatchObject({ code: 'FAMILY_QUOTE_NOT_FOUND' })
    const [after] = await current()
      .db.select()
      .from(familyPricingQuotes)
      .where(eq(familyPricingQuotes.id, command.quoteId))
    expect(after).toEqual(before)
  })
})
