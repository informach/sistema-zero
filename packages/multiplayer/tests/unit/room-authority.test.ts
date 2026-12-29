import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import {
  canonicalRulesBytes,
  type KernelFrame,
  type KernelSeed,
  MULTIPLAYER_LIMITS_V1 as limits,
  type PlayerSlot,
  validateRules,
} from '@sistemazero/core/multiplayer'
import type { RoomCommandMessage } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import cards from '../../../multiplayer-sim/tests/fixtures/rules/cards.json'
import {
  AuthorityError,
  type Delivery,
  RoomAuthority,
} from '../../src/application/rooms/room-authority'
import { inProcessKernels } from '../helpers/in-process-kernel'

const SEED: KernelSeed = {
  public: [11, 22, 55, 66],
  private: [33, 44, 77, 88, 99, 111, 222, 333],
}

function rulesHash(rules: unknown) {
  const parsed = validateRules(rules)
  if (!parsed.ok) throw new Error('regras de teste inválidas')
  return createHash('sha256').update(canonicalRulesBytes(parsed.value)).digest('hex')
}

async function authority(rules: unknown = race2d, minimumPlayers = 2) {
  const kernels = await inProcessKernels()
  return new RoomAuthority({
    rules,
    rulesHash: rulesHash(rules),
    kernelHash: kernels.kernelHash,
    simulationId: crypto.randomUUID(),
    minimumPlayers,
    processGeneration: 1,
    kernels,
    seed: () => SEED,
  })
}

async function codeOf(action: () => unknown): Promise<string> {
  try {
    await action()
  } catch (error) {
    if (error instanceof AuthorityError) return error.code
    throw error
  }
  throw new Error('A sala aceitou uma operação que deveria recusar.')
}

const collect = (operationId: string): RoomCommandMessage => ({
  operationId,
  expectedRevision: 0,
  action: 'collect',
  entityId: 10,
  values: [10, 0, 1, 0],
  viewTick: 1,
})
const uuid = (n: number) => `a0000000-0000-4000-8000-${String(n).padStart(12, '0')}`

async function opened(slots: PlayerSlot[], rules: unknown = race2d) {
  const room = await authority(rules)
  for (const slot of slots) room.join(slot)
  const start = await room.start()
  return { room, start }
}

