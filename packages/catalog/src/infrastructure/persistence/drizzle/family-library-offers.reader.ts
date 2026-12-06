import {
  FamilyLibraryOfferCursorSchema,
  type FamilyLibraryOfferLookupRequest,
  FamilyLibraryOfferLookupRequestSchema,
  FamilyLibraryOfferLookupViewSchema,
  type FamilyLibraryOfferPageQuery,
  familyLibraryOfferScopeText,
} from '@sistemazero/core/commerce/family-order'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { familyLibraryOfferList } from '../../../domain/pricing/family-library-offers'
import { FamilyLibrarySourceUnavailableError } from '../../../domain/pricing/family-library-source.errors'
import { ValidationError } from '../../../domain/shared/errors'
import type { Database } from './db'
import { familyPriceHeads, familyPriceRevisions, offers, products } from './schema'

const libraryId = sql<string>`lower(${products.metadata}->'familyLibrary'->>'libraryId')`
const sellable = (now: Date) =>
  and(
    eq(offers.status, 'active'),
    eq(products.status, 'active'),
    eq(products.audience, 'kids'),
    eq(familyPriceRevisions.state, 'published'),
    sql`${offers.content}->>'commerceModel'='family_v2'`,
    sql`${libraryId} ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'`,
    sql`${offers.code} in (concat('biblioteca-',${libraryId},'-mensal-v2'),concat('biblioteca-',${libraryId},'-12-meses-v2'))`,
    or(isNull(offers.availableFrom), lte(offers.availableFrom, now)),
    or(isNull(offers.availableUntil), gt(offers.availableUntil, now)),
  )
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
const joinedRows = (tx: Tx) =>
  tx
    .select({
      offerCode: offers.code,
      priceCents: offers.priceCents,
      productMetadata: products.metadata,
    })
    .from(offers)
    .innerJoin(products, eq(products.id, offers.productId))
    .innerJoin(familyPriceHeads, eq(familyPriceHeads.offerId, offers.id))
    .innerJoin(
      familyPriceRevisions,
      and(
        eq(familyPriceRevisions.id, familyPriceHeads.revisionId),
        eq(familyPriceRevisions.offerId, offers.id),
      ),
    )

export async function readFamilyLibraryOfferPage(
  db: Database,
  query: FamilyLibraryOfferPageQuery,
  now: Date,
) {
  const scopeHash = sha256Hex(familyLibraryOfferScopeText(query))
  let after: string | null = null
  if (query.after !== undefined) {
    const rawAfter = query.after
    const parsed = FamilyLibraryOfferCursorSchema.safeParse(
      (() => {
        try {
          return JSON.parse(rawAfter)
        } catch {
          return null
        }
      })(),
    )
    if (!parsed.success || parsed.data.scopeHash !== scopeHash)
      throw new ValidationError('A página não corresponde à busca de bibliotecas.')
    after = parsed.data.libraryId
  }
  try {
    return await db.transaction(
      async (tx) => {
        await tx.execute(
          sql`select set_config('statement_timeout','2000ms',true),set_config('lock_timeout','2000ms',true)`,
        )
        // Page library GROUPS, not individual offers. Both conditions are fetched after the cut.
        const candidates = await tx
          .selectDistinct({ libraryId })
          .from(offers)
          .innerJoin(products, eq(products.id, offers.productId))
          .innerJoin(familyPriceHeads, eq(familyPriceHeads.offerId, offers.id))
          .innerJoin(
            familyPriceRevisions,
            and(
              eq(familyPriceRevisions.id, familyPriceHeads.revisionId),
              eq(familyPriceRevisions.offerId, offers.id),
            ),
          )
          .where(
            and(
              sellable(now),
              after ? gt(libraryId, after) : undefined,
              query.q
                ? sql`position(${query.q}::text in lower(coalesce(${products.metadata}->'familyLibrary'->>'title',''))) > 0`
                : undefined,
            ),
          )
          .orderBy(asc(libraryId))
          .limit(query.limit + 1)
        const hasMore = candidates.length > query.limit,
          examined = candidates.slice(0, query.limit),
          last = examined.at(-1)
        const rows = examined.length
          ? await joinedRows(tx)
              .where(
                and(
                  sellable(now),
                  inArray(
                    libraryId,
                    examined.map((item) => item.libraryId),
                  ),
                ),
              )
              .orderBy(asc(libraryId), asc(offers.code))
          : []
        return familyLibraryOfferList(rows, {
          hasMore,
          nextCursor:
            hasMore && last
              ? FamilyLibraryOfferCursorSchema.parse({
                  purpose: 'family_library_offers_v1',
                  libraryId: last.libraryId,
                  scopeHash,
                })
              : null,
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch {
    throw new FamilyLibrarySourceUnavailableError()
  }
}

export async function readFamilyLibraryOffer(
  db: Database,
  input: FamilyLibraryOfferLookupRequest,
  now: Date,
) {
  const request = FamilyLibraryOfferLookupRequestSchema.parse(input)
  try {
    return await db.transaction(
      async (tx) => {
        await tx.execute(
          sql`select set_config('statement_timeout','2000ms',true),set_config('lock_timeout','2000ms',true)`,
        )
        const rows = await joinedRows(tx)
          .where(and(sellable(now), eq(libraryId, request.libraryId)))
          .orderBy(asc(offers.code))
        // There are exactly two canonical codes. A corrupt present identity is not factual absence.
        if (rows.length > 2) throw new FamilyLibrarySourceUnavailableError()
        if (rows.some((row) => familyLibraryOfferList([row]).items.length !== 1))
          throw new FamilyLibrarySourceUnavailableError()
        const page = familyLibraryOfferList(rows)
        if (rows.length && page.items.length === 0) throw new FamilyLibrarySourceUnavailableError()
        const item =
          page.items.find(
            (item) => item.libraryId === request.libraryId && item.slug === request.slug,
          ) ?? null
        return FamilyLibraryOfferLookupViewSchema.parse({ request, item })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch {
    throw new FamilyLibrarySourceUnavailableError()
  }
}
