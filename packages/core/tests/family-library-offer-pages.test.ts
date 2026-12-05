import { expect, test } from 'bun:test'
import {
  FamilyAccountLibraryOffersRequestSchema,
  FamilyAccountLibraryOffersViewSchema,
  FamilyLibraryOfferListSchema,
  FamilyLibraryOfferLookupViewSchema,
} from '../src/commerce/family-order'

test('dynamic offer contracts bound pages, preserve empty continuation and refuse ambiguous state', () => {
  const cursor = {
    purpose: 'family_library_offers_v1',
    libraryId: '00000000-0000-4000-8000-000000000103',
    scopeHash: 'a'.repeat(64),
  }
  expect(FamilyAccountLibraryOffersRequestSchema.parse({ q: '  ROBOT ' })).toEqual({
    limit: 20,
    q: 'robot',
  })
  for (const body of [
    { limit: 51 },
    { limit: 0 },
    { q: '' },
    { q: 'a'.repeat(81) },
    { after: 'a'.repeat(601) },
    { familyId: cursor.libraryId },
  ])
    expect(FamilyAccountLibraryOffersRequestSchema.safeParse(body).success).toBe(false)
  expect(
    FamilyLibraryOfferListSchema.parse({ items: [], hasMore: true, nextCursor: cursor }).hasMore,
  ).toBe(true)
  expect(
    FamilyLibraryOfferListSchema.safeParse({ items: [], hasMore: false, nextCursor: cursor })
      .success,
  ).toBe(false)
  expect(
    FamilyAccountLibraryOffersViewSchema.safeParse({
      includedInSubscription: true,
      items: [],
      hasMore: true,
      nextCursor: {
        purpose: 'family_account_library_offers_v1',
        scopeHash: 'b'.repeat(64),
        catalogue: cursor,
      },
    }).success,
  ).toBe(false)
  const item = {
    libraryId: cursor.libraryId,
    slug: 'library_103',
    title: 'Biblioteca103',
    mensal: { priceCents: 1990 },
    anual: { priceCents: 19900 },
  }
  expect(
    FamilyLibraryOfferLookupViewSchema.safeParse({
      request: { libraryId: cursor.libraryId, slug: 'wrong_slug' },
      item,
    }).success,
  ).toBe(false)
  expect(
    FamilyLibraryOfferLookupViewSchema.parse({
      request: { libraryId: cursor.libraryId, slug: item.slug },
      item,
    }).item,
  ).toEqual(item)
})
