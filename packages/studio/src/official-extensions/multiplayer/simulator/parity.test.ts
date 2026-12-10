import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import type {
  KernelFrame,
  PlayerSlot,
  PrivateState,
  PublicState,
} from '@sistemazero/core/multiplayer'
import { createSimulation } from '@sistemazero/multiplayer-sim/session'
import { qualifiedKernel } from './__tests__/kernel'
import { roomConfig, SCENARIOS, type Scenario, SEED, SIMULATION_ID } from './__tests__/scenarios'
import { createLocalRoom } from './controller'
import { type LocalRoomController, NETWORK_PRESETS, type NetworkProfile } from './types'

/**
 * Paridade com o kernel: os mesmos replays rodam pela sala local e numa instância direta do
 * kernel real (`createSimulation`). Isso prova que a sala entrega ao kernel o frame canônico e
 * mostra a cada jogador o estado que o kernel confirmou. NÃO prova paridade com um servidor
 * remoto, que ainda não existe (MP-18).
 *
 * A sala abre com um tick vazio (o primeiro estado confirmado de cada jogador); por isso o
 * frame gravado `t` da fixture vira o tick `t + 1` da sala, com o mesmo conteúdo.
 */

const PLAYERS: readonly PlayerSlot[] = [1, 2, 3, 4]
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

/** A fixture deslocada um tick: o que a sala precisa entregar ao kernel. */
function shifted(frame: KernelFrame): KernelFrame {
  return {
    ...frame,
    tick: frame.tick + 1,
    inputs: frame.inputs.map((input) => ({ ...input, tick: input.tick + 1, seq: input.seq + 1 })),
    events: frame.events.map((event) =>
      event.kind === 'turn-timeout' ? { ...event, deadlineTick: event.deadlineTick + 1 } : event,
    ),
  }
}

const opening = (): KernelFrame => ({
  version: 1,
  tick: 1,
  hostSlot: 1,
  inputs: [],
  commands: [],
  events: [],
})

/** Roda frames numa instância direta do kernel; devolve os hashes por tick, o fim e os estados pedidos. */
async function direct(
  rules: unknown,
  frames: readonly KernelFrame[],
  capture: ReadonlySet<number> = new Set(),
) {
  const kernel = await qualifiedKernel()
  const sim = await createSimulation({
    rules,
    kernelBytes: kernel.bytes,
    kernelHash: kernel.hash,
    seed: SEED,
    simulationId: SIMULATION_ID,
    players: PLAYERS,
    hostSlot: 1,
  })
  try {
    const publicHashes: string[] = []
    const frameHashes: string[] = []
    const at = new Map<number, { state: PublicState; privates: PrivateState[] }>()
    for (const frame of frames) {
      const result = sim.stepFrame(frame)
      publicHashes.push(result.publicHash)
      frameHashes.push(sha(result.authoritativeFrame))
      if (capture.has(frame.tick))
        at.set(frame.tick, {
          state: sim.state,
          privates: PLAYERS.map((slot) => sim.readPrivateState(slot)),
        })
    }
    return {
      publicHashes,
      frameHashes,
      checkpoint: sha(sim.checkpoint()),
      at,
      state: sim.state,
      privates: PLAYERS.map((slot) => sim.readPrivateState(slot)),
    }
  } finally {
    sim.dispose()
  }
}

/** Alimenta a sala, pelas visões dos jogadores, com as entradas do frame gravado. */
function feed(room: LocalRoomController, frame: KernelFrame) {
  for (const input of frame.inputs)
    room.view(input.playerSlot).sendInput({ action: input.action, values: input.values })
  for (const command of frame.commands)
    room.view(command.playerSlot).sendAction({
      action: command.action,
      values: command.values,
      entityId: command.entityId,
      operationId: command.operationId,
      expectedRevision: command.expectedRevision,
    })
}

async function runRoom(scenario: Scenario, ticks: number, network: NetworkProfile) {
  const room = await createLocalRoom(await roomConfig(scenario.rules, { network }))
  try {
    for (const slot of PLAYERS) await room.join(slot)
    await room.start()
    const seen = new Map<PlayerSlot, Set<string>>(PLAYERS.map((slot) => [slot, new Set()]))
    let duplicatedEffects = 0
    const collect = () => {
      for (const slot of PLAYERS)
        for (const effect of room.view(slot).current().effects) {
          const ids = seen.get(slot)!
          if (ids.has(effect.effectId)) continue
          ids.add(effect.effectId)
        }
    }
    for (let tick = 1; tick <= ticks; tick++) {
      if (scenario.frame) feed(room, scenario.frame(tick))
      await room.step()
      collect()
    }
    // Esvazia a rede: só o relógio anda até cada jogador receber o último estado.
    for (let extra = 0; extra < 90; extra++) {
      const queues = room.stats().queues
      if (
        PLAYERS.every((slot) => queues.downlinkMessages[slot] === 0 && queues.inputs[slot] === 0) &&
        queues.commands === 0
      )
        break
      await room.step()
      collect()
    }
    const views = PLAYERS.map((slot) => room.view(slot).current())
    for (const view of views) {
      const ids = view.effects.map((effect) => effect.effectId)
      duplicatedEffects += ids.length - new Set(ids).size
    }
    return { journal: room.journal(), views, stats: room.stats(), duplicatedEffects }
  } finally {
    await room.dispose()
  }
}

