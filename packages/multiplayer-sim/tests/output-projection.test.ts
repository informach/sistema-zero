import { expect, test } from 'bun:test'
import {
  MULTIPLAYER_LIMITS_V1 as limits,
  type PlayerSlot,
  type RulesArtifact,
} from '@sistemazero/core/multiplayer'
import {
  projectRoomOutput,
  ROOM_EVENT_PRIVATE_KEYS,
  ROOM_EVENT_PUBLIC_KEYS,
} from '@sistemazero/core/multiplayer/output-projection'
import {
  REFERENCE_SNAPSHOT_TICKS,
  type SnapshotDelta,
  SnapshotDeltaSender,
} from '@sistemazero/core/multiplayer/snapshot-delta'
import { createRecipientSnapshot } from '../src/recipient'
import { createSimulation, type SimulationConfig } from '../src/session'
import { load2dFixture, replay2dInputs } from './fixtures/replay-2d'
import { load3dFixture, replay3dInputs } from './fixtures/replay-3d'
import { loadHybridFixture, replayHybridInputs } from './fixtures/replay-hybrid'
import { loadVoxelFixture, replayVoxelInputs } from './fixtures/replay-voxel'

const encoder = new TextEncoder()
const DELIVERY_EVERY_TICKS = Math.max(1, Math.round(limits.authoritativeHz / limits.deltaHz))
/** Um segundo de sala: a janela em que a projeção (por segundo) é conferida. */
const WINDOW_TICKS = limits.authoritativeHz

/**
 * O delta sem as chaves que só mudam num acontecimento da sala (entrada, fase, vez, rodada,
 * resultado): como os efeitos, elas saem fora do ritmo e cabem na rajada, e a projeção do ritmo
 * não as conta. Elas são medidas à parte (`events`).
 */
function sustained(delta: SnapshotDelta): { rhythm: number; events: number } {
  const strip = (scalars: Record<string, unknown> | undefined, keys: readonly string[]) => {
    if (!scalars) return { kept: undefined, removed: 0 }
    const kept: Record<string, unknown> = {}
    let removed = 0
    for (const [key, value] of Object.entries(scalars))
      if (keys.includes(key)) removed += encoder.encode(JSON.stringify({ [key]: value })).length
      else kept[key] = value
    return { kept: Object.keys(kept).length ? kept : undefined, removed }
  }
  const u = strip(delta.u, ROOM_EVENT_PUBLIC_KEYS as readonly string[])
  const q = strip(delta.q, ROOM_EVENT_PRIVATE_KEYS as readonly string[])
  const { x: _effects, o: _outcomes, ...rest } = delta
  const rhythm = encoder.encode(JSON.stringify({ ...rest, u: u.kept, q: q.kept })).length
  return { rhythm, events: u.removed + q.removed }
}

/**
 * MP-58: a projeção de saída com deltas (`projectRoomOutput`, Core) contra o que a sala online
 * manda de verdade, segundo a segundo, com o kernel qualificado: as quatro pessoas, cada uma com o
 * `SnapshotDeltaSender` da sala (retrato de referência a cada segundo e delta nas outras entregas),
 * no JSON que o teto conta. Em cada segundo, a projeção das regras com as instâncias vivas daquele
 * segundo nunca fica abaixo do real; o que muda por acontecimento (entrada, fase, rodada) cabe na
 * rajada.
 */
