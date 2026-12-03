import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/** Observação do revisor sobre um critério no projeto de partida e na solução de uma variante. */
export const CriterionObservationSchema = z.enum(['met', 'not_met', 'inconclusive'])
export const EditorialCriterionObservationSchema = z
  .strictObject({
    variantId: IdentityUuidSchema,
    criterionId: IdentityUuidSchema,
    baseline: CriterionObservationSchema,
    solution: CriterionObservationSchema,
    note: z.string().trim().max(2_000),
  })
  .readonly()
const observations = z
  .array(EditorialCriterionObservationSchema)
  .min(1)
  .max(24 * 40)
  .refine(
    (items) =>
      new Set(items.map((item) => `${item.variantId}:${item.criterionId}`)).size === items.length,
    { message: 'Critério observado duas vezes na mesma variante.' },
  )
  .readonly()
/**
 * Uma aprovação editorial vale só para a prévia daquele hash exato. O revisor é a sessão da
 * equipe (nunca um campo do corpo) e precisa ser diferente de quem escreveu o rascunho.
 */
export const RecordEditorialReviewCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    previewId: IdentityUuidSchema,
    contentSha256: Sha256Schema,
    decision: z.enum(['approved', 'changes_requested']),
    summary: z.string().trim().min(1).max(4_000),
    criteria: observations,
  })
  .readonly()
export const EditorialReviewViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    previewId: IdentityUuidSchema,
    contentSha256: Sha256Schema,
    reviewerId: IdentityUuidSchema,
    decision: z.enum(['approved', 'changes_requested']),
    summary: z.string(),
    criteria: observations,
    createdAt: InstantSchema,
  })
  .readonly()
export type CriterionObservation = z.infer<typeof CriterionObservationSchema>
export type EditorialCriterionObservation = z.infer<typeof EditorialCriterionObservationSchema>
export type RecordEditorialReviewCommand = z.infer<typeof RecordEditorialReviewCommandSchema>
export type EditorialReviewView = z.infer<typeof EditorialReviewViewSchema>
