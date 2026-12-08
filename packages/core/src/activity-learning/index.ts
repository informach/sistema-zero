import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/** These observations describe tasks, never a clinical diagnosis or a mastery certification. */
export const ACTIVITY_LEARNING_NOTICE =
  'Participar, concluir e acertar são registros diferentes. Este acompanhamento mostra o que foi observado nas atividades; não certifica domínio nem faz diagnóstico clínico.'

export const AssessmentNoveltySchema = z.enum(['fresh', 'mixed', 'practice'])
export type AssessmentNovelty = z.infer<typeof AssessmentNoveltySchema>
export const ActivityAssessmentModeSchema = z.enum(['diagnostic', 'exam', 'assessment'])
export type ActivityAssessmentMode = z.infer<typeof ActivityAssessmentModeSchema>

/** Semantic families, not household identities. Opening an attempt counts as exposure. */
export function activityAssessmentNovelty(
  familyKeys: readonly string[],
  exposed: ReadonlySet<string>,
): AssessmentNovelty {
  const unique = [...new Set(familyKeys)]
  if (!unique.length) return 'practice'
  const familiar = unique.filter((key) => exposed.has(key)).length
  return familiar === 0 ? 'fresh' : familiar === unique.length ? 'practice' : 'mixed'
}

export function activityAssessmentMode(sourceKey: string): ActivityAssessmentMode {
  if (sourceKey.startsWith('bank:diagnostic:')) return 'diagnostic'
  if (sourceKey.startsWith('bank:exam:')) return 'exam'
  return 'assessment'
}

const count = z.number().int().min(0)
const key = z.string().min(1).max(200)
export const ActivitySkillObservationSchema = z.strictObject({
  sourceNamespace: key,
  skillKey: key,
  label: z.string().min(1).max(200),
  startedAttempts: count,
  completedAttempts: count,
  answeredItems: count,
  submittedResponses: count,
  supportedResponses: count,
  accessSupportedResponses: count,
  openedHints: count,
  recordedExplanations: count,
  independentItems: count,
  independentFamilies: count,
  independentDays: count,
  assessmentItems: count,
  correctAssessmentItems: count,
  observation: z.enum(['participation', 'first_independent_answers', 'varied_practice']),
  mastery: z.literal('not_inferred'),
  lastActivityAt: z.iso.datetime().nullable(),
})
export type ActivitySkillObservation = z.infer<typeof ActivitySkillObservationSchema>

export const ActivityAssessmentHistoryItemSchema = z
  .strictObject({
    attemptId: IdentityUuidSchema,
    activityId: IdentityUuidSchema,
    revisionId: IdentityUuidSchema,
    revisionNumber: z.number().int().positive(),
    libraryId: IdentityUuidSchema,
    title: z.string().max(300),
    mode: ActivityAssessmentModeSchema,
    state: z.string().max(60),
    startedAt: z.iso.datetime(),
    completedAt: z.iso.datetime().nullable(),
    novelty: AssessmentNoveltySchema,
    items: count,
    submittedItems: count,
    /** null is withholding, never zero answers correct. */
    correctItems: count.nullable(),
    recordedExplanations: count.nullable(),
    withSupport: z.boolean(),
    withAccessSupport: z.boolean(),
    openedHints: count,
  })
  .refine(
    (value) =>
      value.state === 'completed' ||
      (value.correctItems === null && value.recordedExplanations === null),
    'O resultado só é apresentado depois de encerrar a avaliação.',
  )
export type ActivityAssessmentHistoryItem = z.infer<typeof ActivityAssessmentHistoryItemSchema>

export const ActivityLearningQuerySchema = z
  .strictObject({
    before: z.iso.datetime().optional(),
    beforeId: IdentityUuidSchema.optional(),
  })
  .refine((value) => Boolean(value.before) === Boolean(value.beforeId))
export type ActivityLearningQuery = z.infer<typeof ActivityLearningQuerySchema>

export const ActivityLearningReportSchema = z.strictObject({
  generatedAt: z.iso.datetime(),
  notice: z.literal(ACTIVITY_LEARNING_NOTICE),
  skills: z.array(ActivitySkillObservationSchema).max(1000),
  assessments: z.strictObject({
    items: z.array(ActivityAssessmentHistoryItemSchema).max(20),
    next: z.strictObject({ before: z.iso.datetime(), beforeId: IdentityUuidSchema }).nullable(),
  }),
})
export type ActivityLearningReport = z.infer<typeof ActivityLearningReportSchema>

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

export const ActivityAssessmentCandidatesQuerySchema = z.strictObject({
  libraryId: IdentityUuidSchema,
  after: IdentityUuidSchema.optional(),
})
export type ActivityAssessmentCandidatesQuery = z.infer<
  typeof ActivityAssessmentCandidatesQuerySchema
>

