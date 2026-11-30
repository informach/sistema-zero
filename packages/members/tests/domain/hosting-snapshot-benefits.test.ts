import { expect, test } from 'bun:test'
import { legacyHostingSnapshotHash } from '@sistemazero/core/multiplayer'
import { readPurchasedHostingBenefits } from '../../src/domain/entitlement/hosting-snapshot-benefits'
import { createMuralVisitorSnapshot } from '../../src/domain/entitlement/mural-visitor'

const productId = '12345678-1234-4234-8234-123456789012'
const snapshot = {
  productId,
  fulfillment: { accessType: 'community', courseRef: 'studio' },
  resolvedAt: '2026-01-01T00:00:00.000Z',
}
const benefits = { version: 1, singlePlayer: true, multiplayer: true }

test('snapshot legado só recebe benefício de uma decisão para seu conteúdo exato', async () => {
  const contractHash = await legacyHostingSnapshotHash(snapshot)
  const legacyMap = {
    version: 1,
    revision: 1,
    decisionRef: 'synthetic-test-only',
    entries: [{ productId, contractHash, benefits }],
  }
  expect(await readPurchasedHostingBenefits(snapshot)).toEqual({
    status: 'unresolved',
    reason: 'missing-benefits',
  })
  expect(await readPurchasedHostingBenefits(snapshot, legacyMap)).toMatchObject({
    status: 'resolved',
    source: 'approved-legacy-map',
    benefits,
  })
  expect(
    (
      await readPurchasedHostingBenefits(
        { ...snapshot, name: 'Nome parecido com assinatura' },
        legacyMap,
      )
    ).status,
  ).toBe('unresolved')
  expect(
    (await readPurchasedHostingBenefits({ ...snapshot, schemaVersion: 3 }, legacyMap)).status,
  ).toBe('unresolved')
  expect(
    await readPurchasedHostingBenefits(
      {
        ...snapshot,
        fulfillment: { ...snapshot.fulfillment, studioHosting: { ...benefits, version: 2 } },
      },
      legacyMap,
    ),
  ).toEqual({ status: 'unresolved', reason: 'invalid-benefits' })
})

test('visita permanente ao Mural não concede hospedagem, mesmo diante de mapa legado', async () => {
  const visitor = createMuralVisitorSnapshot(productId, 'offer', new Date('2027-01-01T00:00:00Z'))
  const contractHash = await legacyHostingSnapshotHash(visitor)
  expect(
    await readPurchasedHostingBenefits(visitor, {
      version: 1,
      revision: 1,
      decisionRef: 'synthetic-test-only',
      entries: [{ productId: visitor.productId, contractHash, benefits }],
    }),
  ).toEqual({
    status: 'resolved',
    benefits: { version: 1, singlePlayer: false, multiplayer: false },
    source: 'snapshot',
    mapVersion: null,
  })
})
