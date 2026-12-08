import { afterAll, describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import {
  type ConfirmedSnapshot,
  canonicalRulesBytes,
  type KernelFrame,
  type KernelSeed,
  type PlayerSlot,
  validateRules,
} from '@sistemazero/core/multiplayer'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import race3d from '../../../multiplayer-sim/tests/fixtures/3d-race.json'
import cards from '../../../multiplayer-sim/tests/fixtures/rules/cards.json'
// Prova de paridade: a sala local do Estúdio entra aqui SÓ no teste, para comparar. O serviço
// nunca importa o Estúdio para executar código.
import { createLocalRoom } from '../../../studio/src/official-extensions/multiplayer/simulator/controller'
import {
  ROOM_CONTROL_DEADLINE_MS,
  ROOM_KERNEL_SETUP_OPERATIONS,
  ROOM_SETUP_DEADLINE_MS,
} from '../../../studio/src/official-extensions/multiplayer/simulator/roomDeadlines'
import {
  type LocalRoomController,
  NETWORK_PRESETS,
} from '../../../studio/src/official-extensions/multiplayer/simulator/types'
import { RoomAuthority } from '../../src/application/rooms/room-authority'
import { loadCommittedKernel } from '../../src/infrastructure/simulation/committed-kernel'
import { KernelProcessPool } from '../../src/infrastructure/simulation/process-pool'
import {
  KERNEL_CONTROL_DEADLINE_MS,
  KERNEL_SETUP_DEADLINE_MS,
  KERNEL_SETUP_OPERATIONS,
  KERNEL_WORK_DEADLINE_MS,
} from '../../src/infrastructure/simulation/watchdog'

const SEED: KernelSeed = {
  public: [11, 22, 55, 66],
  private: [33, 44, 77, 88, 99, 111, 222, 333],
}
const TICKS = 150
const pools: KernelProcessPool[] = []
afterAll(async () => {
  await Promise.all(pools.map((pool) => pool.dispose()))
})

const uuid = (n: number) => `b0000000-0000-4000-8000-${String(n).padStart(12, '0')}`

interface Plan {
  input(slot: PlayerSlot, tick: number): { action: string; values: number[] } | null
  command(
    slot: PlayerSlot,
    tick: number,
  ): { action: string; entityId: number | null; values: number[] } | null
}

const PLANS: Record<string, { rules: unknown; plan: Plan }> = {
  'cooperação 2D': {
    rules: race2d,
    plan: {
      input: (slot, tick) =>
        tick % 45 === 0 && slot === 1
          ? { action: 'fire', values: [] }
          : {
              action: 'move',
              values: [slot % 2 === 0 ? -0.5 : 0.5, tick % 60 < 30 ? 0.25 : -0.25],
            },
      command: (slot, tick) =>
        tick === 3 && slot <= 2
          ? { action: 'collect', entityId: 10, values: [10, 0, 1, 0] }
          : tick % 50 === 0 && slot === 2
            ? { action: 'fire', entityId: null, values: [] }
            : null,
    },
  },
  'turnos com cartas ocultas': {
    rules: cards,
    plan: { input: () => null, command: () => null },
  },
  'ação competitiva 3D (rebobinar)': {
    rules: race3d,
    plan: {
      input: (slot, tick) => ({
        action: 'move',
        values: [slot === 1 ? 0.5 : -0.5, tick % 40 < 20 ? 0.5 : -0.5, tick % 60 === 30 ? 1 : 0],
      }),
      command: (slot, tick) =>
        tick % 25 === 0 && slot === 1
          ? { action: 'fire', entityId: null, values: [] }
          : tick === 7 && slot === 2
            ? { action: 'collect', entityId: 10, values: [10, 0, 1, 0] }
            : null,
    },
  },
}

function hashOf(rules: unknown) {
  const parsed = validateRules(rules)
  if (!parsed.ok) throw new Error('regras de teste inválidas')
  return createHash('sha256').update(canonicalRulesBytes(parsed.value)).digest('hex')
}

describe('a sala do servidor e a sala local chegam ao mesmo estado canônico por tick', () => {
  test('os prazos do kernel são os mesmos da sala local', () => {
    expect(KERNEL_SETUP_DEADLINE_MS).toBe(ROOM_SETUP_DEADLINE_MS)
    expect(KERNEL_CONTROL_DEADLINE_MS).toBe(ROOM_CONTROL_DEADLINE_MS)
    expect(KERNEL_WORK_DEADLINE_MS).toBe(100)
    expect([...KERNEL_SETUP_OPERATIONS].sort()).toEqual([...ROOM_KERNEL_SETUP_OPERATIONS].sort())
  })

  for (const [name, { rules, plan }] of Object.entries(PLANS)) {
    test(`${name}: mesmo frame e mesmo estado a cada tick, com saída e volta de jogador`, async () => {
      const kernel = await loadCommittedKernel()
      const bytes = new Uint8Array(await Bun.file(kernel.path).arrayBuffer())
      const simulationId = crypto.randomUUID()
      const local: LocalRoomController = await createLocalRoom({
        rules,
        kernel: { bytes, hash: kernel.hash },
        seed: SEED,
        simulationId,
        minimumPlayers: 2,
        network: NETWORK_PRESETS.ideal,
        networkSeed: 1,
        recordJournal: true,
      })
      const pool = new KernelProcessPool({ kernelPath: kernel.path, kernelHash: kernel.hash })
      pools.push(pool)
      const server = new RoomAuthority({
        rules,
        rulesHash: hashOf(rules),
        kernelHash: kernel.hash,
        simulationId,
        minimumPlayers: 2,
        processGeneration: 1,
        kernels: pool.forRoom({ roomId: simulationId, generation: 1 }),
        seed: () => SEED,
      })
      const latest = new Map<PlayerSlot, ConfirmedSnapshot>()
      const keep = (deliveries: { slot: PlayerSlot; snapshot: ConfirmedSnapshot }[]) => {
        for (const delivery of deliveries) latest.set(delivery.slot, delivery.snapshot)
      }
      try {
        for (const slot of [1, 2, 3] as PlayerSlot[]) {
          await local.join(slot)
          server.join(slot)
        }
        await local.start()
        keep((await server.start()).deliveries)
        const frames: KernelFrame[] = []
        let operation = 0
        for (let index = 0; index < TICKS; index++) {
          const tick = server.tick + 1
          if (index === 40) {
            await local.leave(3)
            server.leave(3)
          }
          if (index === 70) {
            await local.join(3)
            server.join(3)
          }
          for (const slot of server.players as PlayerSlot[]) {
            const epoch = server.seatEpoch(slot)
            const view = (() => {
              try {
                return local.view(slot)
              } catch {
                return null
              }
            })()
            const seen = latest.get(slot)
            // Quem acabou de entrar espera o primeiro estado confirmado nos dois lados.
            if (epoch === null || !view || !seen || !view.current().connected) continue
            const input = plan.input(slot, tick)
            if (input) {
              view.sendInput(input)
              server.receiveInput(slot, epoch, { seq: tick, tick, ...input })
            }
            const command = plan.command(slot, tick)
            if (command) {
              const operationId = uuid(++operation)
              view.sendAction({ operationId, ...command })
              server.receiveCommand(slot, epoch, {
                operationId,
                expectedRevision: seen.publicState.revision,
                viewTick: seen.publicState.tick,
                ...command,
              })
            }
          }
          await local.step(1)
          const report = await server.step((frame) => frames.push(frame))
          keep(report!.deliveries)
          for (const slot of [1, 2, 3] as PlayerSlot[]) {
            const mine = report!.deliveries.find((item) => item.slot === slot)
            if (!mine) continue
            const confirmed = local.view(slot).current().confirmed
            expect(confirmed?.publicState).toEqual(mine.snapshot.publicState)
            expect(confirmed?.privateState).toEqual(mine.snapshot.privateState)
          }
        }
        // Os frames entregues ao kernel são os mesmos, tick a tick (o primeiro é a abertura).
        expect(local.journal().slice(1)).toEqual(frames)
        expect(
          frames.some((frame) => frame.events.some((event) => event.kind === 'player-left')),
        ).toBe(true)
        expect(
          frames.some((frame) => frame.events.some((event) => event.kind === 'player-joined')),
        ).toBe(true)
      } finally {
        await local.dispose()
        await server.dispose()
      }
    }, 120_000)
  }
})
