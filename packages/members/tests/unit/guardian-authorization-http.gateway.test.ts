import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { GuardianAuthorizationRequest } from '@sistemazero/core/family-identity'
import { createGuardianAuthorizationHttpGateway } from '../../src/infrastructure/gateways/guardian-authorization-http.gateway'

const request: GuardianAuthorizationRequest = {
  actor: { userId: randomUUID(), sessionId: randomUUID() },
  profileId: randomUUID(),
  permission: 'manage_consents',
}
const answer = {
  ...request,
  allowed: true,
  authorizationVersion: 3,
  validUntil: '2026-11-30T12:00:02.000Z',
}
test('adapter de guarda envia somente seleção/ator à origem interna e reconsulta em toda operação', async () => {
  const calls: { url: string; method: string | undefined; headers: Headers; body: unknown }[] = []
  const gateway = createGuardianAuthorizationHttpGateway({
    baseUrl: 'http://auth.internal/',
    internalToken: 'synthetic-internal-token',
    fetchImpl: async (url, init) => {
      calls.push({
        url: String(url),
        method: init?.method,
        headers: new Headers(init?.headers),
        body: JSON.parse(String(init?.body)),
      })
      return Response.json(answer)
    },
  })
  expect(await gateway.authorize(request)).toEqual(answer)
  await gateway.authorize(request)
  expect(calls).toHaveLength(2)
  expect(calls[0]?.url).toBe('http://auth.internal/auth/internal/guardian-authorization')
  expect(calls[0]?.method).toBe('POST')
  expect(calls[0]?.headers.get('x-internal-token')).toBe('synthetic-internal-token')
  expect([...(calls[0]?.headers.keys() ?? [])].some((name) => name.startsWith('x-auth-'))).toBe(
    false,
  )
  expect(calls[0]?.body).toEqual(request)
})
test('adapter não converte falha HTTP em ausência de guarda', async () => {
  const gateway = createGuardianAuthorizationHttpGateway({
    baseUrl: 'http://auth.internal',
    internalToken: 'synthetic',
    fetchImpl: async () => new Response('', { status: 503 }),
  })
  await expect(gateway.authorize(request)).rejects.toThrow('503')
})
test('adapter recusa resposta malformada ou autorização sem versão', async () => {
  for (const value of [{ allowed: true }, { ...answer, authorizationVersion: null }]) {
    const gateway = createGuardianAuthorizationHttpGateway({
      baseUrl: 'http://auth.internal',
      internalToken: 'synthetic',
      fetchImpl: async () => Response.json(value),
    })
    await expect(gateway.authorize(request)).rejects.toThrow()
  }
})
test('adapter exige token configurado e valida seleção antes da rede', async () => {
  expect(() =>
    createGuardianAuthorizationHttpGateway({ baseUrl: 'http://auth.internal', internalToken: ' ' }),
  ).toThrow('Token interno')
  let calls = 0
  const gateway = createGuardianAuthorizationHttpGateway({
    baseUrl: 'http://auth.internal',
    internalToken: 'synthetic',
    fetchImpl: async () => {
      calls++
      return Response.json(answer)
    },
  })
  await expect(gateway.authorize({ ...request, profileId: 'perfil-inválido' })).rejects.toThrow()
  expect(calls).toBe(0)
})
test('redirect307 real não encaminha token interno nem pedido parental a outro listener', async () => {
  let captured = 0
  const destination = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: () => {
        captured++
        return Response.json(answer)
      },
    }),
    origin = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: () => Response.redirect(new URL('/capture', destination.url), 307),
    })
  try {
    const gateway = createGuardianAuthorizationHttpGateway({
        baseUrl: origin.url.origin,
        internalToken: 'test-guardian-private-source-token',
      }),
      result = await gateway.authorize(request).then(
        () => null,
        (error: unknown) => error,
      )
    expect({ captured, refused: result instanceof Error }).toEqual({ captured: 0, refused: true })
  } finally {
    await origin.stop(true)
    await destination.stop(true)
  }
})
