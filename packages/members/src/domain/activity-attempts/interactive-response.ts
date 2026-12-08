import {
  ActivityInteractionReviewSchema,
  ActivityInteractionStateSchema,
} from '@sistemazero/core/activity-interactions'
import { z } from 'zod'

/**
 * Resposta observável de uma etapa interativa, sem gabarito nem inferência sobre o estudante.
 * O resultado e a ajuda ficam nas colunas da evidência; o conteúdo desta coluna é versionado.
 */
export const ActivityInteractionPayloadSchema = z
  .strictObject({
    version: z.literal(1),
    state: ActivityInteractionStateSchema,
    feedback: z.string().max(4000),
    summary: z.string().max(4000),
    submitted: z.boolean().optional(),
    review: ActivityInteractionReviewSchema.optional(),
  })
  .readonly()

export type ActivityInteractionPayload = z.infer<typeof ActivityInteractionPayloadSchema>

export const ACTIVITY_INTERACTION_EVALUATOR_RELEASE = 'activity-interactions-v2'
