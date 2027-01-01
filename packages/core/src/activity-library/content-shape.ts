import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { ActivityInteractionPolicySchema } from './learning'
import {
  ActivityAssetRefSchema,
  ActivityDeviceSchema,
  ActivityFormatSchema,
  ActivityProjectRefSchema,
  ActivityToolSchema,
  LearnerDocumentRefSchema,
} from './materials'
export const title = z.string().trim().min(1).max(160)
/** Frases do Contar: poucas e curtas (a criança lê cada uma num cartão). */
export const ACTIVITY_REFLECTION_STATEMENTS_MAX = 6
export const ACTIVITY_REFLECTION_STATEMENT_MAX = 160
/** Ausente nas revisões anteriores: equivale a projeto sem mudar o JSON publicado. */
export const ActivityModalitySchema = z.enum(['project', 'interactive'])

export const variantFields = {
  title,
  interactionPolicy: ActivityInteractionPolicySchema.optional(),
  devices: z
    .array(ActivityDeviceSchema)
    .min(1)
    .max(3)
    .refine((values) => new Set(values).size === values.length)
    .readonly(),
  format: ActivityFormatSchema,
  estimatedMinutes: z.number().int().min(1).max(240),
}
export const stepFields = {
  id: IdentityUuidSchema,
  title,
  learnerDocument: LearnerDocumentRefSchema.nullable(),
  criterionIds: z
    .array(IdentityUuidSchema)
    .max(40)
    .refine((ids) => new Set(ids).size === ids.length)
    .readonly(),
  assets: z.array(ActivityAssetRefSchema).max(100).readonly(),
}

// A publicação usa a interação editorial. A leitura fornece somente a versão do aluno.
export function workspaceFor<T extends z.ZodType>(interaction: T) {
  return z
    .discriminatedUnion('kind', [
      z.strictObject({
        kind: z.literal('project'),
        tool: ActivityToolSchema,
        start: z
          .discriminatedUnion('kind', [
            z.strictObject({ kind: z.literal('material'), project: ActivityProjectRefSchema }),
            z.strictObject({ kind: z.literal('previous_step'), stepId: IdentityUuidSchema }),
          ])
          .readonly(),
        importFromSteps: z
          .array(IdentityUuidSchema)
          .max(12)
          .refine((ids) => new Set(ids).size === ids.length)
          .readonly(),
      }),
      z.strictObject({ kind: z.literal('playtest'), projectStepId: IdentityUuidSchema }),
      z.strictObject({
        kind: z.literal('interactive'),
        interaction,
      }),
      z.strictObject({
        kind: z.literal('reflection'),
        /**
         * Frases de autoria que a criança pode escolher no Contar ("Escolha o que vale para você"),
         * além das próprias palavras. Ausente = só o texto livre.
         */
        statements: z
          .array(z.string().trim().min(1).max(ACTIVITY_REFLECTION_STATEMENT_MAX))
          .min(1)
          .max(ACTIVITY_REFLECTION_STATEMENTS_MAX)
          .refine((items) => new Set(items).size === items.length)
          .readonly()
          .optional(),
      }),
    ])
    .readonly()
}
