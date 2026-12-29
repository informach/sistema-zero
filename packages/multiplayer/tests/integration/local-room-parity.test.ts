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
import hybrid3d from '../../../multiplayer-sim/tests/fixtures/3d-hybrid.json'
import race3d from '../../../multiplayer-sim/tests/fixtures/3d-race.json'
import cards from '../../../multiplayer-sim/tests/fixtures/rules/cards.json'
// Prova de paridade: a sala local do Estúdio entra aqui SÓ no teste, para comparar. O serviço
// nunca importa o Estúdio para executar código.
import { createLocalRoom } from '../../../studio/src/official-extensions/multiplayer/simulator/controller'
import {
  createRoomStepJudge,
  ROOM_CONTROL_DEADLINE_MS,
  ROOM_KERNEL_SETUP_OPERATIONS,
  ROOM_SETUP_DEADLINE_MS,
  ROOM_STEP_CEILING_MS,
  ROOM_STEP_OVERRUN_LIMIT,
  ROOM_STEP_OVERRUN_WINDOW,
} from '../../../studio/src/official-extensions/multiplayer/simulator/roomDeadlines'
import {
  type LocalRoomController,
  NETWORK_PRESETS,
} from '../../../studio/src/official-extensions/multiplayer/simulator/types'
import { RoomAuthority } from '../../src/application/rooms/room-authority'
import { loadCommittedKernel } from '../../src/infrastructure/simulation/committed-kernel'
import { KernelProcessPool } from '../../src/infrastructure/simulation/process-pool'
import {
  createStepJudge,
  KERNEL_CONTROL_DEADLINE_MS,
  KERNEL_SETUP_DEADLINE_MS,
  KERNEL_SETUP_OPERATIONS,
  KERNEL_WORK_DEADLINE_MS,
  STEP_CEILING_MS,
  STEP_OVERRUN_LIMIT,
  STEP_OVERRUN_WINDOW,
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
    seen: ConfirmedSnapshot,
  ): { action: string; entityId: number | null; values: number[] } | null
  /** Rajada de ações num tick só, além do teto da fila: as duas salas aceitam e recusam igual. */
  burst?: { tick: number; slot: PlayerSlot; count: number; action: string }
  /** Ação mandada no meio da pausa (espera o próximo tick nas duas salas). */
  pausedAction?: string
  /** O que o cenário precisa ter exercitado nos frames (para não comparar um jogo parado). */
  covers?: (frames: KernelFrame[]) => void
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
      burst: { tick: 20, slot: 1, count: 40, action: 'fire' },
      pausedAction: 'fire',
    },
  },
  'turnos com cartas ocultas': {
    rules: cards,
    plan: { input: () => null, command: () => null },
  },
  'híbrido: turnos com passar a vez e fim de vez pela sala, depois ação': {
    rules: hybrid3d,
    plan: {
      input: () => null,
      // Na fase de turnos, o jogador 1 passa a vez quando ela é dele; as vezes dos outros vencem
      // pelo relógio da sala (evento de fim de vez). Na fase de ação, o jogador 1 atira.
      command: (slot, tick, seen) =>
        seen.publicState.phaseId === 'turns' &&
        slot === 1 &&
        seen.publicState.currentPlayer === 1 &&
        tick % 5 === 0
          ? { action: 'pass', entityId: null, values: [] }
          : seen.publicState.phaseId === 'action' && slot === 1 && tick % 15 === 0
            ? { action: 'shoot', entityId: null, values: [] }
            : null,
      covers: (frames) => {
        const commands = frames.flatMap((frame) => frame.commands.map((item) => item.action))
        expect(commands).toContain('pass')
        expect(
          frames.some((frame) => frame.events.some((event) => event.kind === 'turn-timeout')),
        ).toBe(true)
      },
    },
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
    // Limite do passo de 10/12/2026: mesmos valores nas duas salas.
    expect([STEP_OVERRUN_LIMIT, STEP_OVERRUN_WINDOW, STEP_CEILING_MS]).toEqual([
      ROOM_STEP_OVERRUN_LIMIT,
      ROOM_STEP_OVERRUN_WINDOW,
      ROOM_STEP_CEILING_MS,
    ])
    expect([STEP_OVERRUN_LIMIT, STEP_OVERRUN_WINDOW, STEP_CEILING_MS]).toEqual([3, 20, 1_000])
  })

  test('o juiz do passo decide igual nas duas salas, medição a medição', () => {
    const quiet = (n: number) => Array.from({ length: n }, (_, index) => 5 + (index % 40))
    const sequences: Record<string, number[]> = {
      // A pausa isolada do WebKit (QA 48363656675): 400 ms num passo de ≤50 ms.
      'pausa isolada': [...quiet(30), 400, ...quiet(30)],
      'estouros seguidos': [...quiet(5), 101, 150, 120, ...quiet(5)],
      'estouros entremeados de chamadas baratas': [150, 5, 3, 150, 4, 2, 150, 5],
      'estouros espalhados além da janela': Array.from({ length: 8 }, () => [
        400,
        ...quiet(19),
      ]).flat(),
      'o terceiro estouro já fora da janela do primeiro': [400, ...quiet(9), 400, ...quiet(9), 400],
      'três estouros dentro da janela': [400, ...quiet(8), 400, ...quiet(8), 400],
      'teto num passo só': [...quiet(10), 1_000, 1_001],
      'no limite exato': [100, 100, 100, 1_000],
    }
    for (const [name, sequence] of Object.entries(sequences)) {
      const local = createRoomStepJudge()
      const online = createStepJudge()
      const verdicts = sequence.map((workMs) => {
        const verdict = online.judge(workMs)
        expect([name, local.judge(workMs)]).toEqual([name, verdict])
        expect(local.overruns).toBe(online.overruns)
        return verdict
      })
      const end = verdicts.findIndex((verdict) => verdict === 'repeated' || verdict === 'ceiling')
      const expected: Record<string, number> = {
        'estouros seguidos': 7,
        'estouros entremeados de chamadas baratas': 6,
        'três estouros dentro da janela': 18,
        'teto num passo só': 11,
      }
      expect([name, end]).toEqual([name, expected[name] ?? -1])
    }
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
        let refusedLocal = 0
        let refusedServer = 0
        let pausedInputs = 0
        const lastPaused = new Map<PlayerSlot, { tick: number; values: number[] }>()
        const pausedHistory = new Map<PlayerSlot, string[]>()
        const pausedActions: string[] = []
        for (let index = 0; index < TICKS; index++) {
          // Pausa de dez passos nas duas salas: nada anda, e a retomada continua igual.
          if (index === 90) {
            local.pause()
            server.pause()
          }
          if (index >= 90 && index < 100) {
            // Pausada, cada jogador manda um controle diferente a cada passo (e uma ação no meio):
            // nas duas salas vale o último pedido, e a ação espera o próximo tick.
            const resumeTick = server.tick + 1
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
              if (epoch === null || !view || !seen || !view.current().connected) continue
              const input = plan.input(slot, resumeTick + (index - 90) * 31)
              if (input) {
                pausedInputs++
                pausedHistory.set(slot, [
                  ...(pausedHistory.get(slot) ?? []),
                  JSON.stringify(input.values),
                ])
                lastPaused.set(slot, { tick: resumeTick, values: [...input.values] })
                view.sendInput(input)
                server.receiveInput(slot, epoch, { seq: resumeTick, tick: resumeTick, ...input })
              }
              if (index === 95 && slot === 2 && plan.pausedAction) {
                const operationId = uuid(++operation)
                const action = { action: plan.pausedAction, entityId: null, values: [] }
                pausedActions.push(operationId)
                view.sendAction({ operationId, ...action })
                server.receiveCommand(slot, epoch, {
                  operationId,
                  expectedRevision: seen.publicState.revision,
                  viewTick: seen.publicState.tick,
                  ...action,
                })
              }
            }
            expect(await server.step()).toBeNull()
            continue
          }
          const resuming = index === 100
          if (resuming) {
            local.resume()
            server.resume()
          }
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
            // No tick da retomada vale o último controle da pausa: ninguém manda outro.
            const input = resuming ? null : plan.input(slot, tick)
            if (input) {
              view.sendInput(input)
              server.receiveInput(slot, epoch, { seq: tick, tick, ...input })
            }
            if (plan.burst && plan.burst.tick === tick && plan.burst.slot === slot) {
              for (let n = 0; n < plan.burst.count; n++) {
                const operationId = uuid(++operation)
                const action = { action: plan.burst.action, entityId: null, values: [] }
                try {
                  view.sendAction({ operationId, ...action })
                } catch {
                  refusedLocal++
                }
                try {
                  server.receiveCommand(slot, epoch, {
                    operationId,
                    expectedRevision: seen.publicState.revision,
                    viewTick: seen.publicState.tick,
                    ...action,
                  })
                } catch {
                  refusedServer++
                }
              }
            }
            const command = plan.command(slot, tick, seen)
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
        // A fila cheia recusa o mesmo número de ações nas duas salas.
        expect(refusedServer).toBe(refusedLocal)
        if (plan.burst) expect(refusedServer).toBe(plan.burst.count - 32)
        plan.covers?.(frames)
        // A pausa teve controle e ação de verdade nas duas salas, e a ação entrou depois dela.
        if (plan.input(1, 1)) expect(pausedInputs).toBeGreaterThan(0)
        // Algum jogador mudou de controle durante a pausa: "o último" se distingue dos anteriores.
        if (lastPaused.size)
          expect(
            [...lastPaused].some(([slot, paused]) =>
              (pausedHistory.get(slot) ?? []).some(
                (values) => values !== JSON.stringify(paused.values),
              ),
            ),
          ).toBe(true)
        // O frame da retomada leva o ÚLTIMO controle mandado na pausa por cada jogador.
        for (const [slot, paused] of lastPaused) {
          const resumed = frames.find((frame) => frame.tick === paused.tick)
          expect(resumed?.inputs.find((item) => item.playerSlot === slot)?.values).toEqual(
            paused.values,
          )
        }
        for (const operationId of pausedActions)
          expect(
            frames.some((frame) => frame.commands.some((item) => item.operationId === operationId)),
          ).toBe(true)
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
