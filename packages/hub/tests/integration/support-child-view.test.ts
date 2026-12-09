import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { buildApp, jsonRequest } from '../helpers'
import { kid, seedCreatorsMural } from '../institution-walls'

/**
 * Suporte na área da criança (09/12/2026): o suporte vê o que a criança vê no Hub, só para olhar.
 * A sessão, a guarda e a autorização são conferidas pelo Auth (o dublê de protocolo resolve o
 * ator); aqui fica a regra do Hub: lê como a criança e nunca grava.
 */
function supportOf(headers: Record<string, string>, mode: 'readonly' | 'write' = 'readonly') {
  return {
    ...headers,
    'x-auth-kids-context': 'support',
    'x-auth-impersonator-id': randomUUID(),
    'x-auth-impersonation-mode': mode,
  }
}

describe('suporte na área da criança no Hub', () => {
  test('o suporte vê os murais da criança como ela', async () => {
    const ctx = buildApp()
    await seedCreatorsMural(ctx)
    const child = kid(ctx, () => [])
    const own = await ctx.app.handle(
      jsonRequest('GET', '/hub/my-walls', { headers: child.headers }),
    )
    const seen = await ctx.app.handle(
      jsonRequest('GET', '/hub/my-walls', { headers: supportOf(child.headers) }),
    )
    expect(seen.status).toBe(200)
    expect(await seen.json()).toEqual(await own.json())
  })

  test('o suporte nunca grava no Hub', async () => {
    const ctx = buildApp()
    const child = kid(ctx, () => [])
    for (const [method, path] of [
      ['POST', `/hub/channels/${randomUUID()}/threads`],
      ['POST', `/hub/threads/${randomUUID()}/reactions`],
      ['PATCH', `/hub/threads/${randomUUID()}`],
      ['DELETE', `/hub/comments/${randomUUID()}/reactions/x`],
    ] as const) {
      const res = await ctx.app.handle(
        jsonRequest(method, path, { headers: supportOf(child.headers), body: {} }),
      )
      expect(res.status).toBe(403)
      expect(((await res.json()) as { error: { code: string } }).error.code).toBe('ACCESS_DENIED')
    }
  })

  test('o contexto de suporte em modo escrita não lê nem grava', async () => {
    const ctx = buildApp()
    await seedCreatorsMural(ctx)
    const child = kid(ctx, () => [])
    const res = await ctx.app.handle(
      jsonRequest('GET', '/hub/my-walls', { headers: supportOf(child.headers, 'write') }),
    )
    expect(res.status).toBe(403)
  })
})
