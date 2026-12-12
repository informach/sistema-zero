import { z } from 'zod'
import { AgeBandSchema } from '../age-bands'
import { LEARNING_DIFFICULTIES } from '../learning-difficulty'
import { GuideReferenceIdSchema } from '../pedagogical-planning'
export const PEDAGOGICAL_OBSERVATION_STATES = [
  'Ainda não observado',
  'Com modelo ou colaboração',
  'Com pista durante a tarefa',
  'Com autonomia nesta situação',
] as const
export const PEDAGOGICAL_SUPPORT_KINDS = {
  none: 'Nenhum apoio oferecido nesta situação',
  model: 'Modelo',
  collaboration: 'Colaboração',
  hint: 'Pista durante a tarefa',
  reading: 'Leitura',
  communication: 'Comunicação',
  device: 'Operação do aparelho',
  accessibility: 'Acessibilidade',
  planning: 'Organização da tarefa',
  other: 'Outro apoio descrito no registro',
} as const
export const PedagogicalSupportKindSchema = z.enum([
  'none',
  'model',
  'collaboration',
  'hint',
  'reading',
  'communication',
  'device',
  'accessibility',
  'planning',
  'other',
])
const note = z.string().trim().min(10).max(2000)
export const PedagogicalObservationSchema = z.strictObject({
  ageBand: AgeBandSchema,
  taskDifficulty: z.enum(LEARNING_DIFFICULTIES).nullable().optional(),
  tool: z.enum(['pensa', 'molda', 'studio', 'pinta']).nullable().optional(),
  supportKinds: z
    .array(PedagogicalSupportKindSchema)
    .max(10)
    .refine(
      (a) => new Set(a).size === a.length && (!a.includes('none') || a.length === 1),
      'Nenhum apoio não pode ser combinado com outros apoios.',
    )
    .optional(),
  guideEdition: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sourceSha256: z.string().regex(/^[a-f0-9]{64}$/),
  objectiveRef: GuideReferenceIdSchema,
  objective: note,
  observedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  state: z.enum(PEDAGOGICAL_OBSERVATION_STATES),
  situation: note,
  supports: note,
  action: note,
  nextStep: note,
  decisionBy: z.enum(['learner', 'shared', 'other']),
  operationBy: z.enum(['learner', 'shared', 'other']),
  evidenceId: z.string().uuid().nullable(),
  transfer: z
    .strictObject({
      priorObservationId: z.string().uuid(),
      changedSituation: note,
      observedAction: note,
    })
    .nullable(),
})
export const PedagogicalObservationSaveSchema = z
  .strictObject({
    id: z.string().uuid(),
    expectedRevision: z.number().int().min(0).max(2147483646),
    observation: PedagogicalObservationSchema,
    correctionReason: z.string().trim().max(2000),
  })
  .superRefine((v, ctx) => {
    if (v.expectedRevision > 0 && v.correctionReason.length < 10)
      ctx.addIssue({
        code: 'custom',
        path: ['correctionReason'],
        message: 'Explique a correção com pelo menos 10 caracteres.',
      })
  })
export const PedagogicalObservationRevisionSchema = z.strictObject({
  id: z.string().uuid(),
  revision: z.number().int().positive(),
  observation: PedagogicalObservationSchema,
  correctionReason: z.string(),
  createdBy: z.string().uuid(),
  createdByName: z.string().max(200).nullable().optional(),
  createdAt: z.string().datetime(),
  contentRevision: z.string().min(1),
  planningRevision: z.number().int().nonnegative(),
})
export const PedagogicalObservationHistorySchema = z.strictObject({
  history: z.array(PedagogicalObservationRevisionSchema).max(100),
  hasMore: z.boolean(),
})
export type PedagogicalObservationHistory = z.infer<typeof PedagogicalObservationHistorySchema>
export type PedagogicalObservation = z.infer<typeof PedagogicalObservationSchema>
export type PedagogicalObservationSave = z.infer<typeof PedagogicalObservationSaveSchema>
export type PedagogicalObservationRevision = z.infer<typeof PedagogicalObservationRevisionSchema>
/** Full latest revisions must be selected before filtering historical facts. */
export function currentPedagogicalObservations(rows: readonly PedagogicalObservationRevision[]) {
  const byId = new Map<string, PedagogicalObservationRevision>()
  for (const row of rows) {
    const old = byId.get(row.id)
    if (!old || old.revision < row.revision) byId.set(row.id, row)
  }
  return [...byId.values()]
}
