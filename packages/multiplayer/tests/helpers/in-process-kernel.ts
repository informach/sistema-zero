import { createSimulation } from '@sistemazero/multiplayer-sim/session'
import type {
  RoomKernel,
  RoomKernelFactory,
  RoomKernelOpen,
  RoomKernelRestore,
} from '../../src/domain/ports/room-kernel.port'
import { RoomKernelError } from '../../src/domain/ports/room-kernel.port'
import { loadCommittedKernel } from '../../src/infrastructure/simulation/committed-kernel'

/**
 * Kernel no próprio processo do teste, para provar a montagem do frame sem o custo do processo
 * filho. O caminho de produção (processo filho) tem os próprios testes e entra na paridade.
 */
export async function inProcessKernels(): Promise<RoomKernelFactory & { opened: number }> {
  const kernel = await loadCommittedKernel()
  const bytes = new Uint8Array(await Bun.file(kernel.path).arrayBuffer())
  const coded = <T>(work: () => T): T => {
    try {
      return work()
    } catch (error) {
      throw new RoomKernelError(
        (error as { code?: RoomKernelError['code'] }).code ?? 'SERVICE_UNAVAILABLE',
      )
    }
  }
  async function start(input: RoomKernelOpen, checkpoint: Uint8Array | null): Promise<RoomKernel> {
    factory.opened++
    const sim = await createSimulation({
      rules: input.rules,
      kernelHash: kernel.hash,
      kernelBytes: bytes,
      seed: input.seed,
      simulationId: input.simulationId,
      players: [...input.players],
      hostSlot: input.hostSlot,
    })
    if (checkpoint)
      coded(() => {
        try {
          sim.restore(checkpoint)
        } catch (error) {
          sim.dispose()
          throw error
        }
      })
    return {
      get state() {
        return sim.state
      },
      async step(frame) {
        return coded(() => {
          const { authoritativeFrame: _raw, ...rest } = sim.stepFrame(frame)
          return rest
        })
      },
      async checkpoint() {
        return coded(() => sim.checkpoint())
      },
      async dispose() {
        sim.dispose()
      },
    }
  }
  const factory = {
    kernelHash: kernel.hash,
    opened: 0,
    open: (input: RoomKernelOpen) => start(input, null),
    restore: (input: RoomKernelRestore) => start(input, input.checkpoint),
  }
  return factory
}
