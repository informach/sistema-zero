import { describe, expect, test } from 'bun:test'
import type { KernelSeed, PlayerSlot } from '@sistemazero/core/multiplayer'
import { createRecipientSnapshot } from '@sistemazero/multiplayer-sim/recipient'
import { SimulationError } from '@sistemazero/multiplayer-sim/session'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import race3d from '../../../multiplayer-sim/tests/fixtures/3d-race.json'
import { projectRecipients } from '../../src/application/rooms/recipient-projection'
import { RoomAuthority } from '../../src/application/rooms/room-authority'
import type { RoomKernelFactory, RoomKernelStep } from '../../src/domain/ports/room-kernel.port'
import { inProcessKernels } from '../helpers/in-process-kernel'

/**
 * MP-58: a projeção de um tick para as quatro vagas confere o estado público uma vez, e o que cada
 * pessoa recebe é EXATAMENTE o que o limite confiável do `multiplayer-sim`
 * (`createRecipientSnapshot`) daria, tick a tick, com efeitos e resultados de verdade.
 */
const SEED: KernelSeed = { public: [1, 2, 3, 4], private: [5, 6, 7, 8, 9, 10, 11, 12] }
const CONTEXT = {
  simulationId: '00000000-0000-4000-8000-000000000058',
  processGeneration: 3,
  kernelHash: 'a'.repeat(64),
  rulesHash: 'b'.repeat(64),
}
const SLOTS: PlayerSlot[] = [1, 2, 3, 4]

/** Uma partida de verdade (a autoridade monta os frames); guarda o resultado de cada passo. */
async function steps(rules: unknown, ticks: number) {
  const kernels = await inProcessKernels()
  const results: RoomKernelStep[] = []
  const recording: RoomKernelFactory = {
    kernelHash: kernels.kernelHash,
    open: async (input) => {
      const kernel = await kernels.open(input)
      return {
        get state() {
          return kernel.state
        },
        step: async (frame) => {
          const result = await kernel.step(frame)
          results.push(result)
          return result
        },
        checkpoint: () => kernel.checkpoint(),
        dispose: () => kernel.dispose(),
      }
    },
    restore: (input) => kernels.restore(input),
  }
  const room = new RoomAuthority({
    rules,
    rulesHash: CONTEXT.rulesHash,
    kernelHash: kernels.kernelHash,
    simulationId: CONTEXT.simulationId,
    minimumPlayers: 2,
    processGeneration: 1,
    kernels: recording,
    seed: () => SEED,
  })
  for (const slot of SLOTS) room.join(slot)
  await room.start()
  const three = (rules as { dimension: string }).dimension === '3d'
  for (let n = 0; n < ticks; n++) {
    const tick = room.tick + 1
    for (const slot of SLOTS) {
      const epoch = room.seatEpoch(slot)!
      room.receiveInput(slot, epoch, {
        seq: tick,
        tick,
        action: 'move',
        values: three
          ? [Math.sin((n + slot) / 5), Math.cos(n / 7), n % 9 === 0 ? 1 : 0]
          : [Math.sin((n + slot) / 5), Math.cos(n / 7)],
      })
      if ((n + slot * 3) % 6 === 0)
        room.receiveCommand(slot, epoch, {
          operationId: crypto.randomUUID(),
          expectedRevision: 0,
          action: 'fire',
          entityId: null,
          values: [],
          viewTick: tick,
        })
    }
    await room.step()
  }
  await room.dispose()
  return results
}

describe('MP-58: projeção das vagas com o público conferido uma vez', () => {
  for (const [name, rules] of [
    ['2d', race2d],
    ['3d', race3d],
  ] as const)
    test(`igual ao limite confiável do multiplayer-sim, tick a tick (${name})`, async () => {
      const results = await steps(rules, 60)
      let withEffects = 0
      for (const result of results) {
        const seated = SLOTS.filter((slot) => result.privateStates.has(slot))
        const recipients = seated.map((slot) => ({ slot, seatEpoch: 1 }))
        const projected = projectRecipients(result, CONTEXT, recipients)
        if (result.effects.length || result.outcomes.length) withEffects++
        for (const slot of seated)
          expect(projected.get(slot)).toEqual(
            createRecipientSnapshot(
              { ...result, authoritativeFrame: new Uint8Array(0) },
              { ...CONTEXT, playerSlot: slot, seatEpoch: 1 },
            ),
          )
      }
      // A comparação passou por ticks com efeito ou resultado, não só por movimento.
      expect(withEffects).toBeGreaterThan(0)
    }, 60_000)

  test('época ou vaga trocada é recusa de geração; efeito fora de forma é protocolo', async () => {
    const result = (await steps(race2d, 3)).at(-1)
    const codeOf = (work: () => unknown) => {
      try {
        work()
      } catch (error) {
        if (error instanceof SimulationError) return error.code
        throw error
      }
      return 'aceitou'
    }
    expect(codeOf(() => projectRecipients(result!, CONTEXT, [{ slot: 1, seatEpoch: 2 }]))).toBe(
      'STALE_GENERATION',
    )
    const withoutSlot = { ...result!, privateStates: new Map(result!.privateStates) }
    withoutSlot.privateStates.delete(2)
    expect(codeOf(() => projectRecipients(withoutSlot, CONTEXT, [{ slot: 2, seatEpoch: 1 }]))).toBe(
      'STALE_GENERATION',
    )
    const badEffect = { ...result!, effects: [{ kind: 'inventado' }] as never }
    expect(codeOf(() => projectRecipients(badEffect, CONTEXT, [{ slot: 1, seatEpoch: 1 }]))).toBe(
      'PROTOCOL_MISMATCH',
    )
    // Nenhum destinatário: nada a conferir.
    expect(projectRecipients(result!, CONTEXT, []).size).toBe(0)
  }, 60_000)
})
