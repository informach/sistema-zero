import type { KernelFrame } from '@sistemazero/core/multiplayer'
export function replayVoxelFrame(tick: number): KernelFrame {
  return {
    version: 1,
    tick,
    hostSlot: 1,
    inputs: [],
    events: [],
    commands:
      tick === 120 || tick === 121
        ? [
            {
              playerSlot: 1,
              seatEpoch: 1,
              cursor: 1,
              operationId: 'a0000000-0000-4000-8000-000000000001',
              expectedRevision: 0,
              authorizedRewindTick: null,
              action: 'remove-object',
              entityId: 42,
              values: [42, 0, 1, 0],
            },
          ]
        : [],
  }
}
export const replayVoxelInputs = Array.from({ length: 10_000 }, (_, i) => replayVoxelFrame(i + 1))
