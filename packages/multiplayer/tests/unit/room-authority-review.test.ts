import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import {
  canonicalRulesBytes,
  type KernelFrame,
  type KernelSeed,
  type PlayerSlot,
  validateRules,
} from '@sistemazero/core/multiplayer'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
// Fase com entrada pela janela segura (`safe-checkpoint`): admite quem entra no meio da partida.
import voxel from '../../../multiplayer-sim/tests/fixtures/voxel-coop.json'
import { RoomAuthority } from '../../src/application/rooms/room-authority'
import {
  type RoomKernel,
  RoomKernelError,
  type RoomKernelFactory,
  type RoomKernelOpen,
  type RoomKernelRestore,
} from '../../src/domain/ports/room-kernel.port'
import { inProcessKernels } from '../helpers/in-process-kernel'

const SEED: KernelSeed = {
  public: [11, 22, 55, 66],
  private: [33, 44, 77, 88, 99, 111, 222, 333],
}
const hashOf = (rules: unknown) => {
  const parsed = validateRules(rules)
  if (!parsed.ok) throw new Error('regras inválidas')
  return createHash('sha256').update(canonicalRulesBytes(parsed.value)).digest('hex')
}

/** Fábrica que segura a abertura (ou o próximo passo) até o teste soltar: abre a janela da corrida. */
function gated(base: RoomKernelFactory) {
  let openHeld = false
  let stepHeld = false
  const waiters: (() => void)[] = []
  let failOpen: RoomKernelError | null = null
  const wait = () => new Promise<void>((resolve) => waiters.push(resolve))
  const factory = {
    kernelHash: base.kernelHash,
    holdOpen() {
      openHeld = true
    },
    holdStep() {
      stepHeld = true
    },
    failNextOpen(code: RoomKernelError['code']) {
      failOpen = new RoomKernelError(code)
    },
    release() {
      openHeld = false
      stepHeld = false
      for (const resolve of waiters.splice(0)) resolve()
    },
    async open(input: RoomKernelOpen): Promise<RoomKernel> {
      if (failOpen) {
        const error = failOpen
        failOpen = null
        throw error
      }
      if (openHeld) await wait()
      const kernel = await base.open(input)
      return {
        get state() {
          return kernel.state
        },
        async step(frame: KernelFrame) {
          if (stepHeld) await wait()
          return kernel.step(frame)
        },
        checkpoint: () => kernel.checkpoint(),
        dispose: () => kernel.dispose(),
      }
    },
    restore: (input: RoomKernelRestore) => base.restore(input),
  }
  return factory
}

async function authority(kernels: RoomKernelFactory, rules: unknown = race2d) {
  return new RoomAuthority({
    rules,
    rulesHash: hashOf(rules),
    kernelHash: kernels.kernelHash,
    simulationId: crypto.randomUUID(),
    minimumPlayers: 2,
    processGeneration: 1,
    kernels,
    seed: () => SEED,
  })
}

const eventsOf = (frames: KernelFrame[]) => frames.flatMap((frame) => frame.events)

describe('revisão independente da autoridade', () => {
  test('troca de ocupante: o antigo sai do kernel antes de o novo entrar, com época nova', async () => {
    const room = await authority(await inProcessKernels(), voxel)
    for (const slot of [1, 2] as PlayerSlot[]) room.join(slot)
    await room.start()
    const frames: KernelFrame[] = []
    await room.step()
    // O ocupante do lugar 2 é outro: a sala troca, nunca reaproveita a vaga do antigo.
    room.occupy(2, 'novo-ocupante')
    // Até a saída do antigo valer, a vaga e as entregas do lugar 2 são do antigo.
    expect(room.seatOf('novo-ocupante')).toBeNull()
    const during = await room.step((frame) => frames.push(frame))
    expect(during!.deliveries.find((item) => item.slot === 2)?.occupant ?? 'slot:2').toBe('slot:2')
    const owners = new Set<string>()
    for (let n = 0; n < 20; n++) {
      const report = await room.step((frame) => frames.push(frame))
      for (const item of report!.deliveries) if (item.slot === 2) owners.add(item.occupant)
    }
    expect(room.seatOf('novo-ocupante')).toEqual({ slot: 2, seatEpoch: 2 })
    expect([...owners]).toContain('novo-ocupante')
    const events = eventsOf(frames).filter((event) => event.playerSlot === 2)
    expect(events[0]).toEqual({ kind: 'player-left', playerSlot: 2, seatEpoch: 1 })
    expect(events.some((event) => event.kind === 'player-joined' && event.seatEpoch === 2)).toBe(
      true,
    )
    expect(room.seatEpoch(2)).toBe(2)
    expect(room.occupant(2)).toBe('novo-ocupante')
    await room.dispose()
  })

  test('saída durante o começo vira player-left; entrada durante o começo entra pela janela segura', async () => {
    const kernels = gated(await inProcessKernels())
    const room = await authority(kernels, voxel)
    for (const slot of [1, 2, 3] as PlayerSlot[]) room.join(slot)
    kernels.holdOpen()
    const starting = room.start()
    await Bun.sleep(10)
    room.leave(3)
    room.join(4)
    kernels.release()
    await starting
    const frames: KernelFrame[] = []
    for (let n = 0; n < 20; n++) await room.step((frame) => frames.push(frame))
    const events = eventsOf(frames)
    expect(events).toContainEqual({ kind: 'player-left', playerSlot: 3, seatEpoch: 1 })
    expect(events.some((event) => event.kind === 'player-joined' && event.playerSlot === 4)).toBe(
      true,
    )
    expect(room.players.sort()).toEqual([1, 2, 4])
    await room.dispose()
  })

  test('saída durante o recomeço não expulsa quem ocupar o lugar na rodada seguinte', async () => {
    const kernels = gated(await inProcessKernels())
    const room = await authority(kernels)
    for (const slot of [1, 2, 3] as PlayerSlot[]) room.join(slot)
    await room.start()
    await room.step()
    kernels.holdStep()
    const restarting = room.restart()
    room.leave(3)
    kernels.release()
    await restarting
    expect(room.status).toBe('lobby')
    expect(room.players.sort()).toEqual([1, 2])
    room.join(3)
    await room.start()
    const frames: KernelFrame[] = []
    for (let n = 0; n < 5; n++) await room.step((frame) => frames.push(frame))
    expect(eventsOf(frames).filter((event) => event.kind === 'player-left')).toEqual([])
    expect(room.players.sort()).toEqual([1, 2, 3])
    await room.dispose()
  })

  test('kernel sem capacidade no começo: a sala continua no lobby e o pedido é recusado', async () => {
    const kernels = gated(await inProcessKernels())
    const room = await authority(kernels)
    for (const slot of [1, 2] as PlayerSlot[]) room.join(slot)
    kernels.failNextOpen('CAPACITY_REACHED')
    let code = ''
    try {
      await room.start()
    } catch (error) {
      code = (error as RoomKernelError).code
    }
    expect(code).toBe('CAPACITY_REACHED')
    expect(room.status).toBe('lobby')
    await room.start()
    expect(room.status).toBe('running')
    await room.dispose()
  })

  test('recomeço com um passo em voo espera o passo, sem recusa', async () => {
    const kernels = gated(await inProcessKernels())
    const room = await authority(kernels)
    for (const slot of [1, 2] as PlayerSlot[]) room.join(slot)
    await room.start()
    kernels.holdStep()
    const step = room.step()
    const restarting = room.restart()
    await Bun.sleep(10)
    kernels.release()
    await restarting
    await step
    expect(room.status).toBe('lobby')
    await room.dispose()
  })
})
