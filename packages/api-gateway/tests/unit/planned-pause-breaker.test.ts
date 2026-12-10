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

function harness(answer: () => Response) {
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
    serviceId: 'members',
    targets: [{ id: 'members-1', baseUrl: 'http://members.local', weight: 1 }],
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
})
