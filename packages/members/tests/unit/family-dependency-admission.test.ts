import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import type { FamilyDependencyFacts } from '@sistemazero/core/family-continuity'
import { FamilyDependencyAdmission } from '../../src/application/profile-admission/family-dependency-admission'
import {
  FamilyDependencyUnavailableError,
  FamilyDependentIneligibleError,
} from '../../src/domain/access-rights/family-dependency.errors'

function setup(required = true) {
  const base = Date.parse('2026-12-10T12:00:00Z')
  let now = base,
    elapsed = 0,
    reads = 0
  const profileId = randomUUID(),
    familyId = randomUUID()
  const source = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
  const deadline = '2027-03-05T03:00:00.000Z'
  let change = (frame: FamilyDependencyFacts) => frame
  const classified: string[] = []
  const window = createAuthorityWindow({
    clock: () => new Date(now),
    monotonic: () => elapsed,
    unavailable: () => new FamilyDependencyUnavailableError(),
  })
  const admission = new FamilyDependencyAdmission({
    clock: () => new Date(now),
    sources: {
      allocationCandidates: async () => [],
      requiresDependency: async (source) => {
        classified.push(source.id)
        return required
      },
    },
    facts: {
      read: async (request) => {
        reads++
        return change({
          source: 'auth-family-dependency-facts-v1',
          request,
          checkedAt: request.window.checkedAt,
          validUntil: request.window.validUntil,
          records: request.profileIds.map((id) => ({
            state: 'known',
            profileId: id,
            familyId,
            profileAgeVersion: 7,
            dependentUntil: deadline,
          })),
        })
      },
    },
  })
  return {
    admission,
    source,
    profileId,
    familyId,
    deadline,
    window,
    reads: () => reads,
    classified,
    advance: (ms: number, civil = true) => {
      elapsed += ms
      if (civil) now += ms
    },
    change: (fn: typeof change) => {
      change = fn
    },
  }
}

test('a prova em lote fornece somente o prazo e a versão etária para persistir na vaga', async () => {
  const h = setup()
  const prepared = await h.admission.prepare(h.source, [h.profileId], h.window)
  expect(prepared.allocation(h.source, h.profileId, h.familyId, 0)).toEqual({
    familyDependentUntil: new Date(h.deadline),
    familyDependencyAgeVersion: 7,
  })
  expect(h.reads()).toBe(1)
})

test('a pré-leitura sem exigência dispensa o Auth, mas não isenta uma fonte alterada depois', async () => {
  const h = setup(false)
  const prepared = await h.admission.prepare(h.source, [h.profileId], h.window)
  expect(h.reads()).toBe(0)
  expect(() => prepared.allocation(h.source, h.profileId, h.familyId, 0)).toThrow(
    FamilyDependencyUnavailableError,
  )
})

test('a prova não serve para outra fonte nem para perfil não consultado', async () => {
  const h = setup()
  const prepared = await h.admission.prepare(h.source, [h.profileId], h.window)
  expect(() =>
    prepared.allocation({ ...h.source, id: randomUUID() }, h.profileId, h.familyId, 0),
  ).toThrow(FamilyDependencyUnavailableError)
  expect(() => prepared.allocation(h.source, randomUUID(), h.familyId, 0)).toThrow(
    FamilyDependencyUnavailableError,
  )
})

test('o pagador não transforma perfil de outra família em dependente', async () => {
  const h = setup()
  const prepared = await h.admission.prepare(h.source, [h.profileId], h.window)
  expect(() => prepared.allocation(h.source, h.profileId, randomUUID(), 0)).toThrow(
    FamilyDependentIneligibleError,
  )
})

test('uma prova anterior à revisão já observada não admite nem reatribui uma vaga', async () => {
  const h = setup()
  const prepared = await h.admission.prepare(h.source, [h.profileId], h.window)
  expect(() => prepared.allocation(h.source, h.profileId, h.familyId, 8)).toThrow(
    FamilyDependencyUnavailableError,
  )
  expect(prepared.allocation(h.source, h.profileId, h.familyId, 7).familyDependencyAgeVersion).toBe(
    7,
  )
})

test('data desconhecida não inventa prazo para a nova vaga familiar', async () => {
  const h = setup()
  h.change((frame) => ({ ...frame, records: [{ state: 'unknown', profileId: h.profileId }] }))
  const prepared = await h.admission.prepare(h.source, [h.profileId], h.window)
  expect(() => prepared.allocation(h.source, h.profileId, h.familyId, 0)).toThrow(
    FamilyDependentIneligibleError,
  )
})

