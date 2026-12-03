import type { AwardXpEventInput } from '../ports/gamification-repository.port'
import { avatarPartSourceId, roomItemSourceId } from './source-id'

/** Mesmo marco idempotente da loja: sem XP ou moedas por comprar cosmético. */
export function roomItemBuyEvents(itemId: string): AwardXpEventInput[] {
  return [{ sourceType: 'room_item_buy', sourceId: roomItemSourceId(itemId), amount: 0 }]
}
export function avatarPartBuyEvents(partId: string): AwardXpEventInput[] {
  return [{ sourceType: 'avatar_part_buy', sourceId: avatarPartSourceId(partId), amount: 0 }]
}
