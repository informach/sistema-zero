import { expect, test } from 'bun:test'
import {
  HostingBenefitsPlanSelectionSchema,
  legacyHostingSnapshotHash,
  resolveStudioHostingBenefits,
} from './hosting-benefits'

const contractHash = 'a'.repeat(64),
  benefits = { version: 1, singlePlayer: true, multiplayer: true },
  legacyMap = {
    version: 1,
    revision: 1,
    decisionRef: 'synthetic-test-only',
    entries: [{ productId: '11111111-1111-4111-8111-111111111111', contractHash, benefits }],
  }
test('benefício explícito adquirido prevalece sobre mapa e não muda com edição posterior', () => {
  const recorded = { version: 1, singlePlayer: true, multiplayer: false }
  const result = resolveStudioHostingBenefits({
    recorded,
    productId: '11111111-1111-4111-8111-111111111111',
    contractHash,
    legacyMap,
  })
  recorded.multiplayer = true
  expect(result).toMatchObject({
    status: 'resolved',
    benefits: { version: 1, singlePlayer: true, multiplayer: false },
    source: 'snapshot',
  })
})
test('legado só resolve por produto e hash exato do contrato no mapa versionado', () => {
  expect(
    resolveStudioHostingBenefits({
      recorded: undefined,
      productId: '11111111-1111-4111-8111-111111111111',
      contractHash,
      legacyMap,
    }),
  ).toMatchObject({ status: 'resolved', source: 'approved-legacy-map', mapVersion: 1 })
  for (const changed of [
    { productId: '22222222-2222-4222-8222-222222222222', contractHash },
    { productId: '11111111-1111-4111-8111-111111111111', contractHash: 'b'.repeat(64) },
  ])
    expect(
      resolveStudioHostingBenefits({ recorded: undefined, ...changed, legacyMap }).status,
    ).toBe('unresolved')
  expect(
    resolveStudioHostingBenefits({
      recorded: undefined,
      productId: '11111111-1111-4111-8111-111111111111',
      contractHash,
    }).status,
  ).toBe('unresolved')
})
test('valor malformado ou futuro não usa mapa para inventar benefício', () => {
  for (const recorded of [
    null,
    {},
    true,
    { ...benefits, version: 2 },
    { ...benefits, multiplayer: 'true' },
    { ...benefits, price: 97 },
  ])
    expect(
      resolveStudioHostingBenefits({
        recorded,
        productId: '11111111-1111-4111-8111-111111111111',
        contractHash,
        legacyMap,
      }),
    ).toEqual({ status: 'unresolved', reason: 'invalid-benefits' })
  for (const map of [
    { ...legacyMap, version: 2 },
    { ...legacyMap, revision: undefined },
    { ...legacyMap, revision: 0 },
    { ...legacyMap, decisionRef: undefined },
    { ...legacyMap, decisionRef: '' },
    { ...legacyMap, entries: [...legacyMap.entries, ...legacyMap.entries] },
  ])
    expect(
      resolveStudioHostingBenefits({
        recorded: undefined,
        productId: '11111111-1111-4111-8111-111111111111',
        contractHash,
        legacyMap: map,
      }),
    ).toEqual({ status: 'unresolved', reason: 'invalid-legacy-map' })
})

test('seleção de migração é explícita, versionada e não aceita repetição', async () => {
  const id = '12345678-1234-4234-8234-123456789012'
  const input = {
    version: 1,
    selectionRef: 'review-local',
    offers: [{ id, benefits }],
    institutionEntitlements: [],
  }
  expect(HostingBenefitsPlanSelectionSchema.safeParse(input).success).toBe(true)
  expect(HostingBenefitsPlanSelectionSchema.safeParse({ ...input, offers: [] }).success).toBe(false)
  expect(
    HostingBenefitsPlanSelectionSchema.safeParse({
      ...input,
      offers: [...input.offers, ...input.offers],
    }).success,
  ).toBe(false)
  expect(HostingBenefitsPlanSelectionSchema.safeParse({ ...input, version: 2 }).success).toBe(false)
  const snapshot = {
    productId: id,
    fulfillment: { accessType: 'community', courseRef: 'studio' },
    resolvedAt: '2026-01-01T00:00:00.000Z',
  }
  const hash = await legacyHostingSnapshotHash(snapshot)
  expect(hash).toMatch(/^[a-f0-9]{64}$/)
  expect(
    await legacyHostingSnapshotHash({ ...snapshot, resolvedAt: '2026-01-02T00:00:00.000Z' }),
  ).not.toBe(hash)
  expect(await legacyHostingSnapshotHash({ ...snapshot, invalid: () => true })).toBeNull()
})