test('o instante exato do aniversário de25 já não admite a vaga de dependente', async () => {
  const h = setup()
  h.change((frame) => ({
    ...frame,
    records: [
      {
        state: 'known',
        profileId: h.profileId,
        familyId: h.familyId,
        profileAgeVersion: 7,
        dependentUntil: frame.checkedAt,
      },
    ],
  }))
  const prepared = await h.admission.prepare(h.source, [h.profileId], h.window)
  expect(() => prepared.allocation(h.source, h.profileId, h.familyId, 0)).toThrow(
    FamilyDependentIneligibleError,
  )
})

test('o contrato recebido precisa corresponder ao mesmo pedido e janela', async () => {
  const h = setup()
  const other = randomUUID()
  h.change((frame) => ({
    ...frame,
    request: { ...frame.request, profileIds: [other] },
    records: [{ state: 'unknown', profileId: other }],
  }))
  await expect(h.admission.prepare(h.source, [h.profileId], h.window)).rejects.toBeInstanceOf(
    FamilyDependencyUnavailableError,
  )
})

test('a leitura factual consome o prazo físico original mesmo com relógio civil parado', async () => {
  const h = setup()
  h.change((frame) => {
    h.advance(2000, false)
    return frame
  })
  await expect(h.admission.prepare(h.source, [h.profileId], h.window)).rejects.toBeInstanceOf(
    FamilyDependencyUnavailableError,
  )
})

test('a prova não renova o orçamento após o recebimento', async () => {
  const h = setup()
  h.advance(1500, false)
  const prepared = await h.admission.prepare(h.source, [h.profileId], h.window)
  expect(prepared.remainingMs()).toBe(500)
  h.advance(500, false)
  expect(() => prepared.allocation(h.source, h.profileId, h.familyId, 0)).toThrow(
    FamilyDependencyUnavailableError,
  )
})

test('prazo factual menor continua valendo na escrita', async () => {
  const h = setup()
  h.change((frame) => ({
    ...frame,
    validUntil: new Date(Date.parse(frame.checkedAt) + 700).toISOString(),
  }))
  const prepared = await h.admission.prepare(h.source, [h.profileId], h.window)
  h.advance(700)
  expect(() => prepared.allocation(h.source, h.profileId, h.familyId, 0)).toThrow(
    FamilyDependencyUnavailableError,
  )
})

test('a primeira entrega usa o plano confiável sem procurar uma fonte ainda inexistente', async () => {
  const h = setup(false)
  const prepared = await h.admission.prepareRequired(h.source, [h.profileId], h.window)
  expect(prepared.required).toBe(true)
  expect(prepared.allocation(h.source, h.profileId, h.familyId, 0).familyDependentUntil).toEqual(
    new Date(h.deadline),
  )
  expect(h.reads()).toBe(1)
  expect(h.classified).toEqual([])
})

test('a extra consulta a base, mas sua prova não pode ser usada para alterar a própria base', async () => {
  const h = setup()
  const base = { kind: 'purchase' as const, id: randomUUID() }
  const prepared = await h.admission.prepareInherited(h.source, base, [h.profileId], h.window)
  expect(h.classified).toEqual([base.id])
  expect(prepared.allocation(h.source, h.profileId, h.familyId, 0).familyDependencyAgeVersion).toBe(
    7,
  )
  expect(() => prepared.allocation(base, h.profileId, h.familyId, 0)).toThrow(
    FamilyDependencyUnavailableError,
  )
})

test('o corte do aniversário reduz o orçamento da escrita, inclusive com relógio civil parado', async () => {
  const h = setup()
  h.change((frame) => ({
    ...frame,
    records: [
      {
        state: 'known',
        profileId: h.profileId,
        familyId: h.familyId,
        profileAgeVersion: 7,
        dependentUntil: new Date(Date.parse(frame.checkedAt) + 700).toISOString(),
      },
    ],
  }))
  const prepared = await h.admission.prepare(h.source, [h.profileId], h.window)
  prepared.allocation(h.source, h.profileId, h.familyId, 0)
  expect(prepared.remainingMs()).toBe(700)
  h.advance(700, false)
  expect(() => prepared.assertCurrent()).toThrow(FamilyDependencyUnavailableError)
})
