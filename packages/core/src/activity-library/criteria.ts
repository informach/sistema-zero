import { z } from 'zod'
import { ContentRefSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/** A resposta é conferida pela interação publicada da etapa, nunca pelo navegador. */
export const INTERACTIVE_CRITERION_RULE_REF = 'interactive-response-v1'

const criterionFields = {
  id: IdentityUuidSchema,
  statement: z.string().trim().min(1).max(4_000),
  verification: z.enum(['native_check', 'editorial_observation', 'interactive_check']),
  ruleRef: ContentRefSchema,
}
/** A required change is editorial intent, not a declaration that the baseline was evaluated. */
export const ActivityCriterionSchema = z
  .discriminatedUnion('scope', [
    z.strictObject({
      ...criterionFields,
      scope: z.literal('artifact'),
      requiresAuthorialChange: z.boolean(),
    }),
    z.strictObject({
      ...criterionFields,
      scope: z.literal('creator_action'),
      requiresAuthorialChange: z.literal(false),
    }),
  ])
  .readonly()
export type ActivityCriterion = z.infer<typeof ActivityCriterionSchema>

export const ActivityDraftCriterionSchema = z
  .strictObject({
    ...criterionFields,
    statement: z.string().trim().max(4_000),
    scope: z.enum(['artifact', 'creator_action']).nullable(),
    verification: criterionFields.verification.nullable(),
    ruleRef: criterionFields.ruleRef.nullable(),
    requiresAuthorialChange: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.scope === 'creator_action' && value.requiresAuthorialChange)
      ctx.addIssue({
        code: 'custom',
        path: ['requiresAuthorialChange'],
        message: 'Uma ação pendente não demonstra lacuna no projeto base.',
      })
  })
  .readonly()
