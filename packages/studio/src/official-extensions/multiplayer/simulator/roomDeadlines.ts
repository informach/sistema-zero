/** Preparation compiles five kernel instances. It is separate from a running tick. */
export const ROOM_SETUP_DEADLINE_MS = 20_000
export const ROOM_CONTROL_DEADLINE_MS = 2_000
/** The supervisor enforces execution deadlines independently of page rendering. */
export const ROOM_TRANSPORT_DEADLINE_MS = ROOM_SETUP_DEADLINE_MS + ROOM_CONTROL_DEADLINE_MS

export interface RoomWorkerFailure {
  type: 'room-worker-failed'
  reason: 'RUNTIME_BUDGET_EXCEEDED' | 'SERVICE_UNAVAILABLE'
}
export interface RoomWorkerStopped {
  type: 'room-worker-stopped'
}

/** Private lifetime events of individual ABI calls in the owned calculator. */
export type RoomKernelEvent =
  | { type: 'room-kernel-started'; callId: number }
  | { type: 'room-kernel-finished'; callId: number; durationMs: number }
