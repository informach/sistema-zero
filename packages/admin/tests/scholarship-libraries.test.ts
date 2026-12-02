import { describe, expect, test } from 'bun:test'
import { loadScholarshipLibraries } from '../src/app/admin/bolsas/scholarship-libraries'

const first = {
  id: 'a0000000-0000-4000-8000-000000000001',
  slug: 'matematica',
  title: 'Matemática',
}
const second = {
  id: 'a0000000-0000-4000-8000-000000000002',
  slug: 'biblia',
  title: 'Histórias da Bíblia',
}

describe('P1-09: escolhas do catálogo publicado', () => {
  test('carrega todas as páginas e mantém temas abertos', async () => {
    const calls: string[] = []
    const libraries = await loadScholarshipLibraries(async (path) => {
      calls.push(path)
      return path.includes('afterId=')
        ? { items: [second], nextCursor: null }
        : { items: [first], nextCursor: first.id }
    }, new AbortController().signal)
    expect(libraries).toEqual([first, second])
    expect(calls).toEqual([
      '/api/scholarships/libraries?limit=100',
      `/api/scholarships/libraries?limit=100&afterId=${first.id}`,
    ])
  })

  test('falha na página seguinte não devolve catálogo parcial; cursor repetido não gera loop', async () => {
    let calls = 0
    await expect(
      loadScholarshipLibraries(async () => {
        if (++calls === 2) throw new Error('Members indisponível')
        return { items: [first], nextCursor: first.id }
      }, new AbortController().signal),
    ).rejects.toThrow('Members indisponível')
    await expect(
      loadScholarshipLibraries(
        async () => ({ items: [first], nextCursor: first.id }),
        new AbortController().signal,
      ),
    ).rejects.toThrow('Paginação')
  })

  test('fechar o diálogo descarta a resposta tardia e não consulta a próxima página', async () => {
    const response = Promise.withResolvers<unknown>()
    const controller = new AbortController()
    let calls = 0
    const pending = loadScholarshipLibraries(() => {
      calls += 1
      return response.promise
    }, controller.signal)
    controller.abort()
    response.resolve({ items: [first], nextCursor: first.id })
    await expect(pending).rejects.toHaveProperty('name', 'AbortError')
    expect(calls).toBe(1)
  })
})
