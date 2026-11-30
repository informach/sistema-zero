import {
  FamilyPricingQuoteSchema,
  FamilyQuoteClaimSchema,
  type PrepareFamilyCatalogCommand,
} from '@sistemazero/core/family-commerce'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import type { FamilyPricingRepository } from '../../../domain/ports/family-pricing-repository.port'
import {
  buildFamilyQuote,
  type ClaimFamilyQuote,
  ClaimFamilyQuoteSchema,
  type FamilyPriceDraftCommand,
  FamilyPriceDraftCommandSchema,
  type FamilyPriceRevision,
  FamilyPriceRevisionSchema,
  FamilyPricingError,
  type PublishFamilyPrice,
  PublishFamilyPriceSchema,
  type QuoteFamilyPrices,
  QuoteFamilyPricesSchema,
  type WithdrawFamilyPrice,
  WithdrawFamilyPriceSchema,
} from '../../../domain/pricing/family-price-revision'
import { buildFamilyPriceDrafts } from '../../../domain/pricing/pricing-table'
import type { Database } from './db'
import { prepareFamilyCatalog } from './family-catalog.repository'
import {
  familyPriceHeads,
  familyPricePublications,
  familyPriceRevisions,
  familyPricingQuotes,
  offers,
  products,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
async function lock(tx: Transaction, key: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`)
}
function conflict(message: string): never {
  throw new FamilyPricingError('FAMILY_PRICE_CONFLICT', message)
}
function unavailable(message: string): never {
  throw new FamilyPricingError('FAMILY_PRICE_UNAVAILABLE', message)
}
function validClock(now: Date) {
  if (!Number.isFinite(now.getTime())) throw new Error('Relógio comercial inválido.')
}
function offerPricing(revision: FamilyPriceRevision) {
  const price = revision.draft.schedule.bands[0]?.unitPriceCents
  if (price === undefined || price <= 0 || price > 2_147_483_647)
    unavailable('Preço unitário fora do limite da oferta.')
  return {
    priceCents: price,
    currency: 'BRL',
    pricingMode: revision.draft.pricingMode,
    billingIntervalMonths: revision.draft.billingIntervalMonths,
    accessMode: revision.draft.accessPolicy.mode,
    accessDurationValue:
      revision.draft.accessPolicy.mode === 'fixed' ? revision.draft.accessPolicy.months : null,
    accessDurationUnit: revision.draft.accessPolicy.mode === 'fixed' ? 'months' : null,
    installmentsMax: 1,
    trialDays: null,
    guaranteeDays: revision.guaranteeDays === 0 ? null : revision.guaranteeDays,
  } as const
}
function assertSellable(
  offer: typeof offers.$inferSelect,
  product: typeof products.$inferSelect,
  now: Date,
) {
  if (
    offer.content?.commerceModel !== 'family_v2' ||
    offer.status !== 'active' ||
    product.status !== 'active' ||
    product.audience !== 'kids' ||
    (offer.availableFrom !== null && offer.availableFrom > now) ||
    (offer.availableUntil !== null && offer.availableUntil <= now)
  )
    unavailable('Esta oferta familiar não está disponível no momento.')
}
function assertAligned(offer: typeof offers.$inferSelect, revision: FamilyPriceRevision) {
  const expected = offerPricing(revision)
  if (
    offer.priceCents !== expected.priceCents ||
    offer.currency !== expected.currency ||
    offer.pricingMode !== expected.pricingMode ||
    offer.billingIntervalMonths !== expected.billingIntervalMonths ||
    offer.accessMode !== expected.accessMode ||
    offer.accessDurationValue !== expected.accessDurationValue ||
    offer.accessDurationUnit !== expected.accessDurationUnit ||
    offer.installmentsMax !== 1 ||
    offer.trialDays !== null ||
    (offer.guaranteeDays ?? 0) !== revision.guaranteeDays ||
    offer.content?.checkoutTerms?.version !== revision.terms.version ||
    offer.content.checkoutTerms.url !== revision.terms.documentUrl
  )
    unavailable('A oferta diverge da revisão comercial publicada.')
}

export class DrizzleFamilyPricingRepository implements FamilyPricingRepository {
  constructor(
    private readonly db: Database,
    private readonly options: {
      newId: () => string
      quoteTtlSeconds: number
      checkoutTermsVersion: string | null
    },
  ) {}

  prepareCatalog(command: PrepareFamilyCatalogCommand, now: Date) {
    return prepareFamilyCatalog(this.db, this.options.newId, command, now)
  }

  async createDraft(input: FamilyPriceDraftCommand, now: Date) {
    const command = FamilyPriceDraftCommandSchema.parse(input)
    validClock(now)
    const requestHash = sha256Hex(JSON.stringify(command))
    return this.db.transaction(async (tx) => {
      await lock(tx, `family-price-draft:${command.revisionId}`)
      await lock(tx, `family-price-offer:${command.offerId}`)
      const [previous] = await tx
        .select()
        .from(familyPriceRevisions)
        .where(eq(familyPriceRevisions.id, command.revisionId))
      if (previous) {
        if (previous.requestHash !== requestHash)
          conflict('Identidade de revisão já usada com outros parâmetros.')
        return FamilyPriceRevisionSchema.parse(previous.document)
      }
      const [offer] = await tx
        .select()
        .from(offers)
        .where(eq(offers.id, command.offerId))
        .for('update')
      if (
        offer?.content?.commerceModel !== 'family_v2' ||
        offer.code !== command.sourceCode ||
        offer.status === 'archived'
      )
        unavailable('Use uma oferta familiar própria com o código da fonte comercial.')
      const [product] = await tx.select().from(products).where(eq(products.id, offer.productId))
      if (product?.audience !== 'kids' || product.status === 'archived')
        unavailable('Produto familiar indisponível.')
      const [latest] = await tx
        .select({ revision: familyPriceRevisions.revision })
        .from(familyPriceRevisions)
        .where(eq(familyPriceRevisions.offerId, offer.id))
        .orderBy(desc(familyPriceRevisions.revision))
        .limit(1)
      if ((latest?.revision ?? 0) !== command.expectedPreviousRevision)
        conflict('Existe outra revisão; atualize antes de criar o rascunho.')
      const revision = command.expectedPreviousRevision + 1
      const draft = buildFamilyPriceDrafts({
        version: revision,
        validFrom: now.toISOString(),
        scheduleIdForCode: () => this.options.newId(),
      }).find((item) => item.code === command.sourceCode)
      if (!draft) unavailable('Código não existe na fonte familiar empacotada.')
      const document = FamilyPriceRevisionSchema.parse({
        id: command.revisionId,
        offerId: offer.id,
        productId: offer.productId,
        description: offer.name,
        revision,
        draft,
        terms: command.terms,
        guaranteeDays: command.guaranteeDays,
        createdAt: now.toISOString(),
        createdBy: command.actorUserId,
      })
      await tx.insert(familyPriceRevisions).values({
        id: document.id,
        offerId: document.offerId,
        productId: document.productId,
        revision,
        requestHash,
        document,
        state: 'draft',
        createdAt: now,
      })
      return document
    })
  }

  async publish(input: PublishFamilyPrice, now: Date) {
    const command = PublishFamilyPriceSchema.parse(input)
    validClock(now)
    const requestHash = sha256Hex(JSON.stringify({ kind: 'publish', command }))
    return this.db.transaction(async (tx) => {
      await lock(tx, `family-price-publication:${command.operationId}`)
      const [old] = await tx
        .select()
        .from(familyPricePublications)
        .where(eq(familyPricePublications.operationId, command.operationId))
      if (old && old.requestHash !== requestHash)
        conflict('Operação de publicação já usada com outro comando.')
      const [found] = await tx
        .select()
        .from(familyPriceRevisions)
        .where(eq(familyPriceRevisions.id, command.revisionId))
      if (!found) unavailable('Revisão não encontrada.')
      if (old) return FamilyPriceRevisionSchema.parse(found.document)
      await lock(tx, `family-price-offer:${found.offerId}`)
      const [offer] = await tx
        .select()
        .from(offers)
        .where(eq(offers.id, found.offerId))
        .for('update')
      const [row] = await tx
        .select()
        .from(familyPriceRevisions)
        .where(eq(familyPriceRevisions.id, found.id))
        .for('update')
      if (
        row?.state !== 'draft' ||
        offer?.content?.commerceModel !== 'family_v2' ||
        offer.status === 'archived'
      )
        unavailable('Revisão não está pronta para publicação.')
      const [head] = await tx
        .select()
        .from(familyPriceHeads)
        .where(eq(familyPriceHeads.offerId, offer.id))
      if ((head?.revisionId ?? null) !== command.expectedHeadId)
        conflict('A revisão publicada mudou; confira a nova versão.')
      if (head) {
        const [current] = await tx
          .select({ revision: familyPriceRevisions.revision })
          .from(familyPriceRevisions)
          .where(eq(familyPriceRevisions.id, head.revisionId))
        if (!current || row.revision <= current.revision)
          conflict('Publicação não retrocede para revisão anterior.')
      }
      const document = FamilyPriceRevisionSchema.parse(row.document)
      await tx
        .update(offers)
        .set({
          ...offerPricing(document),
          compareAtPriceCents: null,
          content: {
            ...offer.content,
            checkoutTerms: { version: document.terms.version, url: document.terms.documentUrl },
            paymentMethods:
              document.draft.pricingMode === 'subscription' ? ['card'] : ['pix', 'card'],
          },
          version: sql`${offers.version} + 1`,
          updatedAt: now,
        })
        .where(eq(offers.id, offer.id))
      await tx
        .update(familyPriceRevisions)
        .set({ state: 'published' })
        .where(eq(familyPriceRevisions.id, row.id))
      await tx
        .insert(familyPriceHeads)
        .values({ offerId: offer.id, revisionId: row.id })
        .onConflictDoUpdate({ target: familyPriceHeads.offerId, set: { revisionId: row.id } })
      await tx.insert(familyPricePublications).values({
        operationId: command.operationId,
        revisionId: row.id,
        kind: 'publish',
        actorUserId: command.actorUserId,
        requestHash,
        details: { ...command },
        happenedAt: now,
      })
      return document
    })
  }

  async withdraw(input: WithdrawFamilyPrice, now: Date) {
    const command = WithdrawFamilyPriceSchema.parse(input)
    validClock(now)
    const requestHash = sha256Hex(JSON.stringify({ kind: 'withdraw', command }))
    await this.db.transaction(async (tx) => {
      await lock(tx, `family-price-publication:${command.operationId}`)
      const [old] = await tx
        .select()
        .from(familyPricePublications)
        .where(eq(familyPricePublications.operationId, command.operationId))
      if (old) {
        if (old.requestHash !== requestHash) conflict('Operação já usada com outro comando.')
        return
      }
      const [found] = await tx
        .select()
        .from(familyPriceRevisions)
        .where(eq(familyPriceRevisions.id, command.revisionId))
      if (!found) unavailable('Revisão não encontrada.')
      await lock(tx, `family-price-offer:${found.offerId}`)
      const [row] = await tx
        .select()
        .from(familyPriceRevisions)
        .where(eq(familyPriceRevisions.id, found.id))
        .for('update')
      if (!row || row.state === 'withdrawn') conflict('Revisão já retirada.')
      await tx
        .update(familyPriceRevisions)
        .set({ state: 'withdrawn' })
        .where(eq(familyPriceRevisions.id, row.id))
      await tx.insert(familyPricePublications).values({
        operationId: command.operationId,
        revisionId: row.id,
        kind: 'withdraw',
        actorUserId: command.actorUserId,
        requestHash,
        details: { ...command },
        happenedAt: now,
      })
    })
  }

  async quote(input: QuoteFamilyPrices, now: Date) {
    const command = QuoteFamilyPricesSchema.parse(input)
    validClock(now)
    const checkoutTermsVersion = this.options.checkoutTermsVersion
    if (checkoutTermsVersion === null)
      throw new FamilyPricingError(
        'FAMILY_PRICING_NOT_CONFIGURED',
        'Termos do checkout familiar ainda não configurados.',
      )
    const requestHash = sha256Hex(JSON.stringify(command))
    return this.db.transaction(async (tx) => {
      await lock(tx, `family-price-quote:${command.quoteId}`)
      const [previous] = await tx
        .select()
        .from(familyPricingQuotes)
        .where(eq(familyPricingQuotes.id, command.quoteId))
      if (previous) {
        if (previous.requestHash !== requestHash)
          conflict('Cotação já usada com outra seleção ou contexto.')
        if (previous.expiresAt <= now)
          throw new FamilyPricingError(
            'FAMILY_QUOTE_EXPIRED',
            'Cotação expirada; solicite uma nova seleção.',
          )
        return FamilyPricingQuoteSchema.parse(previous.document)
      }
      const selected = await tx
        .select()
        .from(offers)
        .where(
          inArray(
            offers.id,
            command.items.map((item) => item.offerId),
          ),
        )
        .orderBy(asc(offers.id))
        .for('update')
      if (selected.length !== command.items.length) unavailable('Uma oferta não está disponível.')
      const revisions: FamilyPriceRevision[] = []
      for (const offer of selected) {
        const [product] = await tx.select().from(products).where(eq(products.id, offer.productId))
        if (!product) unavailable('Produto não disponível.')
        assertSellable(offer, product, now)
        const [row] = await tx
          .select({ document: familyPriceRevisions.document, state: familyPriceRevisions.state })
          .from(familyPriceHeads)
          .innerJoin(familyPriceRevisions, eq(familyPriceHeads.revisionId, familyPriceRevisions.id))
          .where(eq(familyPriceHeads.offerId, offer.id))
        if (row?.state !== 'published') unavailable('Oferta sem preço publicado e qualificado.')
        const revision = FamilyPriceRevisionSchema.parse(row.document)
        assertAligned(offer, revision)
        revisions.push(revision)
      }
      const ends = selected.flatMap((offer) =>
        offer.availableUntil === null ? [] : [offer.availableUntil.getTime()],
      )
      const document = buildFamilyQuote(command, revisions, {
        now,
        ttlSeconds: this.options.quoteTtlSeconds,
        availabilityEndsAt: ends.length ? new Date(Math.min(...ends)).toISOString() : null,
        checkoutTermsVersion,
        newId: this.options.newId,
      })
      await tx.insert(familyPricingQuotes).values({
        id: command.quoteId,
        checkoutContextId: command.checkoutContextId,
        requestHash,
        document,
        expiresAt: new Date(document.snapshot.expiresAt),
      })
      return document
    })
  }

  async claim(input: ClaimFamilyQuote, clock: () => Date, allowNew: boolean) {
    const command = ClaimFamilyQuoteSchema.parse(input)
    return this.db.transaction(async (tx) => {
      await lock(tx, `family-price-order:${command.orderId}`)
      await lock(tx, `family-price-quote:${command.quoteId}`)
      const [row] = await tx
        .select()
        .from(familyPricingQuotes)
        .where(
          and(
            eq(familyPricingQuotes.id, command.quoteId),
            eq(familyPricingQuotes.checkoutContextId, command.checkoutContextId),
          ),
        )
        .for('update')
      if (!row)
        throw new FamilyPricingError(
          'FAMILY_QUOTE_NOT_FOUND',
          'Cotação não encontrada neste contexto.',
        )
      const quote = FamilyPricingQuoteSchema.parse(row.document)
      const [claimedOrder] = await tx
        .select({ id: familyPricingQuotes.id })
        .from(familyPricingQuotes)
        .where(eq(familyPricingQuotes.claimedOrderId, command.orderId))
        .limit(1)
      if (claimedOrder && claimedOrder.id !== row.id)
        throw new FamilyPricingError('FAMILY_QUOTE_CLAIMED', 'Este pedido já usa outra cotação.')
      if (row.claimedOrderId !== null && row.claimedOrderId !== command.orderId)
        throw new FamilyPricingError(
          'FAMILY_QUOTE_CLAIMED',
          'Esta cotação já pertence a outro pedido.',
        )
      if (row.claimedOrderId !== null && row.claimedAt !== null)
        return {
          quote,
          claim: FamilyQuoteClaimSchema.parse({
            ...command,
            claimedAt: row.claimedAt.toISOString(),
          }),
        }
      if (!allowNew)
        throw new FamilyPricingError(
          'FAMILY_COMMERCE_DISABLED',
          'Novas contratações familiares ainda não foram liberadas.',
        )
      const selected = await tx
        .select()
        .from(offers)
        .where(
          inArray(
            offers.id,
            quote.components.map((component) => component.offerId),
          ),
        )
        .orderBy(asc(offers.id))
        .for('update')
      if (selected.length !== quote.components.length)
        unavailable('Uma oferta não está mais disponível.')
      const revisions = await tx
        .select()
        .from(familyPriceRevisions)
        .where(
          inArray(
            familyPriceRevisions.id,
            quote.components.map((component) => component.priceRevisionId),
          ),
        )
        .orderBy(asc(familyPriceRevisions.id))
        .for('update')
      if (
        revisions.length !== quote.components.length ||
        revisions.some((revision) => revision.state !== 'published')
      )
        unavailable('Revisão comercial retirada; solicite nova cotação.')
      const productRows = await tx
        .select()
        .from(products)
        .where(
          inArray(
            products.id,
            selected.map((offer) => offer.productId),
          ),
        )
      const byProduct = new Map(productRows.map((product) => [product.id, product]))
      // Avaliar a validade depois de adquirir as travas, não com a hora anterior à espera.
      const now = clock()
      validClock(now)
      if (now < new Date(quote.snapshot.quotedAt))
        conflict('Relógio anterior à emissão da cotação.')
      if (row.expiresAt <= now)
        throw new FamilyPricingError(
          'FAMILY_QUOTE_EXPIRED',
          'Cotação expirada; solicite uma nova seleção.',
        )
      for (const offer of selected) {
        const product = byProduct.get(offer.productId)
        if (!product) unavailable('Produto indisponível.')
        assertSellable(offer, product, now)
      }
      const claim = FamilyQuoteClaimSchema.parse({ ...command, claimedAt: now.toISOString() })
      await tx
        .update(familyPricingQuotes)
        .set({ claimedOrderId: command.orderId, claimedAt: now })
        .where(eq(familyPricingQuotes.id, row.id))
      return { quote, claim }
    })
  }
}
