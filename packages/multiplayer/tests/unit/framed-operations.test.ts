import { expect, test } from 'bun:test'
import type { KernelSeed, PlayerSlot } from '@sistemazero/core/multiplayer'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { FRAMED_OPERATIONS_KEPT, RoomAuthority } from '../../src/application/rooms/room-authority'
import { inProcessKernels } from '../helpers/in-process-kernel'
import { rulesHashOf } from '../helpers/rooms-app'

/**
 * MP-58: a sala lembra as últimas ações para não enquadrar a mesma duas vezes, e só elas. O soak de
 * 5 h 30 mostrou a memória crescendo sem parar: o mapa guardava todas as ações da vida da sala.
 */
const SEED: KernelSeed = { public: [1, 2, 3, 4], private: [5, 6, 7, 8, 9, 10, 11, 12] }
const PROFILE = (n: number) => `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const OPERATION = (n: number) => `d0000000-0000-4000-8000-${String(n).padStart(12, '0')}`

test('a deduplicação lembra as últimas ações e esquece as mais antigas além do teto', async () => {
  const kernels = await inProcessKernels()
  const room = new RoomAuthority({
    rules: race2d,
    rulesHash: rulesHashOf(race2d),
    kernelHash: kernels.kernelHash,
    simulationId: 'b0000000-0000-4000-8000-000000000059',
    minimumPlayers: 2,
    processGeneration: 1,
    kernels,
    seed: () => SEED,
  })
  room.occupy(1, `${PROFILE(1)}:1`)
  room.occupy(2, `${PROFILE(2)}:1`)
  await room.start()
  const command = (n: number) => ({
    operationId: OPERATION(n),
    expectedRevision: 0,
    action: 'fire',
    entityId: null,
    values: [],
    viewTick: room.tick,
  })
  const total = FRAMED_OPERATIONS_KEPT + 64
  let sent = 0
  while (sent < total) {
    for (let k = 0; k < 32 && sent < total; k++)
      room.receiveCommand(1 as PlayerSlot, 1, command(++sent))
    await room.step()
  }
  await room.step()
  room.markDurable(room.seq)
  // A mais recente, reenviada, é a mesma operação; a primeira já saiu da memória.
  expect(room.receiveCommand(1, 1, command(total))).toBe('confirmed')
  expect(room.receiveCommand(1, 1, command(total - FRAMED_OPERATIONS_KEPT + 1))).toBe('confirmed')
  expect(room.receiveCommand(1, 1, command(1))).toBe('queued')
  await room.dispose()
}, 120_000)
