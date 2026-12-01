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
