import {
  FamilyCatalogPreparationSchema,
  type PrepareFamilyCatalogCommand,
  PrepareFamilyCatalogCommandSchema,
} from '@sistemazero/core/family-commerce'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { OfferAggregate } from '../../../domain/offer/offer.aggregate'
import { familyCatalogSourceView } from '../../../domain/pricing/family-catalog'
import { FamilyPricingError } from '../../../domain/pricing/family-price-revision'
import { ProductAggregate } from '../../../domain/product/product.aggregate'
import { Sku } from '../../../domain/value-objects/sku'
import { Slug } from '../../../domain/value-objects/slug'
import type { Database } from './db'
import { familyCatalogPreparations, offers, products } from './schema'

function conflict(message: string): never {
  throw new FamilyPricingError('FAMILY_PRICE_CONFLICT', message)
}

/** Preparação atômica em rascunho. Nunca altera um SKU existente nem publica oferta/revisão. */
export async function prepareFamilyCatalog(
  db: Database,
  newId: () => string,
  input: PrepareFamilyCatalogCommand,
  now: Date,
) {
  const command = PrepareFamilyCatalogCommandSchema.parse(input)
  if (!Number.isFinite(now.getTime())) throw new Error('Relógio comercial inválido.')
  const requestHash = sha256Hex(JSON.stringify(command))
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended('family-catalog-preparation', 0))`,
    )
    const [replay] = await tx
      .select()
      .from(familyCatalogPreparations)
      .where(eq(familyCatalogPreparations.operationId, command.operationId))
      .limit(1)
    if (replay) {
      if (replay.requestHash !== requestHash)
        conflict('Operação de preparação já utilizada por outro comando.')
      return FamilyCatalogPreparationSchema.parse(replay.document)
    }
    const source = familyCatalogSourceView(newId, now)
    if (command.expectedSourceSha256 !== source.sourceSha256)
      conflict('A fonte de preços mudou. Recarregue a tabela antes de preparar o catálogo.')
    const productRefs = new Map<string, { id: string; key: string; created: boolean }>()
    const offerRefs: Array<{ id: string; productId: string; code: string; created: boolean }> = []
    for (const entry of source.offers) {
      let productRef = productRefs.get(entry.productKey)
      if (!productRef) {
        const sku = `family-v2-${entry.productKey}`
        const [existing] = await tx.select().from(products).where(eq(products.sku, sku)).limit(1)
        if (
          existing &&
          (existing.audience !== 'kids' ||
            existing.metadata?.commerceModel !== 'family_v2' ||
            existing.metadata.familyCatalogKey !== entry.productKey)
        )
          conflict('SKU já pertence a outro cadastro; a preparação não sobrescreve produtos.')
        let productId = existing?.id
        if (!productId) {
          const product = ProductAggregate.create({
            id: newId(),
            audience: 'kids',
            sku: Sku.create(sku),
            slug: Slug.create(sku),
            name: entry.productName,
            kind: 'service',
            status: 'draft',
            sellable: true,
            metadata: { commerceModel: 'family_v2', familyCatalogKey: entry.productKey },
            now,
          }).toSnapshot()
          await tx.insert(products).values({
            id: product.id,
            version: product.version,
            audience: product.audience,
            sku: product.sku,
            slug: product.slug,
            name: product.name,
            kind: product.kind,
            description: product.description,
            status: product.status,
            sellable: product.sellable,
            currency: product.currency,
            fulfillment: product.fulfillment,
            metadata: product.metadata,
            primaryOfferId: null,
            createdAt: product.createdAt,
            updatedAt: product.updatedAt,
          })
          productId = product.id
        }
        productRef = { id: productId, key: entry.productKey, created: !existing }
        productRefs.set(entry.productKey, productRef)
      }
      const [existingOffer] = await tx
        .select()
        .from(offers)
        .where(eq(offers.code, entry.code))
        .limit(1)
      if (
        existingOffer &&
        (existingOffer.productId !== productRef.id ||
          existingOffer.content?.commerceModel !== 'family_v2' ||
          existingOffer.metadata?.familyCatalogKey !== entry.productKey)
      )
        conflict('Código de oferta já pertence a outro cadastro; nenhum preço foi substituído.')
      let offerId = existingOffer?.id
      if (!offerId) {
        const offer = OfferAggregate.create({
          id: newId(),
          productId: productRef.id,
          code: Sku.create(entry.code),
          slug: Slug.create(`family-v2-${entry.code.replaceAll('_', '-')}`),
          name: entry.name,
          priceCents: entry.priceCents,
          pricingMode: entry.pricingMode,
          billingIntervalMonths: entry.months === 1 ? 1 : null,
          accessMode: entry.months === 1 ? 'billing_cycle' : 'fixed',
          accessDurationValue: entry.months === 1 ? null : entry.months,
          accessDurationUnit: entry.months === 1 ? null : 'months',
          installmentsMax: 1,
          status: 'draft',
          content: {
            commerceModel: 'family_v2',
            paymentMethods: entry.months === 1 ? ['card'] : ['pix', 'card'],
          },
          metadata: {
            familyCatalogKey: entry.productKey,
            pricingSourceShaAtPreparation: source.sourceSha256,
          },
          now,
        }).toSnapshot()
        const { items: _items, ...row } = offer
        await tx.insert(offers).values(row)
        offerId = offer.id
      }
      offerRefs.push({
        id: offerId,
        productId: productRef.id,
        code: entry.code,
        created: !existingOffer,
      })
    }
    const receipt = FamilyCatalogPreparationSchema.parse({
      operationId: command.operationId,
      sourceSha256: source.sourceSha256,
      preparedAt: now.toISOString(),
      products: [...productRefs.values()],
      offers: offerRefs,
    })
    await tx.insert(familyCatalogPreparations).values({
      operationId: command.operationId,
      actorUserId: command.actorUserId,
      requestHash,
      sourceSha256: source.sourceSha256,
      document: receipt,
      preparedAt: now,
    })
    return receipt
  })
}
