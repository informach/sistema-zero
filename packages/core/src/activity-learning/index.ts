import { z } from 'zod'
import { EXPLORADOR_BASICO_STOPS } from '../activity-games/explorador-basico'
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

const assessmentHistoryShape = {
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
}
const resultOnlyWhenCompleted = (value: {
  state: string
  correctItems: number | null
  recordedExplanations: number | null
}) =>
  value.state === 'completed' ||
  (value.correctItems === null && value.recordedExplanations === null)
const RESULT_ONLY_WHEN_COMPLETED = 'O resultado só é apresentado depois de encerrar a avaliação.'

export const ActivityAssessmentHistoryItemSchema = z
  .strictObject(assessmentHistoryShape)
  .refine(resultOnlyWhenCompleted, RESULT_ONLY_WHEN_COMPLETED)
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

/**
 * O relatório de uma avaliação ENCERRADA, só para o responsável autorizado (nunca na rota da
 * criança): por questão, o tema, a aula, a resposta, a certa e o que o erro indica. Vem da
 * revisão fixada e da última resposta de cada etapa; não é nota, diagnóstico nem certificação.
 */
export const ASSESSMENT_BLANK_CHOICE_ID = 'blank'
export const EXPLORADOR_SIMULADO_FAMILY_PREFIX = 'simulado-explorador:'
export const EXPLORADOR_SIMULADO_REPORT_NOTE =
  'Não houve corte pelo relógio: a criança faz no tempo dela, com pausas, e o tempo total aparece só aqui. Simulado autoral no formato da prova. Não é prova oficial nem tem nota de corte.'

/**
 * A regra do Canguru, declarada só aqui: soma-se uma base de 24 pontos; a certa vale os pontos da
 * questão (3, 4 ou 5, no fim da família: `...:4pts`), cada erro desconta 25% dos pontos dela e o
 * branco vale zero.
 */
export const CANGURU_SCORING = { base: 24, wrongPenalty: 0.25 } as const

export function canguruQuestionPoints(problemFamilyKey: string | null | undefined): number | null {
  const found = /:(\d{1,2})pts$/.exec(problemFamilyKey ?? '')
  const points = found ? Number(found[1]) : 0
  return points > 0 ? points : null
}

export function canguruScore(
  questions: readonly { outcome: ActivityAssessmentQuestionOutcome; points: number | null }[],
): { base: number; points: number; maximum: number } | null {
  if (!questions.length || questions.some((question) => question.points === null)) return null
  let points: number = CANGURU_SCORING.base,
    maximum: number = CANGURU_SCORING.base
  for (const question of questions) {
    const value = question.points ?? 0
    maximum += value
    if (question.outcome === 'correct') points += value
    else if (question.outcome === 'wrong') points -= value * CANGURU_SCORING.wrongPenalty
  }
  return { base: CANGURU_SCORING.base, points, maximum }
}

/** `explorador-aula-NN` é a aula NN do curso, a parada NN do Explorador Básico. */
export function exploradorLessonOf(skillKey: string | null | undefined): number | null {
  const found = /^explorador-aula-(\d{1,2})$/.exec(skillKey ?? '')
  const lesson = found ? Number(found[1]) : 0
  return lesson > 0 ? lesson : null
}

export const ActivityAssessmentQuestionOutcomeSchema = z.enum([
  'correct',
  'wrong',
  'blank',
  'recorded',
])
export type ActivityAssessmentQuestionOutcome = z.infer<
  typeof ActivityAssessmentQuestionOutcomeSchema
