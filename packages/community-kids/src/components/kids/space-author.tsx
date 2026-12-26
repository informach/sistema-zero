import type { HubReaction } from '@/lib/types'

export interface AuthorItem {
  isShowcase?: boolean
  authorDisplayName?: string | null
  authorId: string | null
  authorProfileId?: string | null
  authorAvatarUrl?: string | null
}

export function authorText(item: AuthorItem, viewerId: string): string {
  return item.authorId === viewerId ? 'Você' : item.authorDisplayName?.trim() || 'Colega'
}

export function toggleReaction(
  reactions: HubReaction[],
  emoji: string,
  mine: boolean,
): HubReaction[] {
  const index = reactions.findIndex((reaction) => reaction.emoji === emoji)
  const current = index < 0 ? undefined : reactions[index]
  if (mine) {
    if (!current) return reactions
    const count = current.count - 1
    if (count <= 0) return reactions.filter((_, reactionIndex) => reactionIndex !== index)
    return reactions.map((reaction, reactionIndex) =>
      reactionIndex === index ? { ...reaction, count, reactedByMe: false } : reaction,
    )
  }
  if (!current) return [...reactions, { emoji, count: 1, reactedByMe: true }]
  return reactions.map((reaction, reactionIndex) =>
    reactionIndex === index
      ? { ...reaction, count: reaction.count + 1, reactedByMe: true }
      : reaction,
  )
}
