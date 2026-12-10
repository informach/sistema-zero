import type { KernelFrame } from '@sistemazero/core/multiplayer'

/** Recorded logical inputs: no host clock, entropy, or browser dependencies. */
export function replay2dFrame(tick: number): KernelFrame {
  const base = { seatEpoch: 1, seq: tick, tick }
  const direction = Math.floor(tick / 120) % 2 === 0 ? 0.5 : -0.5
  return {
    version: 1,
    tick,
    hostSlot: 1,
    events: [],
    commands:
      tick === 1 || tick === 2
        ? [
            {
              playerSlot: 1,
              seatEpoch: 1,
              cursor: tick,
              operationId: 'a0000000-0000-4000-8000-000000000001',
              expectedRevision: tick - 1,
              authorizedRewindTick: null,
              action: 'collect',
              entityId: 10,
              values: [10, 0, 1, 0],
            },
          ]
        : tick === 100
          ? [
              {
                playerSlot: 1,
                seatEpoch: 1,
                cursor: 3,
                operationId: 'a0000000-0000-4000-8000-000000000003',
                expectedRevision: 1,
                authorizedRewindTick: null,
                action: 'fire',
                entityId: null,
                values: [],
              },
            ]
          : [],
    inputs:
      tick === 1
        ? [
            { ...base, playerSlot: 1, action: 'collect', values: [10, 0, 1, 0] },
            { ...base, playerSlot: 2, action: 'collect', values: [10, 0, 1, 0] },
          ]
        : [
            {
              ...base,
              playerSlot: 1,
              action: tick % 90 === 0 ? 'fire' : 'move',
              values: tick % 90 === 0 ? [] : [direction, 0],
            },
            { ...base, playerSlot: 2, action: 'move', values: [-direction, 0] },
          ],
  }
}
export const replay2dInputs = Array.from({ length: 10_000 }, (_, i) => replay2dFrame(i + 1))