describe('autoridade da sala online', () => {
  test('quatro vagas no máximo, mínimo de jogadores antes de começar', async () => {
    const room = await authority(race2d, 3)
    room.join(1)
    room.join(2)
    expect(await codeOf(() => room.start())).toBe('NOT_ENOUGH_PLAYERS')
    room.join(3)
    room.join(4)
    expect(await codeOf(() => room.join(5 as PlayerSlot))).toBe('RULES_INVALID')
    const start = await room.start()
    expect(start.deliveries.map((item) => item.slot)).toEqual([1, 2, 3, 4])
    await room.dispose()
  })

  test('o servidor decide a coleta: dois jogadores na mesma moeda contam uma vez', async () => {
    const { room } = await opened([1, 2])
    expect(room.receiveCommand(1, 1, collect(uuid(1)))).toBe('queued')
    expect(room.receiveCommand(2, 1, collect(uuid(2)))).toBe('queued')
    const report = await room.step()
    const outcomes = report!.deliveries.flatMap((item) => item.snapshot.outcomes)
    expect(outcomes.filter((item) => item.accepted).map((item) => item.playerSlot)).toEqual([1])
    expect(room.state!.objectives.find((item) => item.objectiveId === 'coins')!.progress).toBe(1)
    await room.dispose()
  })

  test('comando fora das regras, de outra vaga ou de época velha não chega ao kernel', async () => {
    const { room } = await opened([1, 2])
    expect(
      await codeOf(() => room.receiveCommand(1, 1, { ...collect(uuid(3)), action: 'set-score' })),
    ).toBe('RULES_INVALID')
    expect(await codeOf(() => room.receiveCommand(3, 1, collect(uuid(4))))).toBe('STALE_GENERATION')
    expect(await codeOf(() => room.receiveCommand(1, 2, collect(uuid(5))))).toBe('STALE_GENERATION')
    expect(
      await codeOf(() =>
        room.receiveInput(1, 1, { seq: 1, tick: 1, action: 'move', values: [9e6, 0] }),
      ),
    ).toBe('RULES_INVALID')
    expect(room.queuedCommands).toBe(0)
    await room.dispose()
  })

  test('reenvio da mesma ação não duplica; a fila de ações tem teto', async () => {
    const { room } = await opened([1, 2])
    expect(room.receiveCommand(1, 1, collect(uuid(10)))).toBe('queued')
    expect(room.receiveCommand(1, 1, collect(uuid(10)))).toBe('waiting')
    for (let n = 11; n < 10 + limits.maxPendingCommandsPerRoom; n++)
      room.receiveCommand(1, 1, { ...collect(uuid(n)), action: 'fire', entityId: null, values: [] })
    expect(room.queuedCommands).toBe(limits.maxPendingCommandsPerRoom)
    expect(
      await codeOf(() =>
        room.receiveCommand(2, 1, {
          ...collect(uuid(99)),
          action: 'fire',
          entityId: null,
          values: [],
        }),
      ),
    ).toBe('RATE_LIMITED')
    await room.dispose()
  })

  test('pausada: nada anda, o movimento guarda o último pedido e a ação espera o próximo tick', async () => {
    const { room } = await opened([1, 2])
    await room.step()
    const tick = room.tick
    room.pause()
    room.receiveInput(1, 1, { seq: tick + 1, tick: tick + 1, action: 'move', values: [1, 0] })
    room.receiveInput(1, 1, { seq: tick + 2, tick: tick + 1, action: 'move', values: [-1, 0] })
    expect(room.receiveCommand(1, 1, collect(uuid(20)))).toBe('queued')
    expect(room.queuedInputs(1)).toBe(1)
    expect(await room.step()).toBeNull()
    expect(room.tick).toBe(tick)
    room.resume()
    const frames: KernelFrame[] = []
    const report = await room.step((frame) => frames.push(frame))
    expect(frames[0]!.inputs).toEqual([
      {
        playerSlot: 1,
        seatEpoch: 1,
        seq: tick + 2,
        tick: tick + 1,
        action: 'move',
        values: [-1, 0],
      },
    ])
    expect(frames[0]!.commands.map((item) => item.operationId)).toEqual([uuid(20)])
    const outcome = report!.deliveries
      .find((item) => item.slot === 1)!
      .snapshot.outcomes.find((item) => item.operationId === uuid(20))
    expect(outcome?.accepted).toBe(true)
    await room.dispose()
  })

  test('a vaga que caiu solta o movimento que segurava: o personagem para no servidor', async () => {
    // MP-39 a 43: a soltura da seta foi com o socket morto. Sem a soltura da sala, o controle
    // guardado na velocidade faz o personagem correr sozinho a queda inteira.
    const { room } = await opened([1, 2])
    await room.step()
    const x = () => room.state!.entities.find((item) => item.entityId === 2)!.position[0]!
    room.receiveInput(2, 1, { seq: 7, tick: room.tick, action: 'move', values: [1, 0] })
    await room.step()
    await room.step()
    const held = x()
    await room.step()
    expect(x()).toBeGreaterThan(held)
    room.releaseMovement(2)
    const frames: KernelFrame[] = []
    await room.step((frame) => frames.push(frame))
    expect(frames[0]!.inputs).toEqual([
      { playerSlot: 2, seatEpoch: 1, seq: 8, tick: room.tick - 1, action: 'move', values: [0, 0] },
    ])
    const stopped = x()
    for (let tick = 0; tick < 10; tick++) await room.step()
    expect(x()).toBe(stopped)
    // A vaga volta e anda de novo, com a sequência acima da soltura.
    room.receiveInput(2, 1, { seq: 9, tick: room.tick, action: 'move', values: [1, 0] })
    await room.step()
    await room.step()
    expect(x()).toBeGreaterThan(stopped)
    await room.dispose()
  })

  test('sem movimento conhecido nem único, a queda não inventa controle', async () => {
    const { room } = await opened([1, 2], cards)
    room.releaseMovement(1)
    const frames: KernelFrame[] = []
    await room.step((frame) => frames.push(frame))
    expect(frames[0]!.inputs).toEqual([])
    await room.dispose()
  })

  test('a ação de quem saiu é recusada; a saída vira evento no frame', async () => {
    const { room } = await opened([1, 2, 3])
    room.leave(3)
    const frames: KernelFrame[] = []
    const report = await room.step((frame) => frames.push(frame))
    expect(frames[0]!.events).toEqual([{ kind: 'player-left', playerSlot: 3, seatEpoch: 1 }])
    expect(report!.left).toEqual([{ slot: 3, seatEpoch: 1 }])
    expect(room.seatEpoch(3)).toBeNull()
    // Saída aceita: a ação da época que saiu não entra mais.
    expect(await codeOf(() => room.receiveCommand(3, 1, collect(uuid(30))))).toBe(
      'STALE_GENERATION',
    )
    expect(room.queuedCommands).toBe(0)
    expect(report!.deliveries.map((item) => item.slot).sort()).toEqual([1, 2])
    await room.dispose()
  })

  test('turnos com cartas ocultas: cada vaga recebe só a própria mão', async () => {
    const { room, start } = await opened([1, 2, 3], cards)
    const check = (deliveries: Delivery[]) => {
      for (const delivery of deliveries) {
        expect(delivery.snapshot.privateState.playerSlot).toBe(delivery.slot)
        for (const entity of delivery.snapshot.privateState.entities)
          expect(entity.ownerSlot).toBe(delivery.slot)
        // No público, a carta de ninguém aparece.
        for (const entity of delivery.snapshot.publicState.entities)
          if (entity.definitionId === 'hand') expect(entity.fields).toEqual([])
      }
    }
    check(start.deliveries)
    const report = await room.step()
    check(report!.deliveries)
    await room.dispose()
  })

  test('recomeço volta ao lobby com quem estava e a próxima rodada abre no kernel', async () => {
    const kernels = await inProcessKernels()
    const room = new RoomAuthority({
      rules: race2d,
      rulesHash: rulesHash(race2d),
      kernelHash: kernels.kernelHash,
      simulationId: crypto.randomUUID(),
      minimumPlayers: 2,
      processGeneration: 1,
      kernels,
      seed: () => SEED,
    })
    room.join(1)
    room.join(2)
    await room.start()
    await room.step()
    await room.restart()
    expect(room.status).toBe('lobby')
    expect(room.players).toEqual([1, 2])
    const second = await room.start()
    expect(room.round).toBe(2)
    expect(kernels.opened).toBe(2)
    expect(second.deliveries).toHaveLength(2)
    await room.dispose()
    expect(room.status).toBe('disposed')
  })
})
