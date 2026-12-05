import { expect, test } from 'bun:test'
import {
  type ConfirmedSnapshot,
  canonicalRulesBytes,
  type KernelInput,
  type PredictionRender,
  type RenderEntity,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { createRecipientSnapshot } from '../../multiplayer-sim/src/recipient'
import { createSimulation } from '../../multiplayer-sim/src/session'
import { load2dFixture } from '../../multiplayer-sim/tests/fixtures/replay-2d'
import { HISTORY_TICKS, PredictionHistory } from '../src/prediction/history'
import { interpolateEntity } from '../src/prediction/interpolate'
import { createPredictionSession } from '../src/prediction/session'

const decode = (value: Uint8Array): PredictionRender => JSON.parse(new TextDecoder().decode(value))
async function fixture() {
  const config = await load2dFixture()
  const server = await createSimulation(config)
  const rules = validateRules(config.rules)
  if (!rules.ok) throw new Error('fixture inválida')
  const rulesHash = Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', canonicalRulesBytes(rules.value).slice())),
    (v) => v.toString(16).padStart(2, '0'),
  ).join('')
  const snapshot = (result: ReturnType<typeof server.step>, slot: 1 | 2 = 1) =>
    createRecipientSnapshot(result, {
      simulationId: config.simulationId,
      processGeneration: 1,
      kernelHash: config.kernelHash,
      rulesHash,
      playerSlot: slot,
      seatEpoch: 1,
    })
  const first = snapshot(server.step([], []))
  const client = await createPredictionSession({
    ...config,
    playerSlot: 1,
    seatEpoch: 1,
    initial: first,
  })
  return { config, server, client, snapshot, first }
}
const move = (tick: number, seq = tick): KernelInput => ({
  tick,
  seq,
  playerSlot: 1,
  seatEpoch: 1,
  action: 'move',
  values: [1, 0],
})

test('previsão move imediatamente com o solver real e não concede pontuação', async () => {
  const { server, client, snapshot } = await fixture()
  try {
    client.drainConfirmedEffects()
    const original = decode(client.sampleRender(1)).entities.find((e) => e.entityId === 1)!
    client.queueInput(move(2))
    const predicted = decode(client.sampleRender(1)).entities.find((e) => e.entityId === 1)!
    expect(predicted.position[0]).toBeGreaterThan(original.position[0])
    expect(client.confirmedState.tick).toBe(1)
    expect(client.drainConfirmedEffects()).toEqual([])
    const authority = server.step([move(2)], [])
    client.acceptConfirmed(snapshot(authority))
    expect(decode(client.sampleRender(1)).entities.find((e) => e.entityId === 1)?.position).toEqual(
      server.state.entities.find((e) => e.entityId === 1)?.position,
    )
    expect(client.historySize).toBe(0)
  } finally {
    client.dispose()
    server.dispose()
  }
})

