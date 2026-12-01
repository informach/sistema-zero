import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

const limit = z.number().int().min(1).max(200)
export const ConversationHistoryQuerySchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('start'), limit }),
  z
    .strictObject({
      kind: z.literal('continue'),
      upperBound: IdentityUuidSchema,
      cursor: IdentityUuidSchema.nullable(),
      limit,
    })
    .superRefine((value, ctx) => {
      if (value.cursor && value.cursor > value.upperBound)
        ctx.addIssue({ code: 'custom', message: 'Cursor fora do limite capturado.' })
    }),
])
export type ConversationHistoryQuery = z.infer<typeof ConversationHistoryQuerySchema>

export const CaptureConversationHistorySchema = z.strictObject({
  id: IdentityUuidSchema,
  after: IdentityUuidSchema.nullable(),
  limit,
  reason: z.string().trim().min(5).max(1000),
})
export type CaptureConversationHistory = z.infer<typeof CaptureConversationHistorySchema>

export interface ConversationHistoryPlan {
  id: string
  sourceVersion: 'teacher-conversations-v1'
  after: string | null
  upperBound: string | null
  sourceHash: string
  capturedBy: string
  createdAt: string
  candidates: ConversationHistoryCandidate[]
}

/** Read-only source reference, never a learner classification, attendance grant or frozen cohort. */
export interface ConversationHistoryCandidate {
  id: string
  subjectId: string
  historicalAccountId: string | null
  audience: 'kids' | 'adult'
  sourceHash: string
  messageCount: number
  staffReadCount: number
}
export interface ConversationHistoryPage {
  sourceVersion: 'teacher-conversations-v1'
  upperBound: string | null
  cursor: string | null
  done: boolean
  candidates: ConversationHistoryCandidate[]
}
