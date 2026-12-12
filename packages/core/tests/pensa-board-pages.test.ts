import { expect, test } from 'bun:test'
import { PensaBoardListQuerySchema, PensaBoardPageRequestSchema } from '../src/pensa'

test('consulta paginada conserva o cursor UTC6 e valida limites antes da fonte', () => {
  const after = { id: crypto.randomUUID(), updatedAt: '2027-01-01T00:00:00.123456Z' }
  expect(
    PensaBoardListQuerySchema.parse({ page: '1', limit: '24', after: JSON.stringify(after) }),
  ).toEqual({ page: '1', limit: 24, after })
  expect(PensaBoardListQuerySchema.parse({})).toEqual({})
  expect(PensaBoardPageRequestSchema.parse({})).toEqual({ limit: 24 })
  for (const invalid of [
    { page: '1', limit: '101' },
    { page: '1', limit: '0' },
    { page: '1', after: '{' },
    { after: JSON.stringify(after) },
    { page: '1', after: JSON.stringify({ ...after, updatedAt: '2027-01-01T00:00:00.123Z' }) },
    { page: '1', profileId: crypto.randomUUID() },
  ])
    expect(PensaBoardListQuerySchema.safeParse(invalid).success).toBe(false)
})
