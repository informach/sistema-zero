import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningSubjectSchema } from '@sistemazero/core/learning-identity'
import { z } from 'zod'

export const MarkSystemTeamConversationsReadSchema = z
  .strictObject({
    audience: z.enum(['kids', 'adult']),
    items: z
      .array(
        z.strictObject({
          subject: LearningSubjectSchema,
          conversationId: IdentityUuidSchema,
          throughSequence: z.number().int().min(0).max(2_147_483_647),
        }),
      )
      .min(1)
      .max(50),
  })
  .superRefine((value, ctx) => {
    if (new Set(value.items.map((item) => item.conversationId)).size !== value.items.length)
      ctx.addIssue({
        code: 'custom',
        path: ['items'],
        message: 'Selecione cada conversa apenas uma vez.',
      })
  })
export type MarkSystemTeamConversationsRead = z.infer<typeof MarkSystemTeamConversationsReadSchema>
export interface SystemTeamConversationsReadReceipt {
  conversations: Array<{ id: string; readSequence: number; changed: boolean }>
}
