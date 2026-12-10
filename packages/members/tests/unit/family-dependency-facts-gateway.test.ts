import { expect, test } from 'bun:test'
import {
  FAMILY_DEPENDENCY_FACTS_PATH,
  type FamilyDependencyFacts,
  type FamilyDependencyFactsRequest,
} from '@sistemazero/core/family-continuity'
import { FamilyDependencyUnavailableError } from '../../src/domain/access-rights/family-dependency.errors'
import { createFamilyDependencyFactsHttpGateway } from '../../src/infrastructure/gateways/family-dependency-facts-http.gateway'

const base = Date.parse('2026-12-10T12:00:00Z'),
  first = '11111111-1111-4111-8111-111111111111',
  second = '22222222-2222-4222-8222-222222222222'
const request: FamilyDependencyFactsRequest = {
  purpose: 'family_dependency_facts_v1',
  profileIds: [first],
  window: {
    checkedAt: new Date(base).toISOString(),
    validUntil: new Date(base + 2000).toISOString(),
  },
}
const frame: FamilyDependencyFacts = {
  source: 'auth-family-dependency-facts-v1',
  request,
  records: [{ state: 'unknown', profileId: first }],
  ...request.window,
}
function setup(options: { baseUrl?: string; token?: string } = {}) {
  let now = base,
    calls = 0
  let reply: (url: URL, init: RequestInit) => Response | Promise<Response> = () =>
    Response.json(frame)
  const reader = createFamilyDependencyFactsHttpGateway({
    baseUrl: options.baseUrl ?? 'https://auth.example.invalid',
    internalToken: options.token ?? 'qa-internal-only',
    clock: () => new Date(now),
    fetchImpl: async (url, init) => {
      calls++
      return reply(url, init)
    },
  })
  return {
    reader,
    calls: () => calls,
    setNow: (at: number) => {
      now = at
    },
    reply: (next: typeof reply) => {
      reply = next
    },
  }
}

test('a leitura financeira preserva o lote/janela e só apresenta a identidade do serviço', async () => {
  const h = setup()
  h.reply((url, init) => {
    expect(url.pathname).toBe(FAMILY_DEPENDENCY_FACTS_PATH)
    expect(init).toMatchObject({ method: 'POST', redirect: 'error', cache: 'no-store' })
    expect(init.headers).toEqual({
      'content-type': 'application/json',
      'x-internal-token': 'qa-internal-only',
      'x-consumer-id': 'members',
    })
    expect(JSON.parse(String(init.body))).toEqual(request)
    expect(init.signal?.aborted).toBe(false)
    return Response.json(frame)
  })
  expect(await h.reader.read(request)).toEqual(frame)
  expect(h.calls()).toBe(1)
})

test('fatos de outro lote, mesmo com frame válido, não são aceitos para o pedido original', async () => {
  const h = setup()
  h.reply(() =>
    Response.json({
      ...frame,
      request: { ...request, profileIds: [second] },
      records: [{ state: 'unknown', profileId: second }],
    }),
  )
  await expect(h.reader.read(request)).rejects.toBeInstanceOf(FamilyDependencyUnavailableError)
  expect(h.calls()).toBe(1)
})

test('a espera da rede ou a janela menor do Auth não renova os2s', async () => {
  for (const returnedEnd of [500, 2000]) {
    const h = setup()
    h.reply(() => {
      h.setNow(base + returnedEnd)
      return Response.json({ ...frame, validUntil: new Date(base + returnedEnd).toISOString() })
    })
    await expect(h.reader.read(request)).rejects.toBeInstanceOf(FamilyDependencyUnavailableError)
  }
})

test('a leitura do corpo e o relógio para trás também são conferidos antes de devolver os fatos', async () => {
  const h = setup()
  h.reply(
    () =>
      new Response(
        new ReadableStream(
          {
            pull(controller) {
              h.setNow(base + 2000)
              controller.enqueue(new TextEncoder().encode(JSON.stringify(frame)))
              controller.close()
            },
          },
          { highWaterMark: 0 },
        ),
      ),
  )
  await expect(h.reader.read(request)).rejects.toBeInstanceOf(FamilyDependencyUnavailableError)
  const rollback = setup()
  rollback.reply(() => {
    rollback.setNow(base - 1)
    return Response.json(frame)
  })
  await expect(rollback.reader.read(request)).rejects.toBeInstanceOf(
    FamilyDependencyUnavailableError,
  )
})

test('corpo excessivo, status inesperado e origem não configurada falham sem retry', async () => {
  for (const response of [
    new Response('x'.repeat(64 * 1024 + 1), { headers: { 'content-length': '0' } }),
    Response.json(frame, { status: 503 }),
    Response.json(frame, { status: 302 }),
  ]) {
    const h = setup()
    h.reply(() => response)
    await expect(h.reader.read(request)).rejects.toBeInstanceOf(FamilyDependencyUnavailableError)
    expect(h.calls()).toBe(1)
  }
  for (const options of [
    { token: '' },
    { baseUrl: 'file:///fixture' },
    { baseUrl: 'https://user:fixture@auth.example.invalid' },
  ]) {
    const h = setup(options)
    await expect(h.reader.read(request)).rejects.toBeInstanceOf(FamilyDependencyUnavailableError)
    expect(h.calls()).toBe(0)
  }
})

test('cancelamento do consumidor e pedido com relógio futuro não iniciam o RPC', async () => {
  const h = setup(),
    controller = new AbortController()
  controller.abort()
  await expect(h.reader.read(request, controller.signal)).rejects.toBeInstanceOf(
    FamilyDependencyUnavailableError,
  )
  h.setNow(base - 1)
  await expect(h.reader.read(request)).rejects.toBeInstanceOf(FamilyDependencyUnavailableError)
  expect(h.calls()).toBe(0)
})
