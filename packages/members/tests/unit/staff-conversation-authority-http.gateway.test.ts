import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { StaffConversationRequest } from '@sistemazero/core/staff'
import { captureStaffConversationWindow } from '../../src/domain/conversations/staff-conversation-authorization'
import { createStaffConversationAuthorityHttpGateway } from '../../src/infrastructure/gateways/staff-conversation-authority-http.gateway'

const at = Date.parse('2026-12-01T00:00:00.000Z'),
  clock = () => new Date(at),
  request: StaffConversationRequest = {
    actor: { userId: randomUUID(), sessionId: randomUUID() },
    action: 'reply',
  },
  answer = {
    state: 'resolved' as const,
    request,
    role: 'staff' as const,
    userVersion: 0,
    checkedAt: new Date(at).toISOString(),
    validUntil: new Date(at + 2000).toISOString(),
  }

function gateway(
  send: (url: URL, init?: RequestInit) => Promise<Response>,
  readClock = clock,
  token: string | undefined = 'test-token',
) {
  return createStaffConversationAuthorityHttpGateway({
    baseUrl: 'http://auth.internal/',
    internalToken: token,
    clock: readClock,
    fetchImpl: send,
  })
}

test('equipe consulta Auth em cada ação e envia somente SID/conta/finalidade ao endpoint privado', async () => {
  const calls: { url: string; init: RequestInit | undefined }[] = [],
    authority = gateway(async (url, init) => {
      calls.push({ url: String(url), init })
      return Response.json(answer)
    })
  expect(await authority.read(request)).toEqual(answer)
  await authority.read(request)
  expect(calls).toHaveLength(2)
  expect(calls[0]?.url).toBe('http://auth.internal/auth/internal/staff-conversation-authority')
  expect(calls[0]?.init?.method).toBe('POST')
  expect(JSON.parse(String(calls[0]?.init?.body))).toEqual(request)
  expect([...new Headers(calls[0]?.init?.headers)]).toEqual([
    ['content-type', 'application/json'],
    ['x-internal-token', 'test-token'],
  ])
  expect(calls[0]?.init?.signal).toBeInstanceOf(AbortSignal)
})

test('equipe não aceita resposta para outro SID/ator/finalidade, nem mesmo negativa trocada', async () => {
  for (const changed of [
    { ...request, action: 'read' },
    { ...request, actor: { ...request.actor, sessionId: randomUUID() } },
    { ...request, actor: { ...request.actor, userId: randomUUID() } },
  ])
    for (const state of ['resolved', 'denied']) {
      const result =
        state === 'resolved' ? { ...answer, request: changed } : { state, request: changed }
      await expect(gateway(async () => Response.json(result)).read(request)).rejects.toMatchObject({
        code: 'STAFF_AUTHORITY_UNAVAILABLE',
      })
    }
  expect(
    await gateway(async () => Response.json({ state: 'denied', request })).read(request),
  ).toEqual({ state: 'denied', request })
})

test('equipe recusa prova malformada, futura, vencida, longa ou com papel de cliente', async () => {
  for (const change of [
    { validUntil: new Date(at).toISOString() },
    { checkedAt: new Date(at + 1).toISOString() },
    { validUntil: new Date(at + 2001).toISOString() },
    { role: 'customer' },
    { userVersion: -1 },
    { privileged: true },
  ])
    await expect(
      gateway(async () => Response.json({ ...answer, ...change })).read(request),
    ).rejects.toMatchObject({ code: 'STAFF_AUTHORITY_UNAVAILABLE' })
  await expect(gateway(async () => Response.json({})).read(request)).rejects.toMatchObject({
    code: 'STAFF_AUTHORITY_UNAVAILABLE',
  })
})

test('equipe não converte falha HTTP/rede em negativa nem usa token ausente ou relógio inválido', async () => {
  for (const send of [
    async () => new Response('', { status: 503 }),
    async () => {
      throw new DOMException('Aborted', 'AbortError')
    },
    async () => new Response('invalid-json', { status: 200 }),
  ])
    await expect(gateway(send).read(request)).rejects.toMatchObject({
      code: 'STAFF_AUTHORITY_UNAVAILABLE',
    })
  let calls = 0
  const send = async () => {
    calls++
    return Response.json(answer)
  }
  for (const token of ['', ' '])
    await expect(gateway(send, clock, token).read(request)).rejects.toMatchObject({
      code: 'STAFF_AUTHORITY_UNAVAILABLE',
    })
  await expect(gateway(send, () => new Date(Number.NaN)).read(request)).rejects.toMatchObject({
    code: 'STAFF_AUTHORITY_UNAVAILABLE',
  })
  expect(calls).toBe(0)
})

test('equipe captura pedido antes da rede e mantém prazo/finalidade após a resposta', async () => {
  const mutable = { ...request, actor: { ...request.actor } },
    original = structuredClone(mutable),
    authority = gateway(async () => {
      mutable.actor.sessionId = randomUUID()
      return Response.json({ ...answer, request: original })
    })
  expect((await authority.read(mutable)).request).toEqual(original)
  let time = at
  const proof = { ...answer, request: { ...request, actor: { ...request.actor } } },
    captured = captureStaffConversationWindow(proof, 'reply', () => new Date(time))
  proof.validUntil = new Date(at + 4000).toISOString()
  proof.request.actor.userId = randomUUID()
  time = at + 2000
  expect(() => captured.assertCurrent()).toThrow()
  expect(() => captureStaffConversationWindow(answer, 'read', clock)).toThrow('Finalidade')
})
