import { createHash } from 'node:crypto'
import { canonicalJson } from '../../packages/core/src/creations/content-fingerprint'
import { INSTITUTION_SOURCE_PREFIX } from '../../packages/core/src/family-tier'
import {
  HostingBenefitsPlanSelectionSchema,
  legacyHostingSnapshotHash,
} from '../../packages/core/src/multiplayer/hosting-benefits'
import type { HostingBenefitsAuditSql } from '../../packages/members/src/infrastructure/persistence/drizzle/hosting-benefits-audit'

/** Operational audit only. Every owner is read in a bounded READ ONLY transaction. */
export async function collectCatalogBenefitsPlan(input: {
  selection: unknown
  catalog?: HostingBenefitsAuditSql
  members?: HostingBenefitsAuditSql
  now: Date
}) {
  const selection = HostingBenefitsPlanSelectionSchema.parse(input.selection)
  if (!Number.isFinite(input.now.getTime())) throw new Error('Data de conferência inválida.')
  const hash = (value: unknown) => createHash('sha256').update(canonicalJson(value)).digest('hex')
  const offers = selection.offers.length
    ? await (() => {
        if (!input.catalog) throw new Error('Configure a conexão explícita do catálogo.')
        return input.catalog.begin('isolation level repeatable read read only', async (tx) => {
          await tx`set local statement_timeout='5000ms'`
          const output = []
          for (const selected of selection.offers) {
            const rows =
              await tx`select to_jsonb(o) as offer,to_jsonb(p) as product from catalog.offers o join catalog.products p on p.id=o.product_id where o.id=${selected.id}`
            const row = rows[0]
            if (!row) throw new Error(`Oferta selecionada não encontrada: ${selected.id}`)
            // Include the delivery graph in the observed revision, not just the offer's price row.
            const graph = await tx`with recursive seeds(id) as (
          select ${row.product.id}::uuid union select product_id from catalog.offer_items where offer_id=${selected.id}
        ),delivery(id) as (
          select id from seeds union
          select components.component_product_id from delivery parent
          join catalog.product_components components on components.product_id=parent.id
        ) select to_jsonb(p) as product,
          (select coalesce(jsonb_agg(to_jsonb(c) order by c.id),'[]'::jsonb) from catalog.product_components c where c.product_id=p.id) as components
          from catalog.products p where p.id in (select id from delivery) order by p.id limit 129`
            const items =
              await tx`select to_jsonb(i) as item,to_jsonb(p) as product from catalog.offer_items i
          join catalog.products p on p.id=i.product_id where i.offer_id=${selected.id} order by i.id limit 129`
            if (graph.length > 128 || items.length > 128)
              throw new Error(`Entrega selecionada excede o limite de revisão: ${selected.id}`)
            output.push({
              offerId: selected.id,
              productId: row.product.id,
              status: row.offer.status,
              pricingMode: row.offer.pricing_mode,
              currentOfferBenefit: row.offer.content?.studioHosting ?? null,
              currentProductBenefit: row.product.fulfillment?.studioHosting ?? null,
              observedHash: hash({ row, graph, items }),
              proposedOfferBenefit: selected.benefits,
              requiresPrimaryReview:
                row.product.kind === 'bundle' ||
                items.some((item) => item.product.kind === 'bundle'),
              decision: 'pending-commercial-review' as const,
            })
          }
          return output
        })
      })()
    : []
  const institutionEntitlements = selection.institutionEntitlements.length
    ? await (() => {
        if (!input.members) throw new Error('Configure a conexão explícita do Members.')
        return input.members.begin('isolation level repeatable read read only', async (tx) => {
          await tx`set local statement_timeout='5000ms'`
          const output = []
          for (const selected of selection.institutionEntitlements) {
            const rows =
              await tx`select id,product_id,source_kind,source_id,status,snapshot,granted_at,expires_at,revoked_at from members.entitlements where id=${selected.id}`
            const row = rows[0]
            if (
              row?.source_kind !== 'manual' ||
              !row.source_id?.startsWith(INSTITUTION_SOURCE_PREFIX)
            )
              throw new Error(`Origem institucional não registrada no Members: ${selected.id}`)
            const contractHash = await legacyHostingSnapshotHash(row.snapshot)
            if (!contractHash || row.snapshot.productId !== row.product_id)
              throw new Error(`Snapshot institucional inválido: ${selected.id}`)
            output.push({
              entitlementId: selected.id,
              productId: row.product_id,
              status: row.status,
              observedHash: hash(row),
              // The Members origin is evidence of a recorded grant, not proof of a live
              // institution license, enrollment, scope or guardian permission (MP-14).
              originEvidence: 'members-recorded-institution-source' as const,
              requiresInstitutionAuthorityReview: true as const,
              legacyMapCandidate: {
                productId: row.product_id,
                contractHash,
                benefits: selected.benefits,
              },
              decision: 'pending-commercial-review' as const,
            })
          }
          return output
        })
      })()
    : []
  return {
    version: 1 as const,
    mode: 'read-only' as const,
    selectionRef: selection.selectionRef,
    observedAt: input.now.toISOString(),
    offers,
    institutionEntitlements,
    activation: 'not-applied' as const,
    legacyMapVersion: 1 as const,
  }
}