for (const rtt of [50, 150, 300])
  test(`concilia RTT ${rtt} ms, jitter, perda, duplicação e fora de ordem sem reaplicar prêmio`, async () => {
    const { config, server, client, snapshot } = await fixture()
    const immediate = await createSimulation(config)
    immediate.step([], [])
    const ticks = Math.ceil((rtt * 30) / 2000)
    const incoming: { due: number; input: KernelInput }[] = [],
      outgoing: { due: number; snapshot: ConfirmedSnapshot }[] = []
    const delivered = new Set<string>()
    let confirmedEffects = 0,
      duplicateFrames = 0,
      scoreEffects = 0
    try {
      for (let clock = 2; clock <= 240; clock++) {
        expect(client.nextInputTick).toBe(clock)
        const input =
          clock === 2
            ? { ...move(clock), action: 'collect', values: [10, 0, 1, 0] }
            : { ...move(clock), values: [Math.floor(clock / 45) % 2 ? -1 : 1, 0] }
        client.queueInput(input)
        immediate.step([input], [])
        if (clock % 13 !== 0)
          incoming.push({ due: clock + ticks + (clock % 5 === 0 ? 2 : 0), input })
        if (clock % 7 === 0) incoming.push({ due: clock + ticks + 1, input })
        incoming.sort((a, b) => a.due - b.due)
        const dueInputs = incoming.filter((i) => i.due <= clock)
        for (const i of dueInputs) incoming.splice(incoming.indexOf(i), 1)
        const latest = dueInputs.sort((a, b) => b.input.seq - a.input.seq)[0]?.input
        const result = server.step(latest ? [latest] : [], [])
        if (latest)
          expect(result.outcomes.every((o) => o.accepted || o.code === 'STALE_GENERATION')).toBe(
            true,
          )
        const state = snapshot(result)
        if (clock % 17 !== 0)
          outgoing.push({ due: clock + ticks + (clock % 4 === 0 ? 2 : 0), snapshot: state })
        if (clock % 7 === 0) outgoing.push({ due: clock + ticks + 1, snapshot: state })
        const due = outgoing.filter((p) => p.due <= clock).reverse()
        for (const p of due) {
          const index = outgoing.indexOf(p)
          outgoing.splice(index, 1)
          const before = client.confirmedState.tick
          client.acceptConfirmed(p.snapshot)
          if (p.snapshot.publicState.tick <= before) duplicateFrames++
          for (const effect of client.drainConfirmedEffects()) {
            expect(delivered.has(effect.effectId)).toBe(false)
            delivered.add(effect.effectId)
            confirmedEffects++
            if (effect.kind === 'score') scoreEffects++
          }
        }
        expect(client.historySize).toBeLessThanOrEqual(HISTORY_TICKS)
        expect(client.needsResync).toBe(false)
        if (clock > 30) {
          const predicted = decode(client.sampleRender(1)).entities.find((e) => e.entityId === 1)!
          const ideal = immediate.state.entities.find((e) => e.entityId === 1)!
          expect(Math.abs(predicted.position[0] - ideal.position[0])).toBeLessThan(2)
        }
      }
      for (let clock = 241; clock <= 260; clock++) {
        const due = incoming.filter((i) => i.due <= clock)
        for (const i of due) incoming.splice(incoming.indexOf(i), 1)
        const last = due.sort((a, b) => b.input.seq - a.input.seq)[0]?.input
        client.acceptConfirmed(snapshot(server.step(last ? [last] : [], [])))
      }
      expect(client.confirmedState.teams[0]?.score).toBe(1)
      expect(client.confirmedState.objectives[0]?.progress).toBe(1)
      expect(duplicateFrames).toBeGreaterThan(0)
      expect(delivered.size).toBe(confirmedEffects)
      expect(scoreEffects).toBe(1)
      expect(
        decode(client.sampleRender(1)).entities.find((e) => e.entityId === 1)?.position,
      ).toEqual(server.state.entities.find((e) => e.entityId === 1)?.position)
    } finally {
      client.dispose()
      server.dispose()
      immediate.dispose()
    }
  }, 20_000)

test('histórico de dois segundos para durante desconexão e retorna só após estado confirmado', async () => {
  const { server, client, snapshot } = await fixture()
  try {
    client.advanceTo(61)
    expect(client.historySize).toBe(60)
    expect(() => client.advanceTo(62)).toThrow('PREDICTION_RESYNC_REQUIRED')
    expect(client.needsResync).toBe(true)
    for (let i = 2; i <= 100; i++) server.step([], [])
    client.acceptConfirmed(snapshot(server.step([], [])))
    expect(client.needsResync).toBe(false)
    expect(client.historySize).toBe(0)
    expect(client.predictedTick).toBe(101)
    client.queueInput(move(102))
  } finally {
    client.dispose()
    server.dispose()
  }
})

test('teleporte e respawn são descontinuidades persistentes mesmo sem receber o efeito', () => {
  const a: RenderEntity = {
    entityId: 1,
    generation: 1,
    transformEpoch: 1,
    position: [0, 0, 0],
    rotation: [0, 0, 0, 1],
  }
  const b: RenderEntity = { ...structuredClone(a), position: [100, 0, 0] }
  expect(interpolateEntity(a, b, 0.5).position[0]).toBe(50)
  expect(interpolateEntity(a, { ...b, transformEpoch: 2 }, 0.1).position[0]).toBe(100)
  expect(interpolateEntity(a, { ...b, generation: 2 }, 0.1).position[0]).toBe(100)
})

test('recusa geração, identidade, confirmação, input e destinatário inventados', async () => {
  const { server, client, snapshot, first } = await fixture()
  try {
    const state = snapshot(server.step([], []))
    expect(() => client.queueInput({ ...move(2), playerSlot: 2 })).toThrow()
    expect(() => client.queueInput({ ...move(2), tick: 5000 })).toThrow()
    let calls = 0
    const executable = {
      ...move(2),
      get tick() {
        calls++
        return 2
      },
    }
    expect(() => client.queueInput(executable)).toThrow()
    expect(calls).toBe(0)
    for (const change of [
      { kernelHash: 'f'.repeat(64) },
      { simulationId: 'b0000000-0000-4000-8000-000000000001' },
      { rulesHash: 'f'.repeat(64) },
    ])
      expect(() => client.acceptConfirmed({ ...state, ...change })).toThrow('PROTOCOL_MISMATCH')
    const wrong = { ...state, privateState: { ...state.privateState, playerSlot: 2 } }
    expect(() => client.acceptConfirmed(wrong)).toThrow('PROTOCOL_MISMATCH')
    client.acceptConfirmed({ ...state, processGeneration: 2 })
    const late = snapshot(server.step([], []))
    client.acceptConfirmed({ ...late, processGeneration: 1 })
    expect(client.confirmedState.tick).toBe(2)
    client.acceptConfirmed(first)
    expect(client.confirmedState.tick).toBe(2)
    expect(() => client.sampleRender(Number.NaN)).toThrow()
    client.dispose()
    client.dispose()
    expect(() => client.queueInput(move(3))).toThrow()
  } finally {
    client.dispose()
    server.dispose()
  }
})

