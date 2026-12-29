import { familyOfferSlug } from '@sistemazero/core/family-commerce'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { familyCatalogSourceView } from '../../../domain/pricing/family-catalog'
import {
  FamilyPriceRevisionSchema,
  FamilyPricingError,
  PublishFamilyPriceSchema,
} from '../../../domain/pricing/family-price-revision'
import type { Database } from './db'
import { assertAligned } from './family-pricing.repository'
import {
  familyPriceApprovals,
  familyPriceHeads,
  familyPricePublications,
  familyPriceRevisions,
  offers,
  products,
} from './schema'

// Qualificação fechada do lote de dezembro. Nenhum parâmetro escolhe o ambiente,
// o preço ou as ofertas. As condições de venda continuam separadas da homologação.
const sourceHash = '692d1e74aa46b2e641f1e1139ced9006a18669786f6213789902b0f6757a3e44'
const docs =
  'https://raw.githubusercontent.com/informach/sistema-zero/f6502ad603fad7e7c57634385f50810c5af0c5aa/docs/implantacao/fase-1/homologacao-familia-2026-12'
export const familySaleTerms = Object.freeze({
  version: 'familia-checkout-2026-12-v1',
  sha256: '73f68d668685b480aecf27ce4e380a3c9608238aac419887023acdcbcc013b57',
  documentUrl: 'https://sistemazero.com.br/familia/termos-2026-12-v1.txt',
})

export function inFamilySale(env: Record<string, string | undefined>) {
  return (
    env.RAILWAY_PROJECT_ID === '415d5a1c-5f75-432c-8445-b395d0977ce3' &&
    env.RAILWAY_ENVIRONMENT_ID === '19c212a5-85c0-493c-9630-a7a0569e8412' &&
    env.RAILWAY_ENVIRONMENT_NAME === 'production' &&
    env.RAILWAY_SERVICE_ID === '0e59f903-6bd8-4c3e-8792-34ea7479c13c' &&
    env.FAMILY_CHECKOUT_TERMS_VERSION === familySaleTerms.version
  )
}

export const stagingTerms = {
  version: 'familia-checkout-staging-qa-2026-12-v1',
  sha256: 'faa6cc2a5eca8dc4e33fae061bbc6ac44db1e6db844625c04061644617587464',
  documentUrl: `${docs}/termos.md`,
}
export const stagingEvidence = {
  pricing: {
    documentUrl: `${docs}/precos.md`,
    documentSha256: '349b840195c48d4a09e84aca3ede9bd5947833c0061b5c82a5e2b18b69afa89f',
  },
  delivery_qualification: {
    documentUrl: `${docs}/entrega.md`,
    documentSha256: '4f1a7fc60fa046b7ba996a7c6904aa39b153afd7b0f630f10d9d2917c7598eed',
  },
}

export function inFamilyStaging(env: Record<string, string | undefined>) {
  return (
    env.RAILWAY_PROJECT_ID === '415d5a1c-5f75-432c-8445-b395d0977ce3' &&
    env.RAILWAY_ENVIRONMENT_ID === 'f634cff6-aafb-4804-8b69-172fad4e946e' &&
    env.RAILWAY_ENVIRONMENT_NAME === 'staging' &&
    env.RAILWAY_SERVICE_ID === '0e59f903-6bd8-4c3e-8792-34ea7479c13c'
  )
}

function requireMatch(ok: unknown): asserts ok {
  if (!ok)
    throw new FamilyPricingError(
      'FAMILY_PRICE_CONFLICT',
      'A ativação em produção ou homologação exige as quatro revisões vigentes, os aceites ativos e os cadastros originais.',
    )
}

// A primeira ativação exige rascunhos intocados. Replay só reconhece o lote
// íntegro. Desativação, retirada ou nova revisão exigem nova qualificação.
export async function activateFamilyStaging(db: Database, revisionIds: string[], now: Date) {
  return activateQualified(db, revisionIds, now, 'homologation')
}

// Só o script operacional no serviço Catalog de produção. Nenhuma rota recebe o escopo como escolha.
export async function activateFamilySale(db: Database, revisionIds: string[], now: Date) {
  requireMatch(inFamilySale(process.env))
  return activateQualified(db, revisionIds, now, 'sale')
}

