/** Dificuldade editorial dentro de uma faixa e de um tema; nunca nível da pessoa ou acesso. */
import { z } from 'zod'
import { type AgeBand, AgeBandSchema } from '../age-bands'
import { GuidePlanningSchema } from '../pedagogical-planning'

export const LEARNING_DIFFICULTIES = ['basic', 'intermediate', 'advanced'] as const
export const LearningDifficultySchema = z.enum(LEARNING_DIFFICULTIES)
export type LearningDifficulty = z.infer<typeof LearningDifficultySchema>
export const LEARNING_DIFFICULTY_LABELS: Readonly<Record<LearningDifficulty, string>> = {
  basic: 'Básico',
  intermediate: 'Intermediário',
  advanced: 'Avançado',
}

/** Um curso pode começar em um nível e trabalhar até outro, sempre na mesma faixa. */
export const LearningDifficultyRangeSchema = z
  .strictObject({ from: LearningDifficultySchema, to: LearningDifficultySchema })
  .refine(
    (range) => LEARNING_DIFFICULTIES.indexOf(range.from) <= LEARNING_DIFFICULTIES.indexOf(range.to),
    { path: ['to'], message: 'A dificuldade final não pode vir antes da inicial.' },
  )
  .readonly()
export type LearningDifficultyRange = z.infer<typeof LearningDifficultyRangeSchema>

const supports = z.array(z.string().trim().min(1).max(300)).max(12).readonly()
export const PedagogicalClassificationSchema = z
  .strictObject({
    ageBand: AgeBandSchema,
    topic: z.string().trim().min(2).max(120),
    difficulty: LearningDifficultyRangeSchema,
    /** Revisão editorial; não atesta validação no uso, domínio, aprovação ou publicação. */
    status: z.enum(['proposed', 'reviewed']),
    rationale: z.string().trim().min(10).max(2_000),
    objective: z.string().trim().min(10).max(1_000),
    prerequisites: supports,
    supports,
    rubricVersion: z.literal(1),
    guidePlanning: GuidePlanningSchema.optional(),
  })
  .readonly()
export type PedagogicalClassification = z.infer<typeof PedagogicalClassificationSchema>

/** Ausente/vazio significa pendente. Não acrescentar defaults a revisões históricas. */
export const PedagogicalClassificationsSchema = z
  .array(PedagogicalClassificationSchema)
  .max(35)
  .refine(
    (entries) =>
      new Set(entries.map((entry) => `${entry.ageBand}:${entry.topic.toLocaleLowerCase('pt-BR')}`))
        .size === entries.length,
    'Cada tema aparece uma vez por faixa.',
  )
  .readonly()
export type PedagogicalClassifications = z.infer<typeof PedagogicalClassificationsSchema>

/** A justificativa da curadoria pode conter soluções; nunca vai no DTO de quem aprende. */
export const LearnerPedagogicalClassificationSchema = PedagogicalClassificationSchema.unwrap()
  .omit({ rationale: true, guidePlanning: true })
  .extend({ status: z.literal('reviewed') })
  .readonly()
export type LearnerPedagogicalClassification = z.infer<
  typeof LearnerPedagogicalClassificationSchema
>
export const LearnerPedagogicalClassificationsSchema = z
  .array(LearnerPedagogicalClassificationSchema)
  .max(35)
  .readonly()

export function learningDifficultyLabel(range: LearningDifficultyRange): string {
  return range.from === range.to
    ? LEARNING_DIFFICULTY_LABELS[range.from]
    : `${LEARNING_DIFFICULTY_LABELS[range.from]} a ${LEARNING_DIFFICULTY_LABELS[range.to].toLocaleLowerCase('pt-BR')}`
}

/** Sem uma faixa explícita, não se escolhe classificação nem se inventa equivalência. */
export function reviewedClassificationsForBand<
  T extends Pick<PedagogicalClassification, 'ageBand' | 'status'>,
>(entries: readonly T[] | undefined, band: AgeBand | null): readonly T[] {
  return band === null
    ? []
    : (entries ?? []).filter((entry) => entry.ageBand === band && entry.status === 'reviewed')
}

export function toLearnerPedagogicalClassifications(
  entries: readonly PedagogicalClassification[] | undefined,
  band: AgeBand | null,
): readonly LearnerPedagogicalClassification[] {
  return reviewedClassificationsForBand(entries, band).map(
    ({ rationale: _rationale, guidePlanning: _planning, ...entry }) =>
      LearnerPedagogicalClassificationSchema.parse(entry),
  )
}

export const COURSE_PEDAGOGICAL_CLASSIFICATIONS_KEY = 'pedagogicalClassifications'

/** Contrato inválido/futuro fica pendente, sem usar o nível global legado como substituto. */
export function coursePedagogicalClassifications(
  metadata: Readonly<Record<string, unknown>> | null | undefined,
): PedagogicalClassifications {
  const parsed = PedagogicalClassificationsSchema.safeParse(
    metadata?.[COURSE_PEDAGOGICAL_CLASSIFICATIONS_KEY],
  )
  return parsed.success ? parsed.data : []
}

/** Marcações de faixa pertencem ao destino: um clone ou sincronização não as herda. */
export function withoutCoursePedagogicalClassifications(
  metadata: Readonly<Record<string, unknown>> | null | undefined,
): Record<string, unknown> | null {
  if (!metadata) return null
  const { [COURSE_PEDAGOGICAL_CLASSIFICATIONS_KEY]: _classifications, ...rest } = metadata
  return Object.keys(rest).length > 0 ? rest : null
}

/** O formulário geral nunca grava/apaga a chave que pertence à autoria por faixa. */
export function preserveCoursePedagogicalClassifications(
  incoming: Readonly<Record<string, unknown>> | null | undefined,
  current: Readonly<Record<string, unknown>> | null | undefined,
): Record<string, unknown> | null {
  const next = withoutCoursePedagogicalClassifications(incoming)
  return current && Object.hasOwn(current, COURSE_PEDAGOGICAL_CLASSIFICATIONS_KEY)
    ? {
        ...next,
        [COURSE_PEDAGOGICAL_CLASSIFICATIONS_KEY]: current[COURSE_PEDAGOGICAL_CLASSIFICATIONS_KEY],
      }
    : next
}
