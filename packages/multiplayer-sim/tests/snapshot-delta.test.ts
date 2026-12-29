import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import {
  type ConfirmedSnapshot,
  MULTIPLAYER_LIMITS_V1 as limits,
  type PlayerSlot,
} from '@sistemazero/core/multiplayer'
import {
  REFERENCE_SNAPSHOT_TICKS,
  SnapshotDeltaReceiver,
  SnapshotDeltaSender,
} from '@sistemazero/core/multiplayer/snapshot-delta'
import { createRecipientSnapshot } from '../src/recipient'
import { createSimulation, type SimulationConfig } from '../src/session'
import { load2dFixture, replay2dInputs } from './fixtures/replay-2d'
import { load3dFixture, replay3dInputs } from './fixtures/replay-3d'
import { loadHybridFixture, replayHybridInputs } from './fixtures/replay-hybrid'
import { loadVoxelFixture, replayVoxelInputs } from './fixtures/replay-voxel'

/**
 * MP-58: o estado em deltas (`@sistemazero/core/multiplayer/snapshot-delta`) contra o kernel
 * qualificado, nos motores e modos do harness (2D cooperativo, 3D de ação, o híbrido com vez e o
 * mundo de blocos). A sala de mentira faz o que a sala online faz: a cada duas ticks (`deltaHz`)
 * e na hora em que há efeito, o retrato de cada pessoa passa pelo `SnapshotDeltaSender` (um por
 * pessoa: retrato de referência a cada segundo, delta sobre o que saiu) e chega a quem recebe por
 * um canal que perde, atrasa, repete e troca a ordem das mensagens; no meio, a sala troca de
 * geração (retomada) e uma pessoa cai e volta.
 *
 * Toda vez que quem recebe aplica alguma coisa, o estado é o MESMO do kernel naquele tick: o JSON
 * igual ao do retrato inteiro, byte a byte, e o SHA-256 do estado público igual ao `publicHash`
 * que o kernel calculou. O que não casa é descartado, e o retrato de referência põe em dia em no
 * máximo um segundo.
 */
const DELIVERY_EVERY_TICKS = Math.max(1, Math.round(limits.authoritativeHz / limits.deltaHz))
const encoder = new TextEncoder()
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')

/** Um gerador de números fixo (o teste se repete igual). */
function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0
    return state / 0x1_0000_0000
  }
}

interface Channel {
  /** Perde a mensagem com esta chance. */
  loss: number
  /** Atrasa até este número de entregas (e troca a ordem). */
  delay: number
  /** Repete a mensagem com esta chance. */
  duplicate: number
}

interface Message {
  kind: 'full' | 'delta'
  text: string
  tick: number
  due: number
}

interface Outcome {
  applied: number
  deltas: number
  fulls: number
  discarded: number
  /** O maior intervalo (ticks) sem estado aplicado, por pessoa, depois do primeiro. */
  longestGap: number
  deltaBytes: number
  fullBytes: number
  /** Bytes do retrato inteiro em toda entrega (o protocolo 1), para comparar. */
  everyFullBytes: number
}