>
const letter = z.string().regex(/^[A-Z]$/)
const lessonNumber = z.number().int().min(1).max(99)
export const ActivityAssessmentQuestionSchema = z
  .strictObject({
    number: z.number().int().positive(),
    theme: z.string().min(1).max(300),
    lesson: lessonNumber.nullable(),
    outcome: ActivityAssessmentQuestionOutcomeSchema,
    /** null é "em branco". */
    answer: z
      .strictObject({ letter: letter.nullable(), text: z.string().min(1).max(1_600) })
      .nullable(),
    correctLetter: letter.nullable(),
    /** O porquê da alternativa escolhida, só quando errou. */
    errorHint: z.string().min(1).max(2_000).nullable(),
    points: z.number().int().positive().max(99).nullable(),
  })
  .refine(
    (value) =>
      (value.outcome === 'blank') === (value.answer === null) &&
      (value.outcome === 'wrong' || value.errorHint === null),
    'A resposta e o que o erro indica precisam combinar com o resultado da questão.',
  )
export type ActivityAssessmentQuestion = z.infer<typeof ActivityAssessmentQuestionSchema>

export const ActivityAssessmentPracticeSchema = z.strictObject({
  lesson: lessonNumber,
  title: z.string().min(1).max(200),
  skill: z.string().min(1).max(200).nullable(),
  home: z.string().min(1).max(600),
})
export type ActivityAssessmentPractice = z.infer<typeof ActivityAssessmentPracticeSchema>

export const ActivityAssessmentReportSchema = z
  .strictObject({
    format: z.enum(['explorador_simulado', 'assessment']),
    total: count,
    correct: count,
    wrong: count,
    blank: count,
    recorded: count,
    /** Do início ao encerramento da tentativa. */
    durationSeconds: count,
    canguru: z
      .strictObject({ base: z.number(), points: z.number(), maximum: z.number().positive() })
      .nullable(),
    questions: z.array(ActivityAssessmentQuestionSchema).max(200),
    practice: z.array(ActivityAssessmentPracticeSchema).max(99),
  })
  .refine(
    (value) =>
      value.total === value.questions.length &&
      (['correct', 'wrong', 'blank', 'recorded'] as const).every(
        (outcome) =>
          value[outcome] === value.questions.filter((item) => item.outcome === outcome).length,
      ),
    'As contagens do relatório precisam bater com as questões.',
  )
export type ActivityAssessmentReport = z.infer<typeof ActivityAssessmentReportSchema>

/** O mesmo item do histórico, com o relatório (só na rota do responsável). */
export const ActivityGuardianAssessmentHistoryItemSchema = z
  .strictObject({
    ...assessmentHistoryShape,
    report: ActivityAssessmentReportSchema.nullable().optional(),
  })
  .refine(resultOnlyWhenCompleted, RESULT_ONLY_WHEN_COMPLETED)
  .refine(
    (value) => !value.report || (value.state === 'completed' && value.completedAt !== null),
    'O relatório só existe depois de encerrar a avaliação.',
  )
export type ActivityGuardianAssessmentHistoryItem = z.infer<
  typeof ActivityGuardianAssessmentHistoryItemSchema
>
export const ActivityGuardianLearningReportSchema = z.strictObject({
  ...ActivityLearningReportSchema.shape,
  assessments: z.strictObject({
    items: z.array(ActivityGuardianAssessmentHistoryItemSchema).max(20),
    next: ActivityLearningReportSchema.shape.assessments.shape.next,
  }),
})
export type ActivityGuardianLearningReport = z.infer<typeof ActivityGuardianLearningReportSchema>

/** Uma etapa interativa da revisão fixada, com a última resposta da própria criança. */
export interface ActivityAssessmentStepFact {
  readonly title: string
  /** O enunciado do critério da etapa ("Questão N: <tema>."). */
  readonly criterion: string | null
  readonly skillKey: string | null
  readonly problemFamilyKey: string | null
  readonly kind: string
  readonly choices: readonly { readonly id: string; readonly label: string }[] | null
  readonly answerId: string | null
  readonly feedbackByChoiceId: Readonly<Record<string, string>> | null
  readonly response: {
    readonly result: string
    readonly submitted: boolean
    readonly choiceId: string | null
    readonly summary: string
    readonly feedback: string
  } | null
}

const clip = (value: string, max: number) => (value.length > max ? value.slice(0, max) : value)
const themeOf = (fact: ActivityAssessmentStepFact, number: number) => {
  const theme = /^Questão\s+\d+\s*:\s*(.+?)\.?\s*$/su.exec(fact.criterion ?? '')?.[1]?.trim()
  return clip(theme || fact.title.trim() || `Questão ${number}`, 300)
}

