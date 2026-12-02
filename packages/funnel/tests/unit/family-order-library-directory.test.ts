import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { gatewayLibraryDirectory } from '../../src/server/family-order/gateway-adapters'
import { OrderDependencyUnavailableError } from '../../src/server/family-order/ports'

function directory(status: number, body: unknown) {
  const calls: { url: string; body: string }[] = []
  const fetchImpl: typeof fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), body: String(init?.body) })
      return Response.json(body, { status })
    },
    { preconnect() {} },
  )
  const adapter = gatewayLibraryDirectory(
    createGatewayClient({
      baseUrl: 'http://gateway.test',
      consumerId: 'funnel',
      hmacSecret: 'segredo-de-teste',
      fetchImpl,
    }),
  )
  return { adapter, calls }
}

async function failure(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => error,
  )
}

describe('diretório das bibliotecas publicadas pelo Members (P1-10)', () => {
  test('devolve o id da biblioteca publicada, pedindo pelo slug assinado', async () => {
    const libraryId = randomUUID()
    const { adapter, calls } = directory(200, { slug: 'matematica', libraryId })
    expect(await adapter.publishedLibraryId('matematica')).toBe(libraryId)
    expect(calls).toHaveLength(1)
    expect(calls[0]?.url).toBe('http://gateway.test/members/internal/activity-libraries/published')
    expect(JSON.parse(calls[0]?.body ?? '{}')).toEqual({ slug: 'matematica' })
  })

  test('biblioteca não publicada responde null, sem inventar id', async () => {
    const { adapter } = directory(200, { slug: 'biblia', libraryId: null })
    expect(await adapter.publishedLibraryId('biblia')).toBeNull()
  })

  test('status, corpo fora do contrato ou slug trocado são indisponibilidade, nunca null', async () => {
    const cases: [number, unknown][] = [
      [401, { error: { message: 'Consumidor interno não autorizado.' } }],
      [404, { error: { message: 'Rota ausente.' } }],
      [503, {}],
      [200, { slug: 'matematica' }],
      [200, { slug: 'matematica', libraryId: 'nao-e-uuid' }],
      [200, { slug: 'outra', libraryId: randomUUID() }],
      [200, { slug: 'matematica', libraryId: randomUUID(), extra: true }],
    ]
    for (const [status, body] of cases) {
      const error = await failure(directory(status, body).adapter.publishedLibraryId('matematica'))
      expect(error instanceof OrderDependencyUnavailableError).toBe(true)
      expect((error as OrderDependencyUnavailableError).dependency).toBe('members')
    }
  })
})
