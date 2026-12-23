import { MULTIPLAYER_LIMITS_V1 } from './limits'

/**
 * Reações prontas da sala (MP-45, aprovadas em 23/12/2026). A conversa na sala é SÓ com estas seis:
 * não há texto livre, voz nem câmera. Cada pessoa manda no máximo uma a cada 2 segundos (o limite
 * vale no servidor da sala) e a sala repassa a reação aos outros jogadores com o número do lugar,
 * nunca com nome ou perfil. Quem desliga "Mostrar as reações dos outros" deixa de ver só para si.
 *
 * Sem dependências: serve ao serviço de salas, ao cliente da sala e às telas.
 */
export const ROOM_REACTIONS = ['boa', 'haha', 'uau', 'valeu', 'de-novo', 'espera'] as const
export type RoomReaction = (typeof ROOM_REACTIONS)[number]

/** O texto de cada reação, na ordem da tela. */
export const ROOM_REACTION_TEXT: Readonly<Record<RoomReaction, string>> = Object.freeze({
  boa: 'Boa!',
  haha: 'Haha!',
  uau: 'Uau!',
  valeu: 'Valeu!',
  'de-novo': 'De novo?',
  espera: 'Espera!',
})

/** Uma reação a cada 2 segundos por pessoa (o contrato de limites v1). */
export const ROOM_REACTION_INTERVAL_MS = MULTIPLAYER_LIMITS_V1.reactionIntervalMs
/** Quanto tempo a reação fica ao lado do jogador na tela. */
export const ROOM_REACTION_SHOW_MS = 3_000

/** O pedido de quem reage (`mp.react`): só o id da reação. */
export interface RoomReactionRequest {
  readonly reaction: RoomReaction
}

/** O repasse da sala a cada jogador (`mp.reaction`): o lugar de quem reagiu e a reação. */
export interface RoomReactionEvent {
  readonly slot: 1 | 2 | 3 | 4
  readonly reaction: RoomReaction
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function onlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(value)
  return own.length === keys.length && own.every((key) => keys.includes(key))
}

export function isRoomReaction(value: unknown): value is RoomReaction {
  return typeof value === 'string' && (ROOM_REACTIONS as readonly string[]).includes(value)
}

export function parseRoomReactionRequest(value: unknown): RoomReactionRequest | null {
  if (!isRecord(value) || !onlyKeys(value, ['reaction']) || !isRoomReaction(value.reaction))
    return null
  return { reaction: value.reaction }
}

export function parseRoomReactionEvent(value: unknown): RoomReactionEvent | null {
  if (!isRecord(value) || !onlyKeys(value, ['slot', 'reaction'])) return null
  const { slot, reaction } = value
  if (slot !== 1 && slot !== 2 && slot !== 3 && slot !== 4) return null
  if (!isRoomReaction(reaction)) return null
  return { slot, reaction }
}

/**
 * A pessoa pode reagir agora? `last` é o instante da última reação ACEITA dela (ou `null`). Um
 * relógio que andou para trás não abre brecha: espera passar o intervalo depois da última.
 */
export function reactionAllowedAt(last: number | null, now: number): boolean {
  return last === null || now - last >= ROOM_REACTION_INTERVAL_MS
}