async function replayThroughDeltas(
  config: SimulationConfig,
  frames: readonly unknown[],
  channel: Channel,
  seed: number,
): Promise<Outcome> {
  const simulation = await createSimulation(config)
  const next = random(seed)
  const slots = config.players as PlayerSlot[]
  const senders = new Map(slots.map((slot) => [slot, new SnapshotDeltaSender()]))
  const receivers = new Map(slots.map((slot) => [slot, new SnapshotDeltaReceiver()]))
  const queues = new Map<PlayerSlot, Message[]>(slots.map((slot) => [slot, []]))
  /** O estado do kernel de cada tick e pessoa, para conferir o que quem recebe aplicou. */
  const truth = new Map<string, { json: string; publicHash: string }>()
  const lastApplied = new Map<PlayerSlot, number>()
  const outcome: Outcome = {
    applied: 0,
    deltas: 0,
    fulls: 0,
    discarded: 0,
    longestGap: 0,
    deltaBytes: 0,
    fullBytes: 0,
    everyFullBytes: 0,
  }
  // A troca de geração (a sala retomada) e a queda de uma pessoa, no meio do replay.
  const generationAt = Math.floor(frames.length / 3)
  const dropAt = Math.floor((frames.length * 2) / 3)
  let generation = 1
  let delivery = 0
  try {
    for (const frame of frames) {
      const step = simulation.stepFrame(frame)
      const publicText = new TextDecoder().decode(step.publicState)
      const tick = (JSON.parse(publicText) as { tick: number }).tick
      if (tick === generationAt) {
        generation++
        // Geração nova é conexão nova: quem recebe começa do zero.
        for (const receiver of receivers.values()) receiver.reset()
        for (const queue of queues.values()) queue.length = 0
      }
      if (tick === dropAt) {
        receivers.get(slots[0]!)!.reset()
        senders.get(slots[0]!)!.reset()
        queues.get(slots[0]!)!.length = 0
      }
      delivery++
      for (const slot of slots) {
        const snapshot = createRecipientSnapshot(step, {
          simulationId: config.simulationId,
          processGeneration: generation,
          kernelHash: config.kernelHash,
          rulesHash: config.kernelHash,
          playerSlot: slot,
          seatEpoch: 1,
        })
        const json = JSON.stringify(snapshot)
        truth.set(`${slot}:${generation}:${tick}`, { json, publicHash: step.publicHash })
        // A conta do kernel: o SHA-256 do estado público é o `publicHash`.
        if (tick === 1) expect(sha256(JSON.stringify(snapshot.publicState))).toBe(step.publicHash)
        const urgent = snapshot.effects.length > 0 || snapshot.outcomes.length > 0
        if (!urgent && tick % DELIVERY_EVERY_TICKS !== 0) continue
        outcome.everyFullBytes += encoder.encode(json).length
        const sender = senders.get(slot)!
        const plan = sender.plan(snapshot)
        sender.sent(snapshot, plan)
        const text = JSON.stringify(plan.body)
        if (plan.kind === 'full') {
          outcome.fulls++
          outcome.fullBytes += encoder.encode(text).length
        } else {
          outcome.deltas++
          outcome.deltaBytes += encoder.encode(text).length
        }
        const queue = queues.get(slot)!
        const copies = next() < channel.duplicate ? 2 : 1
        for (let copy = 0; copy < copies; copy++) {
          if (next() < channel.loss) continue
          queue.push({
            kind: plan.kind,
            text,
            tick,
            due: delivery + Math.floor(next() * (channel.delay + 1)),
          })
        }
      }
      // O que chegou nesta entrega, na ordem em que chegou (atrasos trocam a ordem).
      for (const slot of slots) {
        const queue = queues.get(slot)!
        const ready = queue.filter((message) => message.due <= delivery)
        queues.set(
          slot,
          queue.filter((message) => message.due > delivery),
        )
        ready.sort(() => next() - 0.5)
        const receiver = receivers.get(slot)!
        for (const message of ready) {
          const body = JSON.parse(message.text)
          const state: ConfirmedSnapshot | null =
            message.kind === 'full' ? receiver.full(body) : receiver.delta(body)
          if (!state) {
            outcome.discarded++
            continue
          }
          const expected = truth.get(`${slot}:${state.processGeneration}:${state.publicState.tick}`)
          expect(expected).toBeDefined()
          expect(JSON.stringify(state)).toBe(expected!.json)
          expect(sha256(JSON.stringify(state.publicState))).toBe(expected!.publicHash)
          outcome.applied++
          const previous = lastApplied.get(slot)
          if (previous !== undefined && state.publicState.tick > previous)
            outcome.longestGap = Math.max(outcome.longestGap, state.publicState.tick - previous)
          lastApplied.set(slot, Math.max(previous ?? 0, state.publicState.tick))
        }
      }
      // A memória da conferência: só os últimos segundos.
      if (tick % 300 === 0)
        for (const key of truth.keys())
          if (Number(key.split(':')[2]) < tick - 300) truth.delete(key)
    }
  } finally {
    simulation.dispose()
  }
  return outcome
}

const PERFECT: Channel = { loss: 0, delay: 0, duplicate: 0 }
const LOSSY: Channel = { loss: 0.05, delay: 3, duplicate: 0.03 }

const cases = [
  ['2D cooperativo (a coleta)', load2dFixture, replay2dInputs],
  ['3D de ação (a corrida)', load3dFixture, replay3dInputs],
  ['3D híbrido com a vez', loadHybridFixture, replayHybridInputs],
  ['mundo de blocos 3D', loadVoxelFixture, replayVoxelInputs],
] as const

for (const [name, load, frames] of cases) {
  test(`${name}: o delta aplicado é o estado do kernel, byte a byte, no canal perfeito`, async () => {
    const outcome = await replayThroughDeltas(await load(), frames, PERFECT, 1)
    expect(outcome.discarded).toBe(0)
    // Quase tudo em delta: um retrato de referência por segundo, mais a entrada, a geração nova
    // e a volta.
    expect(outcome.deltas).toBeGreaterThan(outcome.fulls * 10)
    expect(outcome.applied).toBe(outcome.deltas + outcome.fulls)
    // Sem perda, nenhuma pessoa fica sem estado mais que o ritmo das entregas.
    expect(outcome.longestGap).toBeLessThanOrEqual(DELIVERY_EVERY_TICKS)
    console.log(
      `${name}: ${frames.length} ticks, ${outcome.deltas} deltas, ${outcome.fulls} retratos; bytes com delta ${outcome.deltaBytes + outcome.fullBytes}, sempre o retrato ${outcome.everyFullBytes}`,
    )
    expect(outcome.deltaBytes + outcome.fullBytes).toBeLessThan(outcome.everyFullBytes)
  }, 300_000)

  test(`${name}: com perda, atraso, repetição e ordem trocada, nunca aplica estado errado`, async () => {
    // Metade do replay basta para o canal ruim (o perfeito já cobriu os dez mil ticks).
    const outcome = await replayThroughDeltas(
      await load(),
      frames.slice(0, frames.length / 2),
      LOSSY,
      7,
    )
    expect(outcome.discarded).toBeGreaterThan(0)
    expect(outcome.applied).toBeGreaterThan(0)
    // O retrato de referência põe em dia: o maior buraco é de cerca de um segundo (mais os
    // atrasos e a referência perdida, que leva ao segundo seguinte).
    expect(outcome.longestGap).toBeLessThanOrEqual(REFERENCE_SNAPSHOT_TICKS * 4)
  }, 300_000)
}
