import {
  FamilyPriceApprovalSchema,
  FamilyPricingStateRequestSchema,
  type FamilyPricingStateView,
  FamilyPricingStateViewSchema,
} from '@sistemazero/core/family-commerce'
import { and, asc, desc, eq, exists, getTableColumns, gt, inArray, lt, lte, sql } from 'drizzle-orm'
import {
  FamilyPriceRevisionSchema,
  FamilyPricingError,
} from '../../../domain/pricing/family-price-revision'
import { familyPricingSource } from '../../../domain/pricing/pricing-table'
import type { Database } from './db'
import {
  familyPriceApprovals,
  familyPriceHeads,
  familyPricePublications,
  familyPriceRevisions,
  familyPricingQuotes,
  offers,
  products,
} from './schema'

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
function approvalView(row: typeof familyPriceApprovals.$inferSelect) {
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
/** Leitura administrativa consistente (uma transação), sem dados de pedido ou comprador. */
export async function readFamilyPricingState(
  db: Database,
  now: Date,
  input: unknown = {},
): Promise<FamilyPricingStateView> {
  const request = FamilyPricingStateRequestSchema.parse(input)
  if (!Number.isFinite(now.getTime()))
    throw new FamilyPricingError('FAMILY_PRICE_UNAVAILABLE', 'Relógio indisponível.')
  // SQL cru com postgres.js: Date vira texto ISO na escrita (ver CLAUDE.md do hub).
  const nowIso = now.toISOString()
  return db.transaction(
    async (tx) => {
      const selected = await tx
        .select({ offer: offers, product: products })
        .from(offers)
        .innerJoin(products, eq(products.id, offers.productId))
        .where(
          and(
            sql`${offers.content}->>'commerceModel' = 'family_v2'`,
            request.productId ? eq(products.id, request.productId) : undefined,
            request.historyOfferId ? eq(offers.id, request.historyOfferId) : undefined,
            request.afterOfferId ? gt(offers.id, request.afterOfferId) : undefined,
          ),
        )
        .orderBy(asc(offers.id))
        .limit(request.limit + 1)
      const rows = selected.slice(0, request.limit),
        offerIds = rows.map((row) => row.offer.id)
      const revisionStats = offerIds.length
        ? await tx
            .select({
              offerId: familyPriceRevisions.offerId,
              total: sql<number>`count(*)::integer`,
              latest: sql<number>`max(${familyPriceRevisions.revision})`,
            })
            .from(familyPriceRevisions)
            .where(inArray(familyPriceRevisions.offerId, offerIds))
            .groupBy(familyPriceRevisions.offerId)
        : []
      const rankedRevisions = tx
        .select({
          ...getTableColumns(familyPriceRevisions),
          position:
            sql<number>`row_number() over(partition by ${familyPriceRevisions.offerId} order by ${familyPriceRevisions.revision} desc)`.as(
              'position',
            ),
        })
        .from(familyPriceRevisions)
        .where(
          and(
            inArray(familyPriceRevisions.offerId, offerIds),
            request.revisionBefore
              ? lt(familyPriceRevisions.revision, request.revisionBefore)
              : undefined,
          ),
        )
        .as('ranked_revisions')
      const revisions = offerIds.length
        ? await tx
            .select()
            .from(rankedRevisions)
            .where(lte(rankedRevisions.position, 21))
            .orderBy(desc(rankedRevisions.revision))
        : []
      const heads = offerIds.length
        ? await tx
            .select({ offerId: familyPriceHeads.offerId, revision: familyPriceRevisions })
            .from(familyPriceHeads)
            .innerJoin(
              familyPriceRevisions,
              eq(familyPriceRevisions.id, familyPriceHeads.revisionId),
            )
            .where(inArray(familyPriceHeads.offerId, offerIds))
        : []
      const publicationStats = offerIds.length
        ? await tx
            .select({
              offerId: familyPriceRevisions.offerId,
              total: sql<number>`count(*)::integer`,
            })
            .from(familyPricePublications)
            .innerJoin(
              familyPriceRevisions,
              eq(familyPriceRevisions.id, familyPricePublications.revisionId),
            )
            .where(inArray(familyPriceRevisions.offerId, offerIds))
            .groupBy(familyPriceRevisions.offerId)
        : []
      const rankedPublications = tx
        .select({
          ...getTableColumns(familyPricePublications),
          offerId: familyPriceRevisions.offerId,
          revisionNumber: familyPriceRevisions.revision,
          cursorAt:
            sql<string>`to_char(${familyPricePublications.happenedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`.as(
              'cursor_at',
            ),
          position:
            sql<number>`row_number() over(partition by ${familyPriceRevisions.offerId} order by ${familyPricePublications.happenedAt} desc, (${familyPricePublications.kind}='withdraw') desc, ${familyPricePublications.operationId} desc)`.as(
              'position',
            ),
        })
        .from(familyPricePublications)
        .innerJoin(
          familyPriceRevisions,
          eq(familyPriceRevisions.id, familyPricePublications.revisionId),
        )
        .where(
          and(
            inArray(familyPriceRevisions.offerId, offerIds),
            request.publicationBeforeAt && request.publicationBeforeId
              ? sql`(${familyPricePublications.happenedAt},${familyPricePublications.kind}='withdraw',${familyPricePublications.operationId}) < (${request.publicationBeforeAt}::timestamptz,${request.publicationBeforeKind === 'withdraw'},${request.publicationBeforeId}::uuid)`
              : undefined,
          ),
        )
        .as('ranked_publications')
      const publications = offerIds.length
        ? await tx
            .select()
            .from(rankedPublications)
            .where(lte(rankedPublications.position, 21))
            .orderBy(
              desc(rankedPublications.happenedAt),
              desc(sql`${rankedPublications.kind}='withdraw'`),
              desc(rankedPublications.operationId),
            )
        : []
      const approvalScope = tx
        .select({ id: offers.id })
        .from(offers)
        .where(
          and(
            sql`${familyPriceApprovals.offerIds} @> jsonb_build_array(${offers.id}::text)`,
            request.productId ? eq(offers.productId, request.productId) : undefined,
            request.historyOfferId ? eq(offers.id, request.historyOfferId) : undefined,
          ),
        )
      const approvalRows = await tx
        .select()
        .from(familyPriceApprovals)
        .where(
          and(
            request.afterApprovalId
              ? gt(familyPriceApprovals.id, request.afterApprovalId)
              : undefined,
            request.productId || request.historyOfferId ? exists(approvalScope) : undefined,
          ),
        )
        .orderBy(asc(familyPriceApprovals.id))
        .limit(request.limit + 1)
      const approvals = approvalRows.slice(0, request.limit)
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
      const headByOffer = new Map(heads.map((head) => [head.offerId, head.revision]))
      return FamilyPricingStateViewSchema.parse({
        generatedAt: now.toISOString(),
        sourceSha256: familyPricingSource().sourceSha256,
        offers: rows.map(({ offer, product }) => {
          const own = revisions.filter((revision) => revision.offerId === offer.id)
          const head = headByOffer.get(offer.id)
          const ownPublications = publications.filter((item) => item.offerId === offer.id)
          const lastRevision = own[19],
            lastPublication = ownPublications[19]
          return {
            offerId: offer.id,
            productId: product.id,
            code: offer.code,
            name: offer.name,
            offerStatus: offer.status,
            productStatus: product.status,
            offerVersion: offer.version,
            offerPriceCents: offer.priceCents,
            latestRevision: revisionStats.find((item) => item.offerId === offer.id)?.latest ?? 0,
            history: {
              revisionsTotal: revisionStats.find((item) => item.offerId === offer.id)?.total ?? 0,
              publicationsTotal:
                publicationStats.find((item) => item.offerId === offer.id)?.total ?? 0,
              nextRevisionBefore: own.length > 20 && lastRevision ? lastRevision.revision : null,
              nextPublicationBefore:
                ownPublications.length > 20 && lastPublication
                  ? {
                      happenedAt: lastPublication.cursorAt,
                      kind: lastPublication.kind,
                      operationId: lastPublication.operationId,
                    }
                  : null,
            },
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
            publications: ownPublications.slice(0, 20).map((publication) => ({
              operationId: publication.operationId,
              revisionId: publication.revisionId,
              revision: publication.revisionNumber,
              kind: publication.kind,
              actorUserId: publication.actorUserId,
              happenedAt: publication.happenedAt.toISOString(),
              reason:
                publication.kind === 'withdraw' && typeof publication.details.reason === 'string'
                  ? publication.details.reason
                  : null,
            })),
          }
        }),
        approvals: approvals.map(approvalView),
        pagination: {
          nextOfferId: selected.length > request.limit ? (rows.at(-1)?.offer.id ?? null) : null,
          nextApprovalId:
            approvalRows.length > request.limit ? (approvals.at(-1)?.id ?? null) : null,
        },
        quotes: quotes ?? { open: 0, claimed: 0, expired: 0 },
      })
    },
    { accessMode: 'read only', isolationLevel: 'repeatable read' },
  )
}