/**
 * Cada jogador vê como confirmado exatamente o que o kernel confirmou no tick dele. Com rede
 * lenta, a visão fica alguns ticks atrás da autoridade; ela nunca mostra um estado que o kernel
 * não produziu.
 */
async function expectViewsMatchKernel(rules: unknown, room: Awaited<ReturnType<typeof runRoom>>) {
  const ticks = new Set(room.views.map((view) => view.confirmed!.publicState.tick))
  const fromRoom = await direct(rules, room.journal, ticks)
  for (const [index, view] of room.views.entries()) {
    const expected = fromRoom.at.get(view.confirmed!.publicState.tick)!
    expect(view.confirmed?.publicState).toEqual(expected.state)
    expect(view.confirmed?.privateState).toEqual(expected.privates[index])
  }
  return fromRoom
}

const exact = [SCENARIOS.cooperation2d, SCENARIOS.action3d] as const

describe('paridade da sala local com o kernel direto', () => {
  for (const scenario of exact)
    test(`${scenario.name}: sem atraso, a sala entrega ao kernel o mesmo replay, frame a frame`, async () => {
      const ticks = 600
      const expected = [
        opening(),
        ...Array.from({ length: ticks }, (_, i) => shifted(scenario.frame(i + 1))),
      ]
      const room = await runRoom(scenario, ticks, NETWORK_PRESETS.ideal)
      expect(room.journal.slice(0, expected.length)).toEqual(expected)
      const fromFixture = await direct(scenario.rules, expected)
      const fromRoom = await direct(scenario.rules, room.journal)
      expect(fromRoom.publicHashes.slice(0, expected.length)).toEqual(fromFixture.publicHashes)
      expect(fromRoom.frameHashes.slice(0, expected.length)).toEqual(fromFixture.frameHashes)
      // Sem atraso, todos veem o último tick, e o que veem é o que o kernel confirmou.
      for (const view of room.views)
        expect(view.confirmed?.publicState.tick).toBe(room.journal.at(-1)!.tick)
      const last = await expectViewsMatchKernel(scenario.rules, room)
      expect(room.views[0]!.confirmed?.publicState.winner).toBe(last.state.winner)
      expect(room.duplicatedEffects).toBe(0)
    }, 120_000)

  test('híbrido 3D: o mesmo replay, com a janela de rebobinar decidida pela sala', async () => {
    const scenario = SCENARIOS.hybrid3d
    const ticks = 400
    const expected = [
      opening(),
      ...Array.from({ length: ticks }, (_, i) => shifted(scenario.frame(i + 1))),
    ]
    const room = await runRoom(scenario, ticks, NETWORK_PRESETS.ideal)
    const journal = room.journal.slice(0, expected.length)
    // Tudo igual ao replay, inclusive os fins de vez que a sala decidiu pelo próprio relógio,
    // menos o tick de rebobinar: é o broker que o autoriza, a partir do que o jogador via.
    const withoutRewind = (frames: readonly KernelFrame[]) =>
      frames.map((frame) => ({
        ...frame,
        commands: frame.commands.map((command) => ({ ...command, authorizedRewindTick: 0 })),
      }))
    expect(withoutRewind(journal)).toEqual(withoutRewind(expected))
    expect(journal.some((frame) => frame.events.some((e) => e.kind === 'turn-timeout'))).toBe(true)
    for (const frame of journal)
      for (const command of frame.commands)
        if (command.authorizedRewindTick !== null)
          expect(frame.tick - command.authorizedRewindTick).toBeLessThanOrEqual(6)
    await expectViewsMatchKernel(scenario.rules, room)
    expect(room.duplicatedEffects).toBe(0)
  }, 120_000)

  test('turnos com cartas ocultas: a sala passa a vez pelo próprio relógio e o kernel confirma', async () => {
    const scenario = SCENARIOS.turns2d
    const room = await runRoom(scenario, 2000, NETWORK_PRESETS.ideal)
    const timeouts = room.journal.flatMap((frame) =>
      frame.events.filter((event) => event.kind === 'turn-timeout'),
    )
    expect(timeouts.length).toBeGreaterThanOrEqual(2)
    const fromRoom = await expectViewsMatchKernel(scenario.rules, room)
    expect(fromRoom.state.currentPlayer).not.toBeNull()
  }, 120_000)

  for (const [preset, scenario] of [
    ['bad-wifi', SCENARIOS.cooperation2d],
    ['unstable-mobile', SCENARIOS.action3d],
  ] as const)
    test(`${scenario.name} com ${preset}: o diário da sala reproduz no kernel o mesmo resultado`, async () => {
      const room = await runRoom(scenario, 450, NETWORK_PRESETS[preset])
      expect(room.stats.network.lost).toBeGreaterThan(0)
      expect(room.stats.network.duplicated).toBeGreaterThan(0)
      const fromRoom = await direct(scenario.rules, room.journal)
      const again = await direct(scenario.rules, room.journal)
      expect(again.publicHashes).toEqual(fromRoom.publicHashes)
      expect(again.checkpoint).toBe(fromRoom.checkpoint)
      await expectViewsMatchKernel(scenario.rules, room)
      expect(room.duplicatedEffects).toBe(0)
    }, 120_000)
})
