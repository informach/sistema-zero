import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type {
  PrepareSystemTeamBroadcast,
  SystemTeamBroadcastCancellation,
} from './system-team-broadcast'

const StateSchema = z.enum(['draft', 'confirmed', 'cancelled'])
export const SystemTeamBroadcastListCursorSchema = z.strictObject({
  createdAt: z.iso.datetime({ precision: 6 }),
  id: IdentityUuidSchema,
})
export const SystemTeamBroadcastListQuerySchema = z.strictObject({
  state: StateSchema.default('confirmed'),
  limit: z.number().int().min(1).max(100).default(50),
  before: SystemTeamBroadcastListCursorSchema.optional(),
})
export type SystemTeamBroadcastListQuery = z.input<typeof SystemTeamBroadcastListQuerySchema>
export type SystemTeamBroadcastListCursor = z.infer<typeof SystemTeamBroadcastListCursorSchema>
export const SystemTeamBroadcastRecipientsQuerySchema = z.strictObject({
  status: z.enum(['pending', 'delivered', 'cancelled']).optional(),
  limit: z.number().int().min(1).max(100).default(50),
  after: IdentityUuidSchema.optional(),
})
export type SystemTeamBroadcastRecipientsQuery = z.input<
  typeof SystemTeamBroadcastRecipientsQuerySchema
>
export type SystemTeamBroadcastCounts = {
  recipients: number
  pending: number
  delivered: number
  cancelled: number
  read: number
}
export interface SystemTeamBroadcastSummary extends SystemTeamBroadcastCounts {
  id: string
  authorId: string
  authorName: string | null
  title: string
  audience: PrepareSystemTeamBroadcast['audience']
  state: z.infer<typeof StateSchema>
  createdAt: string
  confirmedAt: string | null
  cancelledAt: string | null
  /** Factual UI hint. Every manage operation independently obtains its current authorization. */
  isAuthor: boolean
  preparation: { expectedRecipients: number | null; complete: boolean }
}
export interface SystemTeamBroadcastListPage {
  items: SystemTeamBroadcastSummary[]
  nextCursor: SystemTeamBroadcastListCursor | null
}
export interface SystemTeamBroadcastRecipientView {
  subject: { kind: 'learner_profile'; profileId: string }
  displayName: string
  conversationId: string
  status: 'pending' | 'delivered' | 'cancelled'
  cancellationReason: SystemTeamBroadcastCancellation | null
  read: boolean
}
export interface SystemTeamBroadcastDetail extends SystemTeamBroadcastSummary {
  body: string
  manifestHash: string
  items: SystemTeamBroadcastRecipientView[]
  matchingRecipients: number
  nextCursor: string | null
}
