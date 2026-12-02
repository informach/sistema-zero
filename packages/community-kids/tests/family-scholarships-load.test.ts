import { describe, expect, test } from 'bun:test'
import { loadFamilyScholarships } from '../src/app/pais/conta/_components/family-scholarships-load'

const family = {
  familyId: 'a0000000-0000-4000-8000-000000000001',
  version: 1,
  label: 'Família de Lia',
  createdAt: '2027-01-10T15:00:00.000Z',
}
const page = { families: [family], page: { limit: 50, nextCursor: family.familyId } }

describe('P1-09: leitura completa das bolsas familiares', () => {
  test('falha na página seguinte não vira uma lista parcial ou vazia', async () => {
    await expect(
      loadFamilyScholarships(async (path) => {
        if (path.includes('cursor=')) throw new Error('Auth indisponível')
        return path.includes('/bolsas') ? { items: [] } : page
      }, new AbortController().signal),
    ).rejects.toThrow('Auth indisponível')
  })

  test('cursor repetido não repete consulta de bolsas nem entra em loop', async () => {
    let awards = 0
    await expect(
      loadFamilyScholarships(async (path) => {
        if (path.includes('/bolsas')) {
          awards += 1
          return { items: [] }
        }
        return page
      }, new AbortController().signal),
    ).rejects.toThrow('Paginação')
    expect(awards).toBe(1)
  })

  test('resposta tardia após aborto não dispara leitura de outra família ou página', async () => {
    const response = Promise.withResolvers<unknown>()
    const controller = new AbortController()
    let calls = 0
    const pending = loadFamilyScholarships(() => {
      calls += 1
      return response.promise
    }, controller.signal)
    controller.abort()
    response.resolve(page)
    await expect(pending).rejects.toHaveProperty('name', 'AbortError')
    expect(calls).toBe(1)
  })
})