function assessmentQuestion(fact: ActivityAssessmentStepFact, number: number) {
  const base = {
    number,
    theme: themeOf(fact, number),
    lesson: exploradorLessonOf(fact.skillKey),
    points: canguruQuestionPoints(fact.problemFamilyKey),
  }
  const response = fact.response?.submitted ? fact.response : null
  const blank = { ...base, outcome: 'blank', answer: null, errorHint: null } as const
  if (fact.kind === 'choice' && fact.choices) {
    const options = fact.choices.filter((choice) => choice.id !== ASSESSMENT_BLANK_CHOICE_ID)
    const letterOf = (id: string | null) => {
      const index = options.findIndex((choice) => choice.id === id)
      return index >= 0 && index < 26 ? String.fromCharCode(65 + index) : null
    }
    const correctLetter = letterOf(fact.answerId)
    const chosen = response?.choiceId ?? null
    if (!response || chosen === null || chosen === ASSESSMENT_BLANK_CHOICE_ID)
      return { ...blank, correctLetter }
    const correct = response.result === 'passed'
    const hint = correct ? '' : (fact.feedbackByChoiceId?.[chosen] ?? '').trim()
    return {
      ...base,
      outcome: correct ? 'correct' : 'wrong',
      answer: {
        letter: letterOf(chosen),
        text: clip(options.find((choice) => choice.id === chosen)?.label ?? chosen, 1_600),
      },
      correctLetter,
      errorHint: hint ? clip(hint, 2_000) : null,
    } as const
  }
  if (!response) return { ...blank, correctLetter: null }
  const outcome =
    response.result === 'passed' ? 'correct' : response.result === 'recorded' ? 'recorded' : 'wrong'
  const hint = outcome === 'wrong' ? response.feedback.trim() : ''
  return {
    ...base,
    outcome,
    answer: { letter: null, text: clip(response.summary.trim() || 'Resposta registrada.', 1_600) },
    correctLetter: null,
    errorHint: hint ? clip(hint, 2_000) : null,
  } as const
}

/** Monta o relatório de uma tentativa encerrada; o chamador garante dono, guarda e encerramento. */
export function activityAssessmentReport(input: {
  startedAt: string
  completedAt: string
  steps: readonly ActivityAssessmentStepFact[]
}): ActivityAssessmentReport {
  const questions = input.steps.map((fact, index) => assessmentQuestion(fact, index + 1))
  const tally = (outcome: ActivityAssessmentQuestionOutcome) =>
    questions.filter((question) => question.outcome === outcome).length
  const lessons = [
    ...new Set(
      questions.flatMap((question) =>
        (question.outcome === 'wrong' || question.outcome === 'blank') && question.lesson !== null
          ? [question.lesson]
          : [],
      ),
    ),
  ].sort((a, b) => a - b)
  const elapsed = Date.parse(input.completedAt) - Date.parse(input.startedAt)
  return ActivityAssessmentReportSchema.parse({
    format:
      input.steps.length > 0 &&
      input.steps.every((fact) =>
        fact.problemFamilyKey?.startsWith(EXPLORADOR_SIMULADO_FAMILY_PREFIX),
      )
        ? 'explorador_simulado'
        : 'assessment',
    total: questions.length,
    correct: tally('correct'),
    wrong: tally('wrong'),
    blank: tally('blank'),
    recorded: tally('recorded'),
    durationSeconds: Number.isFinite(elapsed) ? Math.max(0, Math.round(elapsed / 1000)) : 0,
    canguru: canguruScore(questions),
    questions,
    practice: lessons.flatMap((lesson) => {
      const stop = EXPLORADOR_BASICO_STOPS.find((entry) => entry.number === lesson)
      return stop?.home
        ? [{ lesson, title: stop.title, skill: stop.skill ?? null, home: stop.home }]
        : []
    }),
  })
}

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