async function measure(config: SimulationConfig, frames: readonly unknown[]) {
  const rules = config.rules as RulesArtifact
  const simulation = await createSimulation(config)
  const slots = config.players as PlayerSlot[]
  const senders = new Map(slots.map((slot) => [slot, new SnapshotDeltaSender()]))
  let windows = 0
  let below = 0
  let worstRatio = Number.POSITIVE_INFINITY
  let ratioSum = 0
  let largestWindow = 0
  let largestEvents = 0
  let window = { bytes: 0, events: 0, alive: new Map<string, number>() }
  const close = () => {
    const projected = projectRoomOutput({
      ...rules,
      entities: rules.entities.map((definition) => ({
        ...definition,
        maxInstances: window.alive.get(definition.id) ?? 0,
      })),
    }).bytesPerSecond
    windows++
    if (projected < window.bytes) below++
    worstRatio = Math.min(worstRatio, projected / window.bytes)
    ratioSum += projected / window.bytes
    largestWindow = Math.max(largestWindow, window.bytes)
    largestEvents = Math.max(largestEvents, window.events)
    window = { bytes: 0, events: 0, alive: new Map() }
  }
  try {
    for (const frame of frames) {
      const step = simulation.stepFrame(frame)
      const publicState = JSON.parse(new TextDecoder().decode(step.publicState)) as {
        tick: number
        entities: { definitionId: string }[]
      }
      const alive = new Map<string, number>()
      for (const entity of publicState.entities)
        alive.set(entity.definitionId, (alive.get(entity.definitionId) ?? 0) + 1)
      for (const [definition, count] of alive)
        window.alive.set(definition, Math.max(window.alive.get(definition) ?? 0, count))
      if (publicState.tick % DELIVERY_EVERY_TICKS === 0) {
        expect(step.privateStates.size).toBe(limits.playersPerRoom)
        for (const slot of slots) {
          // Sem efeitos nem resultados: saem fora do ritmo e cabem na rajada (como na projeção).
          const snapshot = {
            ...createRecipientSnapshot(step, {
              simulationId: config.simulationId,
              processGeneration: 1,
              kernelHash: config.kernelHash,
              rulesHash: config.kernelHash,
              playerSlot: slot,
              seatEpoch: 1,
            }),
            effects: [],
            outcomes: [],
          }
          const sender = senders.get(slot)!
          const plan = sender.plan(snapshot)
          sender.sent(snapshot, plan)
          if (plan.kind === 'full') window.bytes += encoder.encode(JSON.stringify(plan.body)).length
          else {
            const part = sustained(plan.body)
            window.bytes += part.rhythm
            window.events += part.events
          }
        }
      }
      if (publicState.tick % WINDOW_TICKS === 0) close()
    }
  } finally {
    simulation.dispose()
  }
  return {
    windows,
    below,
    worstRatio,
    meanRatio: ratioSum / windows,
    largestWindow,
    largestEvents,
    rules,
  }
}

const cases = [
  ['2D cooperativo (a coleta)', load2dFixture, replay2dInputs],
  ['3D de ação (a corrida)', load3dFixture, replay3dInputs],
  ['3D híbrido com a vez', loadHybridFixture, replayHybridInputs],
  ['mundo de blocos 3D', loadVoxelFixture, replayVoxelInputs],
] as const

for (const [name, load, frames] of cases)
  test(`${name}: a projeção com deltas nunca fica abaixo do que a sala manda, segundo a segundo`, async () => {
    const result = await measure(await load(), frames)
    expect(result.windows).toBe(Math.floor(frames.length / WINDOW_TICKS))
    expect(result.below).toBe(0)
    expect(result.worstRatio).toBeGreaterThanOrEqual(1)
    // O que muda por acontecimento num segundo cabe com folga na rajada.
    expect(result.largestEvents).toBeLessThan(limits.roomOutputBurstBytes / 8)
    console.log(
      `${name}: maior segundo real ${(result.largestWindow / 1024).toFixed(1)} KiB, projeção média ${result.meanRatio.toFixed(2)}× o real, pior ${result.worstRatio.toFixed(2)}×; a das regras ${(projectRoomOutput(result.rules).bytesPerSecond / 1024).toFixed(0)} KiB/s`,
    )
  }, 300_000)

test('o retrato de referência sai uma vez por segundo, com o ritmo dos deltas', () => {
  expect(REFERENCE_SNAPSHOT_TICKS).toBe(limits.authoritativeHz / limits.referenceSnapshotHz)
  expect(DELIVERY_EVERY_TICKS).toBe(limits.authoritativeHz / limits.deltaHz)
})
