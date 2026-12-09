/** Preparation compiles five kernel instances. It is separate from a running tick. */
export const ROOM_SETUP_DEADLINE_MS = 20_000
export const ROOM_CONTROL_DEADLINE_MS = 2_000
/** The supervisor enforces execution deadlines independently of page rendering. */
export const ROOM_TRANSPORT_DEADLINE_MS = ROOM_SETUP_DEADLINE_MS + ROOM_CONTROL_DEADLINE_MS

export interface RoomWorkerFailure {
  type: 'room-worker-failed'
  reason: 'RUNTIME_BUDGET_EXCEEDED' | 'SERVICE_UNAVAILABLE'
  /** Só dado de diagnóstico de um prazo vencido; nenhuma decisão da sala o lê. */
  diagnostic?: RoomBudgetDiagnostic
}

/**
 * Qual limite encerrou a sala e em que chamada: `kernel-work` é o trabalho medido pelo calculador
 * acima de `limitMs`; `kernel-wall` é a chamada do kernel que não voltou no prazo de parede;
 * `request-wall` é o pedido da sala que não voltou com uma chamada do kernel aberta. `wallMs` é o
 * relógio de parede do supervisor desde o início da chamada (ou do pedido, sem chamada aberta).
 */
export interface RoomBudgetDiagnostic {
  clock: 'kernel-work' | 'kernel-wall' | 'request-wall'
  method: string | null
  operation: string | null
  callId: number | null
  limitMs: number
  workMs: number | null
  wallMs: number
  requestWallMs: number | null
}
export interface RoomWorkerStopped {
  type: 'room-worker-stopped'
}

/**
 * Operações do kernel que preparam a sala (carregar as regras, abrir a previsão, restaurar e
 * descartar). Ficam sob o prazo da preparação; todas as outras, inclusive um nome desconhecido,
 * são passos de jogo sob `kernelDeadlineMs` (medição de 06/12/2026: os passos de jogo nunca
 * passaram de 35 ms em ~60 mil chamadas; o arranque custa 35 a 55 ms e chegou a 103 ms numa
 * máquina lenta). Documentado em docs/qa/multiplayer/RELOGIO-DA-SALA-LOCAL-20261206.md.
 */
export const ROOM_KERNEL_SETUP_OPERATIONS: ReadonlySet<string> = new Set([
  'sz_abi_check',
  'sz_init',
  'sz_prediction_init',
  'sz_restore',
  'sz_dispose',
])
const KERNEL_OPERATION = /^sz_[a-z_]{1,40}$/
export function isRoomKernelOperation(value: unknown): value is string {
  return typeof value === 'string' && KERNEL_OPERATION.test(value)
}

/** Private lifetime events of individual ABI calls in the owned calculator. */
export type RoomKernelEvent =
  | { type: 'room-kernel-started'; callId: number; operation: string }
  | { type: 'room-kernel-finished'; callId: number; durationMs: number }
