import { expect, test } from 'bun:test'
import { AuthorityWindowSchema } from '../contracts'
import { LearningExecutionWindowSchema } from '../learning-identity'
import { FamilyDependencyFactsRequestSchema, FamilyDependencyFactsSchema } from './dependency-facts'

const first = '11111111-1111-4111-8111-111111111111',
  second = '22222222-2222-4222-8222-222222222222',
  checkedAt = '2026-12-10T12:00:00.000Z',
  validUntil = '2026-12-10T12:00:02.000Z'
const request = {
  purpose: 'family_dependency_facts_v1',
  profileIds: [first, second],
  window: { checkedAt, validUntil },
}
const frame = {
  source: 'auth-family-dependency-facts-v1',
  request,
  records: [
    {
      state: 'known',
      profileId: first,
      familyId: second,
      profileAgeVersion: 1,
      dependentUntil: '2026-12-10T03:00:00.000Z',
    },
    { state: 'unknown', profileId: second },
  ],
  checkedAt,
  validUntil,
}

test('a fonte financeira correlaciona todos os perfis e não renova a janela original', () => {
  expect(LearningExecutionWindowSchema).toBe(AuthorityWindowSchema)
  expect(FamilyDependencyFactsSchema.safeParse(frame).success).toBe(true)
  for (const changed of [
    { ...frame, records: [...frame.records].reverse() },
    { ...frame, records: frame.records.slice(0, 1) },
    { ...frame, validUntil: '2026-12-10T12:00:02.001Z' },
    { ...frame, checkedAt: '2026-12-10T12:00:00.001Z' },
    { ...frame, validUntil: checkedAt },
    { ...frame, records: [{ ...frame.records[0], birthDate: '2001-12-10' }, frame.records[1]] },
    { ...frame, records: [{ ...frame.records[0], permissions: [] }, frame.records[1]] },
  ])
    expect(FamilyDependencyFactsSchema.safeParse(changed).success).toBe(false)
})

test('a consulta financeira recusa perfis repetidos, lote vazio, dados excedentes e prazos inválidos', () => {
  expect(FamilyDependencyFactsRequestSchema.safeParse(request).success).toBe(true)
  for (const input of [
    { ...request, profileIds: [] },
    { ...request, profileIds: [first, first] },
    { ...request, profileIds: [first.toUpperCase(), first] },
    { ...request, birthDate: '2001-12-10' },
    { ...request, window: { checkedAt, validUntil: checkedAt } },
    { ...request, window: { checkedAt, validUntil: '2026-12-10T12:00:03.000Z' } },
  ])
    expect(FamilyDependencyFactsRequestSchema.safeParse(input).success).toBe(false)
})
