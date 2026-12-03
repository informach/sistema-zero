import type { AwardXpEventInput } from '../ports/gamification-repository.port'
import { XP_VALUES } from './gamification'

export function clubeContributionEvents(input: {
  kind: 'thread' | 'comment'
  contentId: string
}): AwardXpEventInput[] {
  const isThread = input.kind === 'thread'
  return [
    {
      sourceType: isThread ? 'clube_thread' : 'clube_comment',
      sourceId: input.contentId,
      amount: isThread ? XP_VALUES.CLUBE_THREAD : XP_VALUES.CLUBE_COMMENT,
    },
  ]
}
export function muralCommentEvents(commentId: string): AwardXpEventInput[] {
  return [{ sourceType: 'mural_comment', sourceId: commentId, amount: 0 }]
}
