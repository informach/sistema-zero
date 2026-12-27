// O mapa só precisa dos simulados disponíveis. As regras de avaliação e
// treinamento ficam no módulo completo de aprendizagem.
import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

const count = z.number().int().min(0)
export const AssessmentNoveltySchema = z.enum(['fresh', 'mixed', 'practice'])
export type AssessmentNovelty = z.infer<typeof AssessmentNoveltySchema>
export const ActivityAssessmentModeSchema = z.enum(['diagnostic', 'exam', 'assessment'])
export type ActivityAssessmentMode = z.infer<typeof ActivityAssessmentModeSchema>
export const ActivityAssessmentCandidateSchema = z.strictObject({
  activityId: IdentityUuidSchema,
  revisionId: IdentityUuidSchema,
  variantId: IdentityUuidSchema,
  libraryId: IdentityUuidSchema,
  title: z.string().max(300),
  mode: ActivityAssessmentModeSchema,
  items: count,
  skillCount: count,
  estimatedMinutes: count,
  novelty: AssessmentNoveltySchema,
})
export type ActivityAssessmentCandidate = z.infer<typeof ActivityAssessmentCandidateSchema>
export const ActivityAssessmentCandidatesSchema = z
  .strictObject({
    items: z.array(ActivityAssessmentCandidateSchema).max(50),
    next: IdentityUuidSchema.nullable(),
  })
  .refine(
    (page) =>
      new Set(page.items.map((item) => item.activityId)).size === page.items.length &&
      (page.next === null || page.next === page.items.at(-1)?.activityId),
    'A continuação deve pertencer ao último item desta página.',
  )
