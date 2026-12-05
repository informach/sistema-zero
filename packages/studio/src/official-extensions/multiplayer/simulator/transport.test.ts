import { describe, expect, test } from 'bun:test'
import {
  type ConfirmedSnapshot,
  type KernelInput,
  MULTIPLAYER_LIMITS_V1 as limits,
} from '@sistemazero/core/multiplayer'
import { createVirtualNetwork, MIN_RETRANSMIT_MS, TICK_MS, type UplinkCommand } from './transport'
import { LocalRoomError, NETWORK_PRESETS, type NetworkProfile } from './types'

const input = (seq: number, slot: 1 | 2 | 3 | 4 = 1): KernelInput => ({
  playerSlot: slot,
  seatEpoch: 1,
  seq,
  tick: seq,
  action: 'move',
  values: [1, 0],
})
const snapshot = (tick: number, padding = 0): ConfirmedSnapshot =>
  ({ publicState: { tick }, padding: 'x'.repeat(padding) }) as unknown as ConfirmedSnapshot
const command = (n: number, slot: 1 | 2 = 1): UplinkCommand => ({
  kind: 'command',
  slot,
  seatEpoch: 1,
  viewTick: n,
  command: {
    operationId: `a0000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    expectedRevision: 0,
    action: 'fire',
    entityId: null,
    values: [],
  },
})
const profile = (overrides: Partial<NetworkProfile>): NetworkProfile => ({
  ...NETWORK_PRESETS.ideal,
  ...overrides,
})

/** Roda N ticks mandando um controle e um estado por tick; devolve o que chegou e quando. */
function run(seed: number, chosen: NetworkProfile, ticks = 300) {
  const network = createVirtualNetwork({ seed, profile: chosen })
  const up: number[][] = []
  const down: number[][] = []
  for (let tick = 1; tick <= ticks; tick++) {
    network.sendInput(1, input(tick))
    network.sendSnapshot(1, snapshot(tick))
    network.advanceTick()
    up.push(network.takeUplink().map((m) => (m.kind === 'input' ? m.input.seq : -1)))
    down.push(network.takeDownlink(1).map((s) => s.publicState.tick))
  }
  return { up, down, counters: network.counters }
}

describe('rede simulada da sala local', () => {
  test('a mesma semente repete exatamente a mesma rede; outra semente muda', () => {
    const chosen = NETWORK_PRESETS['unstable-mobile']
    expect(run(7, chosen)).toEqual(run(7, chosen))
    expect(run(8, chosen)).not.toEqual(run(7, chosen))
  })

  test('sem atraso, tudo chega no tick seguinte, uma vez e em ordem', () => {
    const { up, down, counters } = run(1, NETWORK_PRESETS.ideal, 50)
    expect(up).toEqual(Array.from({ length: 50 }, (_, i) => [i + 1]))
    expect(down).toEqual(Array.from({ length: 50 }, (_, i) => [i + 1]))
    expect(counters).toMatchObject({ lost: 0, duplicated: 0, reordered: 0 })
  })

  test('o atraso e a variação são medidos em ms do relógio da rede, não em ticks', () => {
    const network = createVirtualNetwork({ seed: 3, profile: profile({ latencyMs: 100 }) })
    network.sendInput(1, input(1))
    let ticks = 0
    while (!network.takeUplink().length) {
      network.advanceTick()
      ticks++
    }
    // 100 ms = 3 ticks de 33,3 ms (o terceiro passa de 100).
    expect(ticks).toBe(Math.ceil(100 / TICK_MS))
    expect(network.now).toBeCloseTo(ticks * TICK_MS, 6)
  })

  test('controles podem se perder, duplicar e passar na frente; estados nunca se perdem nem trocam de ordem', () => {
    const { up, down, counters } = run(
      11,
      profile({ latencyMs: 60, jitterMs: 80, loss: 0.2, duplicate: 0.2, reorder: 0.3 }),
      600,
    )
    const inputs = up.flat()
    expect(new Set(inputs).size).toBeLessThan(600) // houve perda
    expect(inputs.length).toBeGreaterThan(new Set(inputs).size) // houve duplicata
    expect(inputs.some((seq, i) => i > 0 && seq < inputs[i - 1]!)).toBe(true) // fora de ordem
    const states = down.flat()
    // O canal confiável entrega tudo, em ordem; duplicata é reenvio logo após o original.
    expect([...new Set(states)]).toEqual(
      Array.from({ length: new Set(states).size }, (_, i) => i + 1),
    )
    expect(states.every((tick, i) => i === 0 || tick >= states[i - 1]!)).toBe(true)
    expect(counters.lost).toBeGreaterThan(0)
    expect(counters.reordered).toBeGreaterThan(0)
  })

  test('perda no canal confiável atrasa o reenvio e segura os pacotes seguintes', () => {
    // Semente achada para a primeira jogada perder (loss 0,5): conferido abaixo.
    for (let seed = 1; seed < 50; seed++) {
      const network = createVirtualNetwork({
        seed,
        profile: profile({ latencyMs: 30, loss: 0.5 }),
      })
      network.sendCommand(command(1))
      network.sendCommand(command(2))
      if (network.counters.lost === 0) continue
      let arrived: string[] = []
      while (!arrived.length) {
        network.advanceTick()
        arrived = network
          .takeUplink()
          .map((m) => (m.kind === 'command' ? m.command.operationId.slice(-1) : '?'))
      }
      expect(network.now).toBeGreaterThanOrEqual(30 + MIN_RETRANSMIT_MS)
      // O segundo nunca passa na frente do primeiro.
      expect(arrived[0]).toBe('1')
      return
    }
    throw new Error('nenhuma semente perdeu o primeiro pacote')
  })

  test(`recusa o ${limits.maxQueuedInputsPerPlayer + 1}º controle a caminho, por jogador`, () => {
    const network = createVirtualNetwork({ seed: 1, profile: profile({ latencyMs: 1000 }) })
    for (let seq = 1; seq <= limits.maxQueuedInputsPerPlayer; seq++)
      network.sendInput(1, input(seq))
    expect(network.queuedInputs(1)).toBe(limits.maxQueuedInputsPerPlayer)
    expect(() => network.sendInput(1, input(65))).toThrow(LocalRoomError)
    try {
      network.sendInput(1, input(65))
    } catch (error) {
      expect((error as LocalRoomError).code).toBe('INPUT_QUEUE_FULL')
    }
    // A fila é por jogador: o jogador 2 continua mandando.
    network.sendInput(2, input(1, 2))
    expect(network.queuedInputs(2)).toBe(1)
  })

  test(`a fila de envio de uma conexão não passa de ${limits.maxConnectionSendQueueBytes} bytes`, () => {
    const big = snapshot(1, 60 * 1024)
    // Só atraso: o que já saiu está a caminho, não na fila de envio. Nada estoura.
    const slow = createVirtualNetwork({ seed: 1, profile: profile({ latencyMs: 1000 }) })
    for (let index = 0; index < 100; index++) expect(slow.sendSnapshot(1, big)).toBe(true)
    expect(slow.downlink(1).sendQueueBytes).toBe(0)
    expect(slow.downlink(1).messages).toBe(100)
    // Perda: o reenvio segura o pacote e os seguintes na fila, até estourar.
    const lossy = createVirtualNetwork({ seed: 1, profile: profile({ latencyMs: 200, loss: 0.5 }) })
    let accepted = 0
    while (lossy.sendSnapshot(1, big)) {
      accepted++
      expect(lossy.downlink(1).sendQueueBytes).toBeLessThanOrEqual(
        limits.maxConnectionSendQueueBytes,
      )
      if (accepted > 1000) throw new Error('a fila de envio nunca estourou')
    }
    // A conexão que estourou foi esvaziada: nada fica pela metade.
    expect(lossy.downlink(1)).toEqual({ messages: 0, bytes: 0, sendQueueBytes: 0 })
    expect(lossy.sendSnapshot(1, snapshot(2))).toBe(true)
  })

  test('o limite de bytes também conta as duplicatas de estado', () => {
    for (let seed = 1; seed <= 32; seed++) {
      const network = createVirtualNetwork({
        seed,
        profile: profile({ latencyMs: 200, loss: 0.5, duplicate: 0.5 }),
      })
      let accepted = 0
      while (network.sendSnapshot(1, snapshot(1, 60 * 1024))) {
        expect(network.downlink(1).sendQueueBytes, `seed ${seed}`).toBeLessThanOrEqual(
          limits.maxConnectionSendQueueBytes,
        )
        if (++accepted > 1000) throw new Error('a fila nunca atingiu o limite')
      }
      expect(network.downlink(1)).toEqual({ messages: 0, bytes: 0, sendQueueBytes: 0 })
    }
  })

  test('perfis fora dos limites são recusados; cada vaga pode ter o seu', () => {
    const network = createVirtualNetwork({ seed: 1, profile: NETWORK_PRESETS.ideal })
    for (const bad of [
      { latencyMs: -1 },
      { latencyMs: 1001 },
      { jitterMs: 501 },
      { loss: 0.6 },
      { duplicate: Number.NaN },
      { reorder: 2 },
    ])
      expect(() => network.setProfile(profile(bad))).toThrow(LocalRoomError)
    network.setProfile(NETWORK_PRESETS['bad-wifi'], 3)
    expect(network.profile(3)).toEqual(NETWORK_PRESETS['bad-wifi'])
    expect(network.profile(1)).toEqual(NETWORK_PRESETS.ideal)
  })

  test('dropSlot e clear esquecem o que estava a caminho', () => {
    const network = createVirtualNetwork({ seed: 1, profile: profile({ latencyMs: 500 }) })
    network.sendInput(1, input(1))
    network.sendInput(2, input(1, 2))
    network.sendCommand(command(1))
    network.sendSnapshot(1, snapshot(1))
    network.dropSlot(1)
    expect(network.queuedInputs(1)).toBe(0)
    expect(network.queuedCommands()).toBe(0)
    expect(network.downlink(1).messages).toBe(0)
    expect(network.queuedInputs(2)).toBe(1)
    network.clear()
    expect(network.queuedInputs(2)).toBe(0)
  })
})
