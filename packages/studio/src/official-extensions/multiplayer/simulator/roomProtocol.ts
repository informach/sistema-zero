import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import type {
  ConfirmationCloseReason,
  LocalActionRequest,
  LocalRoomConfig,
  LocalRoomParticipation,
  LocalRoomStats,
  NetworkProfile,
  PlayerSlot,
  PlayerViewState,
} from './types'

/**
 * Mensagens entre a página e o Worker da sala local. A página só recebe o que um painel de
 * teste pode mostrar: estatísticas, vistas resumidas e confirmações por destinatário para o anfitrião.
 * O frame autoritativo, checkpoints e a semente ficam dentro do Worker.
 */

export type RoomRequestBody =
  | { method: 'open'; config: LocalRoomConfig }
  | { method: 'join'; slot: number }
  | { method: 'leave'; slot: number; participation?: LocalRoomParticipation }
  | { method: 'start' | 'pause' | 'resume' | 'reset' | 'dispose' }
  | { method: 'step'; ticks: number }
  | { method: 'network'; profile: NetworkProfile; slot?: number }
  | {
      method: 'input'
      slot: number
      input: { action: string; values?: readonly number[] }
      participation?: LocalRoomParticipation
    }
  | {
      method: 'action'
      slot: number
      request: LocalActionRequest
      participation?: LocalRoomParticipation
    }
  | {
      method: 'confirmations-open' | 'confirmations-close'
      slot: number
      generation: number
      channelId: number
    }

export type RoomRequest = RoomRequestBody & { id: number }

/** O que o painel pode ver da sala depois de cada operação. */
export interface RoomSnapshot {
  stats: LocalRoomStats
  views: Partial<Record<PlayerSlot, PlayerViewState>>
}

export type RoomConfirmationPacket =
  | {
      kind: 'state'
      slot: PlayerSlot
      generation: number
      channelId: number
      snapshot: ConfirmedSnapshot
    }
  | {
      kind: 'closed'
      slot: PlayerSlot
      generation: number
      channelId: number
      reason: ConfirmationCloseReason
    }

export type RoomResponse = {
  confirmations?: readonly RoomConfirmationPacket[]
  /** Trusted calculator duration; removed by the supervisor before forwarding to the page. */
  calculationMs?: number
} & (
  | { id: number; ok: true; value?: string; snapshot: RoomSnapshot | null }
  | {
      id: number
      ok: false
      error: { code: string; message: string }
      snapshot: RoomSnapshot | null
    }
)
