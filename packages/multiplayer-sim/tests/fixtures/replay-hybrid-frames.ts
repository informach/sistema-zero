import type { KernelFrame } from '@sistemazero/core/multiplayer'
/** Journal from the admitted logical clock. Rewind ticks are broker-owned, never a public command value. */
export function replayHybridFrame(tick: number): KernelFrame {
  const command = (
    cursor: number,
    expectedRevision: number,
    action: string,
    authorizedRewindTick: number | null,
  ) => ({
    playerSlot: 1 as const,
    seatEpoch: 1,
    cursor,
    operationId: `a0000000-0000-4000-8000-${cursor.toString().padStart(12, '0')}`,
    expectedRevision,
    authorizedRewindTick,
    action,
    entityId: null,
    values: [],
  })
  const shot = tick >= 121 && (tick - 121) % 15 === 0 ? Math.floor((tick - 121) / 15) : null
  return {
    version: 1,
    tick,
    hostSlot: 1,
    inputs: [],
    commands:
      tick === 31
        ? [command(1, 1, 'pass', null)]
        : shot === null
          ? []
          : [command(shot + 2, shot + 6, 'shoot', Math.max(120, tick - 6))],
    events:
      tick === 61 || tick === 91
        ? [
            {
              kind: 'turn-timeout',
              playerSlot: tick === 61 ? 2 : 3,
              seatEpoch: 1,
              expectedRevision: tick === 61 ? 3 : 4,
              deadlineTick: tick,
            },
          ]
        : [],
  }
}
export const replayHybridInputs = Array.from({ length: 10_000 }, (_, i) => replayHybridFrame(i + 1))
