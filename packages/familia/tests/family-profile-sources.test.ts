import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { FamilyProfileSourceView } from '@sistemazero/core/profile-admission'
import {
  collectFamilyProfileInventory,
  collectFamilyProfileSources,
} from '../src/app/(app)/minha-familia/criancas/nova/family-profile-sources'

const familyId = randomUUID(),
  sourceId = randomUUID()
const item = (kind: 'purchase' | 'scholarship'): FamilyProfileSourceView => ({
  source: { kind, id: sourceId, version: 1 },
  profileCapacity: 2,
  allocated: 0,
  endsAt: null,
  resources: [{ kind: 'journey', audience: 'kids' }],
})
const page = (sources: FamilyProfileSourceView[], nextCursor: string | null) => ({
  familyId,
  sources,
  page: { limit: 1, nextCursor },
})

test('área dos pais percorre todas as páginas sem juntar origens com UUID igual', async () => {
  const cursors: Array<string | null> = []
  const sources = await collectFamilyProfileSources(
    familyId,
    async (cursor) => {
      cursors.push(cursor)
      return cursor === null
        ? page([item('purchase')], `purchase:${sourceId}`)
        : page([item('scholarship')], null)
    },
    new AbortController().signal,
  )
  expect(cursors).toEqual([null, `purchase:${sourceId}`])
  expect(sources.map((source) => source.source.kind)).toEqual(['purchase', 'scholarship'])
})

test('inventário incompleto, família divergente e pedido cancelado não viram seleção de fontes', async () => {
  const failure = (promise: Promise<unknown>) =>
    promise.then(
      () => false,
      () => true,
    )
  expect(
    await failure(
      collectFamilyProfileSources(
        familyId,
        async () => page([item('purchase')], `purchase:${sourceId}`),
        new AbortController().signal,
      ),
    ),
  ).toBe(true)
  expect(
    await failure(
      collectFamilyProfileSources(
        familyId,
        async () => ({ ...page([], null), familyId: randomUUID() }),
        new AbortController().signal,
      ),
    ),
  ).toBe(true)
  let calls = 0
  const controller = new AbortController()
  controller.abort()
  expect(
    await failure(
      collectFamilyProfileSources(
        familyId,
        async () => {
          calls++
          return page([], null)
        },
        controller.signal,
      ),
    ),
  ).toBe(true)
  expect(calls).toBe(0)
})

test('Compras distingue a vigência do pacote da contagem de vagas em páginas diferentes', async () => {
  for (const paidPackageUntil of ['2027-01-31T12:00:00.000Z', null, undefined]) {
    const inventario = await collectFamilyProfileInventory(
      familyId,
      async (cursor) =>
        cursor === null
          ? { ...page([item('purchase')], `purchase:${sourceId}`), paidPackageUntil }
          : page([item('scholarship')], null),
      new AbortController().signal,
    )
    expect(inventario.paidPackageUntil).toBe(paidPackageUntil)
    expect(inventario.sources).toHaveLength(2)
  }
})
