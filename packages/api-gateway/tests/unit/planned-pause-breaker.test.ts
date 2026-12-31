import { describe, expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import type { Forwarder } from '../../src/domain/proxy/forwarder.port'
import type { CircuitBreakerConfig } from '../../src/infrastructure/config/gateway-config.schema'
import { RoundRobinLoadBalancer } from '../../src/infrastructure/load-balancing/round-robin.lb'
import { UpstreamStats } from '../../src/infrastructure/load-balancing/upstream-stats'
import { stripInternalTrustHeaders } from '../../src/infrastructure/proxy/header-rules'
import { ProxyEngine, type ProxyInput } from '../../src/infrastructure/proxy/proxy-engine'
import { InMemoryHealthRegistry } from '../../src/infrastructure/resilience/health-registry'
import { StoreCircuitBreaker } from '../../src/infrastructure/resilience/store-circuit-breaker'
import { createInMemoryStore } from '../../src/infrastructure/store/in-memory-store'

/**
 * Virada, lote V1: com a fonte das criações pausada, o Members responde 503
 * `CREATION_SOURCE_MIGRATING` com `retry-after` e o marcador `x-sz-planned-pause: creation-source`.
 * Esse 503 (e só ele) não conta como falha do upstream: o disjuntor do members (taxa 0,5, mínimo de
 * 20) não abre com a pausa e a saúde passiva não ejeta o alvo. Um 503 comum, ou com outro valor no
 * marcador, continua abrindo. O marcador nunca vem do cliente.
 */
const members: CircuitBreakerConfig = {
  enabled: true,
  failureRate: 0.5,
  minThroughput: 20,
  cooldownMs: 10_000,
}

function harness(answer: () => Response, serviceId = 'members') {
  let calls = 0
  const forwarder: Forwarder = {
    forward: async () => {
      calls++
      return answer()
    },
  }
  const health = new InMemoryHealthRegistry()
  // Relógio parado: todas as respostas caem na mesma janela do disjuntor; sem cache local.
  const breaker = new StoreCircuitBreaker(
    createInMemoryStore(),
    () => members,
    0,
    () => 1_000_000,
  )
  const engine = new ProxyEngine({
    forwarder,
    health,
    stats: new UpstreamStats(),
    breaker,
    logger: createLogger({ level: 'error' }),
  })
  const input = (method: ProxyInput['method'] = 'POST'): ProxyInput => ({
    serviceId,
    targets: [{ id: `${serviceId}-1`, baseUrl: `http://${serviceId}.local`, weight: 1 }],
    lb: new RoundRobinLoadBalancer(),
    method,
    path: '/members/creations/studio/nave/upload',
    headers: new Headers(),
    body: null,
    timeoutMs: 2000,
    retry: { maxRetries: 1, baseDelayMs: 1, maxDelayMs: 1 },
    requestId: 'planned-pause',
  })
  return { engine, input, health, breaker, calls: () => calls }
}

const migrating = (marker: string | null = 'creation-source') =>
  new Response(JSON.stringify({ error: { code: 'CREATION_SOURCE_MIGRATING', message: 'pausa' } }), {
    status: 503,
    headers: {
      'content-type': 'application/json',
      'retry-after': '30',
      ...(marker === null ? {} : { 'x-sz-planned-pause': marker }),
    },
  })

describe('pausa planejada do Members e o disjuntor', () => {
  test('o hold de denúncias não ejeta o Hub nem impede a próxima fila saudável', async () => {
    let held = true
    const h = harness(
      () =>
        held
          ? new Response(JSON.stringify({ error: { code: 'HUB_LEGACY_REPORT_HISTORY_HELD' } }), {
              status: 503,
              headers: { 'x-sz-planned-pause': 'hub-report-history' },
            })
          : new Response(JSON.stringify({ pending: [] }), { status: 200 }),
      'hub',
    )
    // A espera mantém vivo o backoff unref do controle negativo; não retarda o proxy.
    const [first] = await Promise.all([
      h.engine.proxy({ ...h.input('GET'), path: '/hub/admin/reports' }),
      Bun.sleep(50),
    ])
    expect(first.response.status).toBe(503)
    await first.response.body?.cancel()
    expect(h.calls()).toBe(1)
    for (let i = 1; i < 25; i++) {
      const result = await h.engine.proxy({
        ...h.input('GET'),
        path: '/hub/admin/reports',
        retry: { maxRetries: 0, baseDelayMs: 1, maxDelayMs: 1 },
      })
      expect(result.response.status).toBe(503)
      await result.response.body?.cancel()
    }
    expect(h.calls()).toBe(25)
    expect((await h.breaker.beforeCall('hub', 'hub-1')).state).toBe('closed')
    expect(h.health.isHealthy('hub-1')).toBe(true)
    held = false
    const pending = await h.engine.proxy({ ...h.input('GET'), path: '/hub/admin/pending' })
    expect(pending.response.status).toBe(200)
    expect(await pending.response.json()).toEqual({ pending: [] })
    expect(h.calls()).toBe(26)
  })

  test('25 respostas da fonte pausada não abrem o disjuntor; a resposta chega com retry-after', async () => {
    const h = harness(() => migrating())
    for (let i = 0; i < 25; i++) {
      const result = await h.engine.proxy(h.input())
      expect(result.response.status).toBe(503)
      expect(result.response.headers.get('retry-after')).toBe('30')
      await result.response.body?.cancel()
    }
    expect(h.calls()).toBe(25)
    expect((await h.breaker.beforeCall('members', 'members-1')).state).toBe('closed')
    expect(h.health.isHealthy('members-1')).toBe(true)
    // A próxima chamada ainda chega ao Members.
    await (await h.engine.proxy(h.input())).response.body?.cancel()
    expect(h.calls()).toBe(26)
  })

  test('25 503 comuns abrem o disjuntor e as chamadas seguintes nem chegam ao Members', async () => {
    const h = harness(
      () =>
        new Response(JSON.stringify({ error: { code: 'LEARNING_STORAGE_UNAVAILABLE' } }), {
          status: 503,
          headers: { 'content-type': 'application/json' },
        }),
    )
    for (let i = 0; i < 25; i++) await (await h.engine.proxy(h.input())).response.body?.cancel()
    const before = h.calls()
    expect((await h.breaker.beforeCall('members', 'members-1')).state).toBe('open')
    await (await h.engine.proxy(h.input())).response.body?.cancel()
    expect(h.calls()).toBe(before)
  })

  test('marcador ausente ou com outro valor não vale: o 503 conta como falha', async () => {
    for (const marker of [null, 'outra-coisa', 'CREATION-SOURCE']) {
      const h = harness(() => migrating(marker))
      for (let i = 0; i < 25; i++) await (await h.engine.proxy(h.input())).response.body?.cancel()
      expect({ marker, state: (await h.breaker.beforeCall('members', 'members-1')).state }).toEqual(
        { marker, state: 'open' },
      )
    }
  })

  test('a pausa não é repetida na hora, nem em método idempotente', async () => {
    const h = harness(() => migrating())
    await (await h.engine.proxy(h.input('DELETE'))).response.body?.cancel()
    expect(h.calls()).toBe(1)
    // Um 503 comum em DELETE continua tentando de novo (maxRetries 1). A espera do app é `unref`
    // (Gotcha 3): um `Bun.sleep` em paralelo mantém o laço vivo até a nova tentativa.
    const plain = harness(() => new Response(null, { status: 503 }))
    const [retried] = await Promise.all([plain.engine.proxy(plain.input('DELETE')), Bun.sleep(50)])
    await retried.response.body?.cancel()
    expect(plain.calls()).toBe(2)
  })

  test('o marcador do cliente é removido antes do upstream', () => {
    const inbound = new Headers({
      'x-sz-planned-pause': 'creation-source',
      'content-type': 'application/json',
    })
    stripInternalTrustHeaders(inbound)
    expect(inbound.get('x-sz-planned-pause')).toBeNull()
    expect(inbound.get('content-type')).toBe('application/json')
  })

  test('MP-54: a sala nova recusada por capacidade não abre o disjuntor de quem já joga', async () => {
    const full = () =>
      new Response(JSON.stringify({ error: { code: 'CAPACITY_REACHED' } }), {
        status: 503,
        headers: {
          'content-type': 'application/json',
          'retry-after': '60',
          'x-sz-planned-pause': 'multiplayer-capacity',
        },
      })
    const h = harness(full, 'multiplayer')
    for (let i = 0; i < 25; i++) {
      const result = await h.engine.proxy({ ...h.input(), path: '/multiplayer/v1/rooms' })
      expect(result.response.status).toBe(503)
      expect(result.response.headers.get('retry-after')).toBe('60')
      await result.response.body?.cancel()
    }
    // Nenhuma nova tentativa na hora, disjuntor fechado e alvo saudável: sair da sala, voltar e a
    // equipe encerrar continuam chegando ao serviço.
    expect(h.calls()).toBe(25)
    expect((await h.breaker.beforeCall('multiplayer', 'multiplayer-1')).state).toBe('closed')
    expect(h.health.isHealthy('multiplayer-1')).toBe(true)
  })
})

test('placar indisponível não duplica leituras nem derruba as aulas do Members', async () => {
  let waiting = true
  const h = harness(() =>
    waiting
      ? Response.json(
          { error: { code: 'CURRENT_COHORT_UNAVAILABLE' } },
          { status: 503, headers: { 'x-sz-planned-pause': 'current-cohort' } },
        )
      : Response.json({ ok: true }),
  )
  for (let i = 0; i < 25; i++) {
    const result = await h.engine.proxy({
      ...h.input('GET'),
      path: i % 2 ? '/members/gamification/league/me' : '/members/gamification/ranking',
    })
    expect(result.response.status).toBe(503)
    expect(result.attempts).toBe(1)
    expect(await result.response.json()).toEqual({ error: { code: 'CURRENT_COHORT_UNAVAILABLE' } })
  }
  expect(h.calls()).toBe(25)
  expect(h.health.isHealthy('members-1')).toBe(true)
  expect((await h.breaker.beforeCall('members', 'members-1')).state).toBe('closed')
  waiting = false
  const lesson = await h.engine.proxy({ ...h.input('GET'), path: '/members/lessons/test' })
  expect(lesson.response.status).toBe(200)
  await lesson.response.body?.cancel()
})