async function activateQualified<S extends 'sale' | 'homologation'>(
  db: Database,
  revisionIds: string[],
  now: Date,
  scope: S,
) {
  const terms = scope === 'sale' ? familySaleTerms : stagingTerms
  const source = familyCatalogSourceView(() => crypto.randomUUID(), now)
  requireMatch(
    source.sourceSha256 === sourceHash &&
      source.offers.length === 4 &&
      revisionIds.length === 4 &&
      new Set(revisionIds).size === 4,
  )
  return db.transaction(async (tx) => {
    const rows = await tx
      .select({
        offer: offers,
        product: products,
        revision: familyPriceRevisions,
        publication: familyPricePublications,
      })
      .from(offers)
      .innerJoin(products, eq(products.id, offers.productId))
      .innerJoin(familyPriceHeads, eq(familyPriceHeads.offerId, offers.id))
      .innerJoin(familyPriceRevisions, eq(familyPriceRevisions.id, familyPriceHeads.revisionId))
      .innerJoin(
        familyPricePublications,
        and(
          eq(familyPricePublications.revisionId, familyPriceRevisions.id),
          eq(familyPricePublications.kind, 'publish'),
        ),
      )
      .where(inArray(familyPriceRevisions.id, revisionIds))
      .orderBy(asc(offers.id))
      .for('update')
    requireMatch(rows.length === 4 && new Set(rows.map((r) => r.offer.code)).size === 4)
    const replay = rows.every((r) => r.offer.status === 'active')
    const status = replay ? 'active' : 'draft'
    const productIds = [...new Set(rows.map((r) => r.product.id))]
    requireMatch(productIds.length === 2)
    for (const { offer, product, revision, publication } of rows) {
      const entry = source.offers.find((item) => item.code === offer.code)
      const document = FamilyPriceRevisionSchema.parse(revision.document)
      const publicationData = PublishFamilyPriceSchema.parse(publication.details)
      requireMatch(
        entry &&
          product.sku === `family-v2-${entry.productKey}` &&
          product.audience === 'kids' &&
          product.sellable &&
          product.status === status &&
          product.metadata?.commerceModel === 'family_v2' &&
          product.metadata.familyCatalogKey === entry.productKey &&
          product.version === (replay ? 1 : 0) &&
          offer.status === status &&
          offer.version === (replay ? 2 : 1) &&
          offer.content?.commerceModel === 'family_v2' &&
          offer.metadata?.familyCatalogKey === entry.productKey &&
          offer.slug === familyOfferSlug(entry.code) &&
          offer.priceCents === entry.priceCents &&
          revision.state === 'published' &&
          revision.revision === 1 &&
          document.revision === 1 &&
          document.id === revision.id &&
          document.offerId === offer.id &&
          document.productId === product.id &&
          document.draft.code === entry.code &&
          document.draft.provenance.kind === 'source' &&
          document.draft.provenance.sourceSha256 === sourceHash &&
          document.guaranteeDays === 7 &&
          document.terms.version === terms.version &&
          document.terms.sha256 === terms.sha256 &&
          document.terms.documentUrl === terms.documentUrl &&
          publicationData.revisionId === revision.id,
      )
      assertAligned(offer, document)
      const approvals = await tx
        .select()
        .from(familyPriceApprovals)
        .where(
          inArray(familyPriceApprovals.id, [
            publicationData.pricingApprovalRecordRef,
            publicationData.deliveryQualificationRecordRef,
          ]),
        )
        .orderBy(asc(familyPriceApprovals.id))
        .for('update')
      for (const kind of ['pricing', 'delivery_qualification'] as const) {
        const id =
          kind === 'pricing'
            ? publicationData.pricingApprovalRecordRef
            : publicationData.deliveryQualificationRecordRef
        const proof = approvals.find((a) => a.id === id)
        requireMatch(
          proof &&
            proof.kind === kind &&
            proof.scope === scope &&
            proof.state === 'active' &&
            (scope === 'sale'
              ? proof.documentUrl.startsWith('https://') &&
                !Object.values(stagingEvidence).some(
                  (e) =>
                    e.documentUrl === proof.documentUrl ||
                    e.documentSha256 === proof.documentSha256,
                ) &&
                !proof.documentUrl.includes('/homologacao-familia-') &&
                proof.documentSha256 !== stagingTerms.sha256
              : proof.documentUrl === stagingEvidence[kind].documentUrl &&
                proof.documentSha256 === stagingEvidence[kind].documentSha256) &&
            proof.sourceSha256 === sourceHash &&
            proof.revisionIds.includes(revision.id) &&
            proof.offerIds.includes(offer.id),
        )
      }
    }
    const siblings = await tx
      .select({ id: offers.id })
      .from(offers)
      .where(inArray(offers.productId, productIds))
    requireMatch(siblings.length === 4)
    if (!replay) {
      await tx
        .update(products)
        .set({ status: 'active', version: sql`${products.version}+1`, updatedAt: now })
        .where(inArray(products.id, productIds))
      await tx
        .update(offers)
        .set({ status: 'active', version: sql`${offers.version}+1`, updatedAt: now })
        .where(
          inArray(
            offers.id,
            rows.map((r) => r.offer.id),
          ),
        )
    }
    return { scope, replay, offers: rows.map((r) => r.offer.code) }
  })
}
