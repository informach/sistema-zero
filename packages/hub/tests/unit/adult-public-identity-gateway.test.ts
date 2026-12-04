import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createAdultPublicIdentityHttpGateway } from '../../src/infrastructure/gateways/adult-public-identity-http.gateway'

describe('apelidos públicos no Auth', () => {
  test('lotes de 200, token interno e só o que foi pedido', async () => {
    const calls: Array<{ url: string; token: string | null; ids: string[] }> = []
    const ids = Array.from({ length: 250 }, () => randomUUID())
    const intruder = randomUUID()
    const source = createAdultPublicIdentityHttpGateway({
      baseUrl: 'http://auth.internal:3002',
      internalToken: 'token-interno-de-teste',
      timeoutMs: 1000,
      fetchImpl: async (url, init) => {
        const body = JSON.parse(String(init.body)) as { userIds: string[] }
        calls.push({
          url: url.href,
          token: new Headers(init.headers).get('x-internal-token'),
          ids: body.userIds,
        })
        return Response.json({
          identities: [
            ...body.userIds.map((userId, index) => ({
              userId,
              nickname: index === 0 ? 'Mari Criadora' : null,
              moderated: index === 1,
            })),
            ...(calls.length === 1
              ? [{ userId: intruder, nickname: 'Outro', moderated: false }]
              : []),
          ].slice(0, 200),
        })
      },
    })
    const found = await source.read([...ids, ids[0] as string])
    expect(calls.map((call) => call.ids.length)).toEqual([200, 50])
    expect(calls[0]?.url).toBe('http://auth.internal:3002/auth/internal/adult-public-identities')
    expect(calls[0]?.token).toBe('token-interno-de-teste')
    expect(found.get(ids[0] as string)).toEqual({ nickname: 'Mari Criadora', moderated: false })
    expect(found.get(ids[1] as string)).toEqual({ nickname: null, moderated: true })
    expect(found.has(intruder)).toBe(false)
  })

  test('status ou contrato errado lança (quem chama fecha em neutro)', async () => {
    const make = (response: Response) =>
      createAdultPublicIdentityHttpGateway({
        baseUrl: 'http://auth.internal:3002',
        internalToken: 'token-interno-de-teste',
        timeoutMs: 1000,
        fetchImpl: async () => response,
      })
    await expect(make(new Response('{}', { status: 503 })).read([randomUUID()])).rejects.toThrow()
    await expect(
      make(Response.json({ identities: [{ userId: 'x', nickname: 1 }] })).read([randomUUID()]),
    ).rejects.toThrow()
  })
})
