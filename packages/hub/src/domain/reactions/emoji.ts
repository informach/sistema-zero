import { CREATOR_CLUB_SLUGS, isAdultForumReaction } from '@sistemazero/core/creations'
import type { Audience } from '../space/space'

/**
 * Lista curada de emojis liberados para CRIANÇAS (vitrine kids). Reagir é livre
 * (sem moderação), mas a expressão é limitada a um conjunto seguro. Adultos podem
 * reagir com qualquer emoji curto (a validação de "ser emoji de verdade" fica no
 * front; aqui limitamos só o tamanho para não virar texto).
 */
export const KIDS_EMOJI_ALLOWLIST = [
  '👍',
  '❤️',
  '😂',
  '😮',
  '😢',
  '👏',
  '🎉',
  '🔥',
  '⭐',
  '🤩',
  '🙌',
  '✅',
] as const

const MAX_EMOJI_LEN = 16

/**
 * O fórum adulto (a Comunidade do Família, lote 5 de 16/12/2026) só tem as reações curadas do
 * core (`ADULT_FORUM_REACTIONS`), em tópicos e comentários. O Mural adulto segue com emoji.
 */
export function isAdultForumSpace(spaceSlug: string | undefined): boolean {
  return spaceSlug === CREATOR_CLUB_SLUGS.adult
}

export function isAllowedEmoji(emoji: string, audience: Audience, spaceSlug?: string): boolean {
  const e = emoji.trim()
  if (e.length === 0 || e.length > MAX_EMOJI_LEN) return false
  if (audience === 'kids') return (KIDS_EMOJI_ALLOWLIST as readonly string[]).includes(e)
  if (isAdultForumSpace(spaceSlug)) return isAdultForumReaction(e)
  return true
}

/**
 * Na leitura do fórum adulto, só as reações curadas voltam (as antigas ficam no banco e não
 * aparecem). Nos outros espaços o resumo vai inteiro.
 */
export function readableReactions<T extends { emoji: string }>(
  spaceSlug: string,
  summary: Map<string, T[]>,
): Map<string, T[]> {
  if (!isAdultForumSpace(spaceSlug)) return summary
  const curated = new Map<string, T[]>()
  for (const [id, items] of summary)
    curated.set(
      id,
      items.filter((item) => isAdultForumReaction(item.emoji)),
    )
  return curated
}
