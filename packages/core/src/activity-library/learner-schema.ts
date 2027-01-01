import { z } from 'zod'
import { AgeBandSchema } from '../age-bands'
import { IdentityUuidSchema } from '../identity'
import { LearnerPedagogicalClassificationsSchema } from '../learning-difficulty'
import {
  ActivityModalitySchema,
  stepFields as step,
  variantFields as variant,
} from './content-shape'
import { ActivityProjectRefSchema } from './materials'
import { ActivityLevelRangeSchema } from './record'
import { ActivityVariantStudioSchema } from './studio-config'
/** A mesma lista de campos públicos para o player e para as práticas do computador. */
export function learnerContentFor<T extends z.ZodType>(workspace: T) {
  return z
    .strictObject({
      title: z.string().trim().min(1).max(160),
      variantId: IdentityUuidSchema,
      variantTitle: variant.title,
      modality: ActivityModalitySchema.optional(),
      interactionPolicy: variant.interactionPolicy,
      assessmentSubject: z.literal('computacao').optional(),
      devices: variant.devices,
      format: variant.format,
      estimatedMinutes: variant.estimatedMinutes,
      /** Referência curricular histórica, mantida para clientes anteriores; não é dificuldade. */
      levels: ActivityLevelRangeSchema.nullable(),
      /** A faixa de referência do conteúdo; não descreve a faixa ou a capacidade da pessoa. */
      ageBand: AgeBandSchema.nullable().optional(),
      pedagogicalClassifications: LearnerPedagogicalClassificationsSchema.optional(),
      startingInstructions: z.string().trim().min(1).max(4_000),
      objectives: z
        .array(
          z
            .strictObject({
              id: IdentityUuidSchema,
              observableResult: z.string().trim().min(1).max(4_000),
            })
            .readonly(),
        )
        .min(1)
        .max(20)
        .readonly(),
      criteria: z
        .array(
          z
            .strictObject({
              id: IdentityUuidSchema,
              statement: z.string().trim().min(1).max(4_000),
            })
            .readonly(),
        )
        .min(1)
        .max(40)
        .readonly(),
      baseline: ActivityProjectRefSchema.nullable(),
      /** O Estúdio da variante (paleta, extensões, montador); ausente = o Estúdio de sempre. */
      studio: ActivityVariantStudioSchema.optional(),
      steps: z
        .array(
          z
            .strictObject({
              id: step.id,
              title: step.title,
              learnerDocument: step.learnerDocument,
              workspace,
              criterionIds: step.criterionIds,
              assets: step.assets,
            })
            .readonly(),
        )
        .min(1)
        .max(64)
        .readonly(),
    })
    .readonly()
}
