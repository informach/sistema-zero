import type {
  LocalActionRequest,
  LocalRoomConfig,
  LocalRoomStats,
  NetworkProfile,
  PlayerSlot,
  PlayerViewState,
} from './types'

/**
 * Mensagens entre a página e o Worker da sala local. A página só recebe o que um painel de
 * teste pode mostrar: as estatísticas da sala e a visão de cada vaga (`PlayerViewState`).
 * O frame autoritativo, checkpoints e a semente ficam dentro do Worker.
 */

export type RoomRequestBody =
  | { method: 'open'; config: LocalRoomConfig }
  | { method: 'join' | 'leave'; slot: number }
  | { method: 'start' | 'pause' | 'resume' | 'reset' | 'dispose' }
  | { method: 'step'; ticks: number }
  | { method: 'network'; profile: NetworkProfile; slot?: number }
  | { method: 'input'; slot: number; input: { action: string; values?: readonly number[] } }
  | { method: 'action'; slot: number; request: LocalActionRequest }

export type RoomRequest = RoomRequestBody & { id: number }

/** O que o painel pode ver da sala depois de cada operação. */
export interface RoomSnapshot {
  stats: LocalRoomStats
  views: Partial<Record<PlayerSlot, PlayerViewState>>
}

export type RoomResponse =
  | { id: number; ok: true; value?: string; snapshot: RoomSnapshot | null }
  | {
      id: number
      ok: false
      error: { code: string; message: string }
      snapshot: RoomSnapshot | null
    }
