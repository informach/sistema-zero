import type { KernelFrame } from '@sistemazero/core/multiplayer'
export function replay3dFrame(tick: number): KernelFrame {
  const base = { seatEpoch: 1, seq: tick, tick }
  const x = Math.floor(tick / 120) % 2 === 0 ? 0.4 : -0.4
  const z = tick < 300 ? 0 : Math.floor(tick / 240) % 2 === 0 ? 0.15 : -0.15
  return {
    version: 1,
    tick,
    hostSlot: 1,
    commands: [],
    events: [],
    inputs:
      tick === 1
        ? []
        : tick === 2
          ? [
              { ...base, playerSlot: 1, action: 'collect', values: [10, 0, 1, 0] },
              { ...base, playerSlot: 2, action: 'collect', values: [10, 0, 1, 0] },
            ]
          : [
              {
                ...base,
                playerSlot: 1,
                action: tick % 90 === 0 ? 'fire' : 'move',
                values: tick % 90 === 0 ? [] : [x, z, tick % 180 === 30 ? 1 : 0],
              },
              {
                ...base,
                playerSlot: 2,
                action: 'move',
                values: [x / 2, z / 2, tick % 240 === 30 ? 1 : 0],
              },
              { ...base, playerSlot: 3, action: 'move', values: [0, 0, tick % 300 === 30 ? 1 : 0] },
              { ...base, playerSlot: 4, action: 'move', values: [0, 0, 0] },
            ],
  }
}
export const replay3dInputs = Array.from({ length: 10_000 }, (_, i) => replay3dFrame(i + 1))
