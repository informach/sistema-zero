import {
  type FamilyPriceApproval,
  FamilyPriceApprovalSchema,
  FamilyPricingQuoteSchema,
  type FamilyPricingStateView,
  FamilyPricingStateViewSchema,
  FamilyQuoteClaimSchema,
  type FamilyQuoteScopeRequest,
  FamilyQuoteScopeRequestSchema,
  familyQuoteLibraryScope,
  type PrepareFamilyCatalogCommand,
} from '@sistemazero/core/family-commerce'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import type { FamilyPricingRepository } from '../../../domain/ports/family-pricing-repository.port'
import {
  approvalRefusal,
  type RegisterFamilyPriceApproval,
  RegisterFamilyPriceApprovalSchema,
  type RevokeFamilyPriceApproval,
  RevokeFamilyPriceApprovalSchema,
} from '../../../domain/pricing/family-price-approval'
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
import { familyQuoteIneligibility } from '../../../domain/pricing/family-quote-eligibility'
import { buildFamilyPriceDrafts, familyPricingSource } from '../../../domain/pricing/pricing-table'
import type { Database } from './db'
import { prepareFamilyCatalog } from './family-catalog.repository'
import {
  familyPriceApprovals,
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
function approvalInvalid(message: string): never {
  throw new FamilyPricingError('FAMILY_PRICE_APPROVAL_INVALID', message)
}
function unavailable(message: string): never {
  throw new FamilyPricingError('FAMILY_PRICE_UNAVAILABLE', message)
}
/**
 * Cotação gravada antes do contrato atual (sem cobertura/unidade/renovação) não é reaproveitada:
 * toda cotação vale no máximo uma hora e nenhuma venda familiar foi ligada antes dessa mudança.
 */
function storedQuote(document: unknown) {
  const parsed = FamilyPricingQuoteSchema.safeParse(document)
  if (!parsed.success)
    throw new FamilyPricingError(
      'FAMILY_QUOTE_EXPIRED',
      'Cotação de uma versão anterior; solicite uma nova seleção.',
    )
  return parsed.data
}
function approvalView(row: typeof familyPriceApprovals.$inferSelect): FamilyPriceApproval {
  return FamilyPriceApprovalSchema.parse({
    id: row.id,
    kind: row.kind,
    scope: row.scope,
    sourceSha256: row.sourceSha256,
    revisionIds: row.revisionIds,
    offerIds: row.offerIds,
    documentUrl: row.documentUrl,
    documentSha256: row.documentSha256,
    createdBy: row.actorUserId,
    createdAt: row.createdAt.toISOString(),
    state: row.state,
    revokedAt: row.revokedAt?.toISOString() ?? null,
    revokedBy: row.revokedBy,
    revokeReason: row.revokeReason,
  })
}
/** Head com preço e termos próprios: aparece mesmo fora das revisões listadas. */
function headView(row: typeof familyPriceRevisions.$inferSelect) {
  const document = FamilyPriceRevisionSchema.parse(row.document)
  return {
    revisionId: row.id,
    revision: row.revision,
    state: row.state,
    priceCents: document.draft.schedule.bands[0]?.unitPriceCents ?? 0,
    termsVersion: document.terms.version,
  }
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
      if (command.pricingApprovalRecordRef === command.deliveryQualificationRecordRef)
        approvalInvalid('Preço e entrega exigem aceites distintos.')
      // Trava os aceites: revogação concorrente espera esta publicação terminar.
      const approvals = new Map(
        (
          await tx
            .select()
            .from(familyPriceApprovals)
            .where(
              inArray(familyPriceApprovals.id, [
                command.pricingApprovalRecordRef,
                command.deliveryQualificationRecordRef,
              ]),
            )
            .orderBy(asc(familyPriceApprovals.id))
            .for('update')
        ).map((approval) => [approval.id, approvalView(approval)]),
      )
      for (const [ref, kind] of [
        [command.pricingApprovalRecordRef, 'pricing'],
        [command.deliveryQualificationRecordRef, 'delivery_qualification'],
      ] as const) {
        const refusal = approvalRefusal(approvals.get(ref), { kind, revisionId: row.id })
        if (refusal) approvalInvalid(refusal)
      }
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

  async registerApproval(input: RegisterFamilyPriceApproval, now: Date) {
    const command = RegisterFamilyPriceApprovalSchema.parse(input)
    validClock(now)
    const requestHash = sha256Hex(JSON.stringify({ kind: 'approval', command }))
    return this.db.transaction(async (tx) => {
      await lock(tx, `family-price-approval:${command.approvalId}`)
      const [previous] = await tx
        .select()
        .from(familyPriceApprovals)
        .where(eq(familyPriceApprovals.id, command.approvalId))
      if (previous) {
        if (previous.requestHash !== requestHash)
          conflict('Identidade de aceite já usada com outro registro.')
        return approvalView(previous)
      }
      // O aceite cobre revisões exatas; oferta e fonte saem delas, não do pedido.
      const covered = await tx
        .select({
          revision: familyPriceRevisions,
          status: offers.status,
          content: offers.content,
        })
        .from(familyPriceRevisions)
        .innerJoin(offers, eq(offers.id, familyPriceRevisions.offerId))
        .where(inArray(familyPriceRevisions.id, command.revisionIds))
      if (
        covered.length !== command.revisionIds.length ||
        covered.some(
          (item) =>
            item.content?.commerceModel !== 'family_v2' ||
            item.status === 'archived' ||
            item.revision.state === 'withdrawn',
        )
      )
        unavailable('O aceite só cobre revisões vigentes de ofertas familiares preparadas.')
      const sources = new Set(
        covered.map((item) => {
          const document = FamilyPriceRevisionSchema.parse(item.revision.document)
          return document.draft.provenance.kind === 'source'
            ? document.draft.provenance.sourceSha256
            : ''
        }),
      )
      const [sourceSha256] = sources
      if (sources.size !== 1 || !sourceSha256)
        unavailable('Um aceite cobre revisões de uma única versão da tabela de preços.')
      const offerIds = [...new Set(covered.map((item) => item.revision.offerId))]
      const [row] = await tx
        .insert(familyPriceApprovals)
        .values({
          id: command.approvalId,
          kind: command.kind,
          scope: command.scope,
          sourceSha256,
          revisionIds: [...command.revisionIds],
          offerIds,
          documentUrl: command.documentUrl,
          documentSha256: command.documentSha256,
          actorUserId: command.actorUserId,
          requestHash,
          state: 'active',
          createdAt: now,
        })
        .returning()
      if (!row) throw new Error('Aceite não gravado.')
      return approvalView(row)
    })
  }

  async revokeApproval(input: RevokeFamilyPriceApproval, now: Date) {
    const command = RevokeFamilyPriceApprovalSchema.parse(input)
    validClock(now)
    return this.db.transaction(async (tx) => {
      await lock(tx, `family-price-approval:${command.approvalId}`)
      const [row] = await tx
        .select()
        .from(familyPriceApprovals)
        .where(eq(familyPriceApprovals.id, command.approvalId))
        .for('update')
      if (!row) unavailable('Aceite não encontrado.')
      if (row.state === 'revoked') {
        // Retry da mesma revogação devolve o registro; outra revogação conflita.
        if (row.revokedBy === command.actorUserId && row.revokeReason === command.reason)
          return approvalView(row)
        conflict('Aceite já revogado.')
      }
      const [updated] = await tx
        .update(familyPriceApprovals)
        .set({
          state: 'revoked',
          revokedAt: now,
          revokedBy: command.actorUserId,
          revokeReason: command.reason,
        })
        .where(eq(familyPriceApprovals.id, row.id))
        .returning()
      if (!updated) throw new Error('Revogação não gravada.')
      return approvalView(updated)
    })
  }

  /** Leitura administrativa consistente (uma transação), sem dados de pedido ou comprador. */
  async state(now: Date): Promise<FamilyPricingStateView> {
    validClock(now)
    // SQL cru com postgres.js: Date vira texto ISO na escrita (ver CLAUDE.md do hub).
    const nowIso = now.toISOString()
    return this.db.transaction(
      async (tx) => {
        const rows = await tx
          .select({ offer: offers, product: products })
          .from(offers)
          .innerJoin(products, eq(products.id, offers.productId))
          .where(sql`${offers.content}->>'commerceModel' = 'family_v2'`)
          .orderBy(asc(offers.code))
          .limit(100)
        const offerIds = rows.map((row) => row.offer.id)
        const revisions = offerIds.length
          ? await tx
              .select()
              .from(familyPriceRevisions)
              .where(inArray(familyPriceRevisions.offerId, offerIds))
              .orderBy(desc(familyPriceRevisions.revision))
          : []
        const heads = offerIds.length
          ? await tx
              .select()
              .from(familyPriceHeads)
              .where(inArray(familyPriceHeads.offerId, offerIds))
          : []
        const publications = offerIds.length
          ? await tx
              .select({
                publication: familyPricePublications,
                offerId: familyPriceRevisions.offerId,
              })
              .from(familyPricePublications)
              .innerJoin(
                familyPriceRevisions,
                eq(familyPriceRevisions.id, familyPricePublications.revisionId),
              )
              .where(inArray(familyPriceRevisions.offerId, offerIds))
              // No mesmo instante, a retirada de uma revisão é posterior à sua publicação.
              .orderBy(
                desc(familyPricePublications.happenedAt),
                desc(sql`${familyPricePublications.kind} = 'withdraw'`),
              )
          : []
        const approvals = await tx
          .select()
          .from(familyPriceApprovals)
          .orderBy(desc(familyPriceApprovals.createdAt))
          .limit(100)
        const [quotes] = await tx
          .select({
            open: sql<number>`count(*) filter (where ${familyPricingQuotes.claimedOrderId} is null and ${familyPricingQuotes.expiresAt} > ${nowIso})`.mapWith(
              Number,
            ),
            claimed:
              sql<number>`count(*) filter (where ${familyPricingQuotes.claimedOrderId} is not null)`.mapWith(
                Number,
              ),
            expired:
              sql<number>`count(*) filter (where ${familyPricingQuotes.claimedOrderId} is null and ${familyPricingQuotes.expiresAt} <= ${nowIso})`.mapWith(
                Number,
              ),
          })
          .from(familyPricingQuotes)
        const headByOffer = new Map(heads.map((head) => [head.offerId, head.revisionId]))
        return FamilyPricingStateViewSchema.parse({
          generatedAt: now.toISOString(),
          sourceSha256: familyPricingSource().sourceSha256,
          offers: rows.map(({ offer, product }) => {
            const own = revisions.filter((revision) => revision.offerId === offer.id)
            const headId = headByOffer.get(offer.id) ?? null
            const head = own.find((revision) => revision.id === headId)
            return {
              offerId: offer.id,
              productId: product.id,
              code: offer.code,
              name: offer.name,
              offerStatus: offer.status,
              productStatus: product.status,
              offerVersion: offer.version,
              offerPriceCents: offer.priceCents,
              latestRevision: own[0]?.revision ?? 0,
              head: head ? headView(head) : null,
              revisions: own.slice(0, 20).map((row) => {
                const document = FamilyPriceRevisionSchema.parse(row.document)
                return {
                  id: row.id,
                  revision: row.revision,
                  state: row.state,
                  priceCents: document.draft.schedule.bands[0]?.unitPriceCents ?? 0,
                  sourceSha256:
                    document.draft.provenance.kind === 'source'
                      ? document.draft.provenance.sourceSha256
                      : document.draft.provenance.baseSourceSha256,
                  termsVersion: document.terms.version,
                  termsUrl: document.terms.documentUrl,
                  guaranteeDays: document.guaranteeDays,
                  createdAt: row.createdAt.toISOString(),
                  createdBy: document.createdBy,
                }
              }),
              publications: publications
                .filter((item) => item.offerId === offer.id)
                .slice(0, 20)
                .map(({ publication }) => ({
                  operationId: publication.operationId,
                  revisionId: publication.revisionId,
                  kind: publication.kind,
                  actorUserId: publication.actorUserId,
                  happenedAt: publication.happenedAt.toISOString(),
                  reason:
                    publication.kind === 'withdraw' &&
                    typeof publication.details.reason === 'string'
                      ? publication.details.reason
                      : null,
                })),
            }
          }),
          approvals: approvals.map(approvalView),
          quotes: quotes ?? { open: 0, claimed: 0, expired: 0 },
        })
      },
      { accessMode: 'read only', isolationLevel: 'repeatable read' },
    )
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
    // Identidade da cotação: seleção e contexto. A cobertura é prova medida a cada tentativa;
    // repetir com cobertura medida de novo devolve a cotação original (a reserva reconfere).
    const requestHash = sha256Hex(
      JSON.stringify({
        quoteId: command.quoteId,
        checkoutContextId: command.checkoutContextId,
        items: command.items,
      }),
    )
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
        return storedQuote(previous.document)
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

  async scope(input: FamilyQuoteScopeRequest) {
    const command = FamilyQuoteScopeRequestSchema.parse(input)
    const [row] = await this.db
      .select()
      .from(familyPricingQuotes)
      .where(
        and(
          eq(familyPricingQuotes.id, command.quoteId),
          eq(familyPricingQuotes.checkoutContextId, command.checkoutContextId),
        ),
      )
      .limit(1)
    if (!row)
      throw new FamilyPricingError(
        'FAMILY_QUOTE_NOT_FOUND',
        'Cotação não encontrada neste contexto.',
      )
    return familyQuoteLibraryScope(storedQuote(row.document))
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
      const quote = storedQuote(row.document)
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
            quoteId: command.quoteId,
            checkoutContextId: command.checkoutContextId,
            orderId: command.orderId,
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
      // A cobertura pode ter mudado desde a cotação (outra compra já entregue, bolsa, troca).
      // Não serializa compras paralelas da mesma família ainda não pagas: a cotação não tem
      // chave de família; o pedido da P1-05 trava por família antes de cobrar.
      const drafts = new Map(
        revisions.map((revision) => {
          const document = FamilyPriceRevisionSchema.parse(revision.document)
          return [document.id, document.draft] as const
        }),
      )
      const items = quote.components.flatMap((component) => {
        const draft = drafts.get(component.priceRevisionId)
        return draft ? [{ draft, quantity: component.quantity }] : []
      })
      if (items.length !== quote.components.length)
        unavailable('Revisão comercial retirada; solicite nova cotação.')
      const ineligible = familyQuoteIneligibility(items, command.coverage, {
        now,
        maxCoverageAgeSeconds: this.options.quoteTtlSeconds,
      })
      if (ineligible !== null) throw new FamilyPricingError('FAMILY_QUOTE_NOT_ELIGIBLE', ineligible)
      const claim = FamilyQuoteClaimSchema.parse({
        quoteId: command.quoteId,
        checkoutContextId: command.checkoutContextId,
        orderId: command.orderId,
        claimedAt: now.toISOString(),
      })
      await tx
        .update(familyPricingQuotes)
        .set({ claimedOrderId: command.orderId, claimedAt: now, claimCoverage: command.coverage })
        .where(eq(familyPricingQuotes.id, row.id))
      return { quote, claim }
    })
  }
}