export const ASSESSMENT_NOVELTY_TEXT: Record<AssessmentNovelty, string> = {
  fresh: 'Famílias de problemas ainda não vistas neste histórico.',
  mixed: 'Há famílias de problemas novas e outras já vistas. A comparação exige esse cuidado.',
  practice:
    'As famílias de problemas já foram vistas. Esta passagem vale como prática, sem ser apresentada como avaliação inédita.',
}

/** One first submitted observation per semantic item; query counters retain all participation. */
export interface ActivityItemObservationFact {
  readonly sourceNamespace: string
  readonly skillKey: string
  readonly sourceItemId: string
  readonly problemFamilyKey: string
  readonly purpose: string
  readonly firstResult: 'passed' | 'not_yet' | 'recorded'
  readonly firstWithSupport: boolean
  readonly firstAt: string
  readonly firstMode: 'practice' | ActivityAssessmentMode
  readonly responses: number
  readonly supportedResponses: number
  readonly accessSupportedResponses?: number
  readonly openedHints?: number
  readonly recordedResponses: number
  readonly lastAt: string
}
export interface ActivitySkillAttemptFact {
  readonly sourceNamespace: string
  readonly skillKey: string
  readonly startedAttempts: number
  readonly completedAttempts: number
}

/** The first response is decisive for novelty: retrying an item cannot mint independent evidence. */
export function activitySkillObservations(
  facts: readonly ActivityItemObservationFact[],
  attempts: readonly ActivitySkillAttemptFact[],
  label: (namespace: string, skill: string) => string = (_namespace, skill) => skill,
): ActivitySkillObservation[] {
  const groups = new Map<
    string,
    {
      value: ActivitySkillObservation
      items: Set<string>
      families: Set<string>
      days: Set<string>
    }
  >()
  const group = (namespace: string, skill: string) => {
    const id = JSON.stringify([namespace, skill])
    let found = groups.get(id)
    if (!found) {
      found = {
        value: {
          sourceNamespace: namespace,
          skillKey: skill,
          label: label(namespace, skill),
          startedAttempts: 0,
          completedAttempts: 0,
          answeredItems: 0,
          submittedResponses: 0,
          supportedResponses: 0,
          accessSupportedResponses: 0,
          openedHints: 0,
          recordedExplanations: 0,
          independentItems: 0,
          independentFamilies: 0,
          independentDays: 0,
          assessmentItems: 0,
          correctAssessmentItems: 0,
          observation: 'participation',
          mastery: 'not_inferred',
          lastActivityAt: null,
        },
        items: new Set(),
        families: new Set(),
        days: new Set(),
      }
      groups.set(id, found)
    }
    return found
  }
  for (const attempt of attempts) {
    const { value } = group(attempt.sourceNamespace, attempt.skillKey)
    value.startedAttempts = attempt.startedAttempts
    value.completedAttempts = attempt.completedAttempts
  }
  for (const fact of facts) {
    const entry = group(fact.sourceNamespace, fact.skillKey)
    // Duplicated database/adaptor facts cannot inflate independent evidence.
    if (entry.items.has(fact.sourceItemId)) continue
    entry.items.add(fact.sourceItemId)
    const value = entry.value
    value.answeredItems++
    value.submittedResponses += fact.responses
    value.supportedResponses += fact.supportedResponses
    value.accessSupportedResponses += fact.accessSupportedResponses ?? 0
    value.openedHints += fact.openedHints ?? 0
    value.recordedExplanations += fact.recordedResponses
    if (value.lastActivityAt === null || fact.lastAt > value.lastActivityAt)
      value.lastActivityAt = fact.lastAt
    if (fact.firstMode !== 'practice') {
      value.assessmentItems++
      if (fact.firstResult === 'passed') value.correctAssessmentItems++
      continue
    }
    if (
      fact.purpose !== 'independent-practice' ||
      fact.firstWithSupport ||
      fact.firstResult !== 'passed'
    )
      continue
    value.independentItems++
    entry.families.add(fact.problemFamilyKey)
    entry.days.add(
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date(fact.firstAt)),
    )
  }
  return [...groups.values()]
    .map(({ value, families, days }) =>
      ActivitySkillObservationSchema.parse({
        ...value,
        independentFamilies: families.size,
        independentDays: days.size,
        observation:
          families.size >= 3 && days.size >= 2
            ? 'varied_practice'
            : value.independentItems > 0
              ? 'first_independent_answers'
              : 'participation',
      }),
    )
    .sort(
      (a, b) =>
        a.label.localeCompare(b.label, 'pt-BR') ||
        a.sourceNamespace.localeCompare(b.sourceNamespace),
    )
}

export {
  MISSAO_SABER_SKILL_LABELS,
  MISSAO_SABER_SKILL_NAMESPACE,
  missaoSaberSkillLabel,
} from './skill-labels'
