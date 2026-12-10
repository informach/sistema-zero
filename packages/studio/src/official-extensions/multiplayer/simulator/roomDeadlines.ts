import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer/limits'

/** Preparation compiles five kernel instances. It is separate from a running tick. */
export const ROOM_SETUP_DEADLINE_MS = 20_000
export const ROOM_CONTROL_DEADLINE_MS = 2_000
/** The supervisor enforces execution deadlines independently of page rendering. */
export const ROOM_TRANSPORT_DEADLINE_MS = ROOM_SETUP_DEADLINE_MS + ROOM_CONTROL_DEADLINE_MS

/**
 * Limite do passo de jogo (decisão da dona em 10/12/2026, que substitui o "100 ms estrito" de
 * 06/12; docs/qa/multiplayer/LIMITE-DO-PASSO-20261210.md). O trabalho medido é relógio de parede
 * dentro do worker, não CPU: uma pausa isolada do aparelho (GC, escalonamento) não derruba a sala.
 * - estouro: passo com trabalho acima de `kernelDeadlineMs` (100 ms, do Core, sem mudança);
 * - a sala cai com `ROOM_STEP_OVERRUN_LIMIT` estouros entre as últimas
 *   `ROOM_STEP_OVERRUN_WINDOW` medições de passo de jogo (janela por contagem, não por relógio);
 * - um passo acima de `ROOM_STEP_CEILING_MS` derruba na hora.
 * A sala online usa os mesmos valores (`multiplayer/.../watchdog.ts`, conferidos na paridade).
 */
export const ROOM_STEP_OVERRUN_LIMIT = 3
export const ROOM_STEP_OVERRUN_WINDOW = 20
export const ROOM_STEP_CEILING_MS = 1_000

export type RoomStepVerdict = 'within' | 'overrun' | 'repeated' | 'ceiling'

/** Juiz determinístico do trabalho medido de cada passo de jogo de uma sala. */
export function createRoomStepJudge() {
  let measured = 0
  const overruns: number[] = []
  return {
    judge(workMs: number): RoomStepVerdict {
      measured++
      while (overruns.length && (overruns[0] as number) <= measured - ROOM_STEP_OVERRUN_WINDOW)
        overruns.shift()
      if (workMs > ROOM_STEP_CEILING_MS) return 'ceiling'
      if (workMs <= MULTIPLAYER_LIMITS_V1.kernelDeadlineMs) return 'within'
      overruns.push(measured)
      return overruns.length >= ROOM_STEP_OVERRUN_LIMIT ? 'repeated' : 'overrun'
    },
    /** Estouros dentro da janela, para o diagnóstico. */
    get overruns() {
      return overruns.length
    },
  }
}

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
 * No passo de jogo, `limitMs` é `kernelDeadlineMs` quando os estouros se repetiram (`overruns`
 * conta os estouros na janela) e `ROOM_STEP_CEILING_MS` quando um passo só passou do teto.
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
  overruns: number | null
}
export interface RoomWorkerStopped {
  type: 'room-worker-stopped'
}

/**
 * Operações do kernel que preparam a sala (carregar as regras, abrir a previsão, tirar o checkpoint,
 * restaurar e descartar). O checkpoint (Etapa 6.5) é estado inteiro do solver, não passo de jogo:
 * não entra no juiz do passo. Ficam sob o prazo da preparação; todas as outras, inclusive um nome desconhecido,
 * são passos de jogo sob o juiz do passo (medição de 06/12/2026: os passos de jogo nunca
 * passaram de 35 ms em ~60 mil chamadas; o arranque custa 35 a 55 ms e chegou a 103 ms numa
 * máquina lenta). Documentado em docs/qa/multiplayer/RELOGIO-DA-SALA-LOCAL-20261206.md.
 */
export const ROOM_KERNEL_SETUP_OPERATIONS: ReadonlySet<string> = new Set([
  'sz_abi_check',
  'sz_init',
  'sz_prediction_init',
  'sz_checkpoint',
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
