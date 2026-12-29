import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { z } from 'zod'
import type { ConversationSourceState } from '../conversations/conversation-source-control'

export const ConversationHistoryAdminIndexQuerySchema = z.strictObject({
  afterId: IdentityUuidSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
export type ConversationHistoryAdminIndexQuery = z.infer<
  typeof ConversationHistoryAdminIndexQuerySchema
>
export interface ConversationHistoryAdminIndex {
  source: ConversationSourceState
  plans: {
    id: string
    after: string | null
    upperBound: string | null
    sourceHash: string
    itemCount: number
    createdAt: string
  }[]
  nextCursor: string | null
}
export interface ConversationHistoryAdminIndexReader {
  read(
    authority: ResolvedStaffConversationAuthorization,
    query: ConversationHistoryAdminIndexQuery,
  ): Promise<ConversationHistoryAdminIndex>
}