test('replay mantém o tick original de transporte e usa um relógio separado para o solver', () => {
  const h = new PredictionHistory()
  h.append({ tick: 2, input: move(2) })
  h.append({ tick: 3, input: move(3) })
  const replay = h.replay(3, null)
  expect(replay.retained).toEqual([
    { tick: 2, input: move(2) },
    { tick: 3, input: move(3) },
  ])
  expect(replay.frames).toEqual([
    { tick: 4, input: { ...move(2), tick: 4 } },
    { tick: 5, input: { ...move(3), tick: 5 } },
  ])
  expect(h.replay(3, 3)).toEqual({ retained: [], frames: [] })
})

test('uma geração nova cerca o processo antigo mesmo quando o tick é repetido', async () => {
  const { server, client, snapshot, first } = await fixture()
  try {
    client.acceptConfirmed({ ...first, processGeneration: 2 })
    const newer = snapshot(server.step([], []))
    client.acceptConfirmed(newer)
    expect(client.confirmedState.tick).toBe(1)
    client.acceptConfirmed({ ...newer, processGeneration: 2 })
    expect(client.confirmedState.tick).toBe(2)
    expect(() => client.acceptConfirmed({ ...first, processGeneration: 3 })).toThrow(
      'PROTOCOL_MISMATCH',
    )
    expect(client.needsResync).toBe(true)
    client.acceptConfirmed({ ...snapshot(server.step([], [])), processGeneration: 2 })
    expect(client.confirmedState.tick).toBe(2)
  } finally {
    client.dispose()
    server.dispose()
  }
})

test('um controle com mais de dois segundos não volta após uma confirmação tardia', async () => {
  const { server, client, snapshot } = await fixture()
  try {
    client.queueInput(move(2))
    for (let tick = 2; tick <= 100; tick++) server.step([], [])
    client.acceptConfirmed(snapshot(server.step([], [])))
    expect(client.historySize).toBe(0)
    expect(client.nextInputTick).toBe(102)
    expect(decode(client.sampleRender(1)).entities.find((e) => e.entityId === 1)?.position).toEqual(
      server.state.entities.find((e) => e.entityId === 1)?.position,
    )
  } finally {
    client.dispose()
    server.dispose()
  }
})

test('um lote reordenado entrega todos os efeitos confirmados uma vez, inclusive no reenvio', async () => {
  const { server, client, snapshot } = await fixture()
  try {
    client.drainConfirmedEffects()
    const state = snapshot(
      server.step([{ ...move(2), action: 'collect', values: [10, 0, 1, 0] }], []),
    )
    const reversed = [...state.effects].reverse()
    client.acceptConfirmed({ ...state, effects: [...reversed, ...reversed] })
    const effects = client.drainConfirmedEffects()
    expect(effects.map((e) => e.kind)).toEqual(['shared-value', 'objective', 'score'])
    expect(client.confirmedState.teams[0]?.score).toBe(1)
    client.acceptConfirmed({ ...snapshot(server.step([], [])), effects: state.effects })
    expect(client.drainConfirmedEffects()).toEqual([])
  } finally {
    client.dispose()
    server.dispose()
  }
})

test('a correção de uma colisão é visualmente interpolada e o estado confirmado vence de imediato', async () => {
  const { server, client, snapshot } = await fixture()
  try {
    client.advanceTo(30)
    const held = decode(client.sampleRender(1)).entities.find((e) => e.entityId === 1)!
    let frame = server.step([{ ...move(2), playerSlot: 2, values: [-1, 0] }], [])
    for (let tick = 3; tick <= 30; tick++)
      frame = server.step([{ ...move(tick), playerSlot: 2, values: [-1, 0] }], [])
    const target = server.state.entities.find((e) => e.entityId === 1)!
    expect(Math.abs(target.position[0] - held.position[0])).toBeGreaterThan(0.05)
    client.acceptConfirmed(snapshot(frame))
    expect(client.confirmedState.entities.find((e) => e.entityId === 1)?.position).toEqual(
      target.position,
    )
    expect(decode(client.sampleRender(0)).entities.find((e) => e.entityId === 1)?.position).toEqual(
      held.position,
    )
    expect(decode(client.sampleRender(1)).entities.find((e) => e.entityId === 1)?.position).toEqual(
      target.position,
    )
  } finally {
    client.dispose()
    server.dispose()
  }
})
