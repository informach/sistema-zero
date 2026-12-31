/**
 * MP-56: o oráculo das salas e o gerador de interleavings, sem banco. Prova que o gerador é
 * reproduzível pela semente, que o oráculo nunca viola as invariantes em nenhum interleaving e que
 * os cenários alcançam todos os desfechos que a prova contra o banco precisa exercitar
 * (`tests/db/room-interleavings.test.ts` roda os MESMOS cenários contra o serviço de verdade).
 */
import { describe, expect, test } from 'bun:test'
import {
  emptyState,
  generateScenario,
  linearizations,
  ROOM_SCENARIO_STEPS,
  runModel,
  step,
} from './room-model'
import { caseSeed, forEachSeededCase, MP56_BASE_SEED, Rng } from './seeded'

const SCENARIOS = 10_000

describe('MP-56: modelo das salas', () => {
  test('a mesma semente gera o mesmo cenário; outra semente, outro', () => {
    const a = generateScenario(new Rng(caseSeed(MP56_BASE_SEED, 7)), { steps: ROOM_SCENARIO_STEPS })
    const b = generateScenario(new Rng(caseSeed(MP56_BASE_SEED, 7)), { steps: ROOM_SCENARIO_STEPS })
    const c = generateScenario(new Rng(caseSeed(MP56_BASE_SEED, 8)), { steps: ROOM_SCENARIO_STEPS })
    expect(a).toEqual(b)
    expect(c).not.toEqual(a)
  })

  test('recusa não muda nada; a ordem das simultâneas pode mudar o desfecho, nunca as invariantes', () => {
    let state = emptyState()
    const create = (id: string, host: number) => ({ id, kind: 'create' as const, host, author: 0 })
    for (const [n, host] of [0, 1, 2].entries()) state = step(state, create(`c${n}`, host), 0).state
    const refused = step(state, create('c3', 3), 0)
    expect(refused.outcome).toBe('AUTHOR_ROOM_LIMIT')
    expect(refused.state).toEqual(state)
    // Duas criações simultâneas do mesmo anfitrião: uma passa, a outra é recusada, em qualquer ordem.
    const fresh = emptyState()
    const orders = linearizations(fresh, [create('a', 0), create('b', 0)], 0)
    expect(orders.map((order) => Object.values(order.outcomes).sort())).toEqual([
      ['HOST_ROOM_LIMIT', 'created:1'],
      ['HOST_ROOM_LIMIT', 'created:1'],
    ])
  })

  test(`${SCENARIOS} interleavings no oráculo: invariantes depois de cada operação`, () => {
    const seen = new Map<string, number>()
    let operations = 0
    const ran = forEachSeededCase('room-state', SCENARIOS, (rng) => {
      const scenario = generateScenario(rng, { steps: ROOM_SCENARIO_STEPS })
      const { outcomes } = runModel(scenario)
      operations += outcomes.length
      for (const outcome of outcomes) seen.set(outcome, (seen.get(outcome) ?? 0) + 1)
    })
    expect(ran).toBeGreaterThan(0)
    if (ran === SCENARIOS) {
      // Os cenários precisam alcançar cada limite, cerca, fechamento e retomada.
      for (const needed of [
        'create:created:1',
        'create:created:3',
        'create:AUTHOR_ROOM_LIMIT',
        'create:HOST_ROOM_LIMIT',
        'reserveSeat:PLAYER_LIMIT',
        'reserveSeat:STALE_GENERATION',
        'reserveSeat:SERVICE_UNAVAILABLE',
        'consume:TICKET_INVALID',
        'consume:STALE_GENERATION',
        // 31/12/2026: a sala aberta fora do Colyseus de quem pede está passando de processo.
        'open:SERVICE_UNAVAILABLE',
        'claimRecovery:claimed',
        'claimRecovery:closed',
        'claimRecovery:busy',
        'finishRecovery:true',
        'dropped:reconnecting',
        'close:closed',
        'close:SPACE_FORBIDDEN',
        'renew:false',
        'release:true',
      ])
        expect({ needed, seen: (seen.get(needed) ?? 0) > 0 }).toEqual({ needed, seen: true })
    }
    console.info(
      `[MP-56 room-state] ${ran} interleavings, ${operations} operações, semente base ${MP56_BASE_SEED}`,
    )
  }, 300_000)
})
