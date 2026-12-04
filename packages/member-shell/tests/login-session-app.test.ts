import { afterAll, describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para testar o transporte.
mock.module('server-only', () => ({}))

process.env.JWT_HS256_SECRET ??= 'segredo-de-teste-com-32-caracteres!'
process.env.GATEWAY_URL ??= 'http://gateway.test'

const { createGatewayModule } = await import('../src/server/gateway')

const realFetch = globalThis.fetch
afterAll(() => {
  globalThis.fetch = realFetch
})

/** Captura o corpo que o BFF manda ao Auth (pelo gateway). */
function captureBodies() {
  const bodies: Record<string, unknown>[] = []
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body ?? '{}')))
    return new Response(JSON.stringify({ tokens: null }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }) as unknown as typeof fetch
  return bodies
}

/**
 * Jornada única (J4b): o app da sessão regular sai da config estática do app (o Escola pede
 * `escola`); o Família não manda nada (o Auth usa o padrão) e o Kids continua pelo `platform`.
 */
describe('app da sessão no login (J4b)', () => {
  test('o Escola pede o app no login por senha e por código', async () => {
    const bodies = captureBodies()
    const gateway = createGatewayModule({ audience: 'adult' } as never, { app: 'escola' })
    await gateway.loginRequest('professora@example.com', 'senha')
    await gateway.verifyOtpRequest('professora@example.com', '123456')
    expect(bodies.map((body) => body.app)).toEqual(['escola', 'escola'])
    expect(bodies.some((body) => 'platform' in body)).toBe(false)
  })

  test('o Família não manda app e o Kids manda só o platform', async () => {
    const bodies = captureBodies()
    await createGatewayModule({ audience: 'adult' } as never).loginRequest('a@example.com', 's')
    await createGatewayModule({ audience: 'kids' } as never, { app: 'escola' }).loginRequest(
      'b@example.com',
      's',
    )
    expect(bodies[0]).toEqual({ email: 'a@example.com', password: 's' })
    expect(bodies[1]).toEqual({ email: 'b@example.com', password: 's', platform: 'kids' })
  })
})
