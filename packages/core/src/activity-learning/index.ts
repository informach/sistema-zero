import { z } from 'zod'
import {
  arquitetoLessonOf,
  jogoDaAulaDoArquiteto,
  paradaDoJogoDoArquiteto,
} from '../activity-games/arquiteto-basico'
import { EXPLORADOR_BASICO_STOPS } from '../activity-games/explorador-basico'
import {
  JOGOS_DE_MATEMATICA,
  NIVEIS_DE_MATEMATICA,
  TrainingGameSchema,
  trainingGameOf,
} from '../activity-games/jogos-de-matematica'
import {
  jogoDaAulaDoRealizador,
  paradaDoJogoDoRealizador,
  realizadorLessonOf,
} from '../activity-games/realizador-basico'
import {
  jogoDaAulaDoVisionario,
  paradaDoJogoDoVisionario,
  visionarioLessonOf,
} from '../activity-games/visionario-basico'
import {
  EXAM_DRAWING_HEIGHT,
  EXAM_DRAWING_WIDTH,
  EXAM_VOICE_MAX_SECONDS,
  EXAM_VOICE_MIN_SECONDS,
  ExamDrawingRefSchema,
  ExamVoiceRefSchema,
} from '../activity-interactions/explained-answer'
import {
  ACTIVITY_CHECK_METHODS,
  ACTIVITY_ERROR_KINDS,
  ACTIVITY_JUSTIFICATION_ANSWER_MAX,
  ACTIVITY_SKIP_REASONS,
  type ActivityCheckMethod,
  type ActivityErrorKind,
  ActivityErrorKindSchema,
} from '../activity-interactions/question-schemas'
import { IdentityUuidSchema } from '../identity'
import { REALIZADOR_OBJECTIVES, REALIZADOR_TRACKS } from './realizador-placement'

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

/** O tempo vem do aparelho da criança: a questão na tela, com a página visível. */
export const ASSESSMENT_TIMING_NOTE =
  'O tempo é medido no aparelho, com a questão na tela; pedir a leitura é apoio de acesso, não ajuda na matemática.'

export interface ActivityAssessmentSection {
  /** 1, 2, 3… */
  readonly number: number
  /** Primeira e última questão do trecho (1-based, inclusivas). */
  readonly from: number
  readonly to: number
}

/** No máximo quatro trechos por prova. */
export const ASSESSMENT_MAX_SECTIONS = 4

/**
 * Os trechos da prova, régua única do player, do relatório e do Admin: até 5 questões, um trecho
 * só; 20 questões (a 1ª fase da OBMEP, 2h30) em quatro trechos de 5; senão três, iguais quando o
 * total divide por 3 (15 → 5, 24 → 8) e quase iguais quando não.
 */
export function assessmentSections(total: number): readonly ActivityAssessmentSection[] {
  const n = Math.max(0, Math.floor(total))
  if (n === 0) return []
  if (n <= 5) return [{ number: 1, from: 1, to: n }]
  const parts = n === 20 ? 4 : 3
  const base = Math.floor(n / parts),
    rest = n % parts
  const sections: ActivityAssessmentSection[] = []
  let from = 1
  for (let i = 0; i < parts; i++) {
    const size = base + (i < rest ? 1 : 0)
    sections.push({ number: i + 1, from, to: from + size - 1 })
    from += size
  }
  return sections
}

/**
 * A regra do Canguru, declarada só aqui: soma-se uma base de 24 pontos; a certa vale os pontos da
 * questão (3, 4 ou 5, no fim da família: `...:4pts`), cada erro desconta 25% dos pontos dela e o
 * branco vale zero.
 */
export const CANGURU_SCORING = { base: 24, higherBase: 30, wrongPenalty: 0.25 } as const

export function canguruQuestionPoints(problemFamilyKey: string | null | undefined): number | null {
  const found = /:(\d{1,2})pts$/.exec(problemFamilyKey ?? '')
  const points = found ? Number(found[1]) : 0
  return points > 0 ? points : null
}

/**
 * A base do Canguru: 24 pontos nas provas P e E (e nas adaptadas delas) e 30 nas demais (B, C…),
 * pela prova na família das questões (`simulado-<faixa>:<prova>:…`).
 */
export function canguruBaseOf(problemFamilyKeys: readonly (string | null | undefined)[]): number {
  return problemFamilyKeys.some((key) => /:(adaptado-)?canguru-[bcjs]:/.test(key ?? ''))
    ? CANGURU_SCORING.higherBase
    : CANGURU_SCORING.base
}

export function canguruScore(
  questions: readonly { outcome: ActivityAssessmentQuestionOutcome; points: number | null }[],
  base: number = CANGURU_SCORING.base,
): { base: number; points: number; maximum: number } | null {
  if (!questions.length || questions.some((question) => question.points === null)) return null
  let points: number = base,
    maximum: number = base
  for (const question of questions) {
    const value = question.points ?? 0
    maximum += value
    if (question.outcome === 'correct') points += value
    else if (question.outcome === 'wrong') points -= value * CANGURU_SCORING.wrongPenalty
  }
  return { base, points, maximum }
}

/**
 * A 2ª fase da OBMEP do Inventor: cada questão vem em três passos seguidos, com a família
 * `…:qN:a`, `…:qN:b` e `…:qN:c`. Os itens a e b valem 4 e 6 pontos e se corrigem na hora; o c
 * vale até 10, pela nota do responsável (10, 6, 2 ou 0).
 */
export const OBMEP_ITEM_POINTS = { a: 4, b: 6, c: 10 } as const
export const OBMEP_ITEM_GRADES: readonly number[] = [10, 6, 2, 0]

export function obmepItemOf(
  problemFamilyKey: string | null | undefined,
): { question: number; item: 'a' | 'b' | 'c' } | null {
  const found = /:q(\d{1,2}):([abc])$/.exec(problemFamilyKey ?? '')
  return found ? { question: Number(found[1]), item: found[2] as 'a' | 'b' | 'c' } : null
}

export function obmepSecondPhaseScore(
  steps: readonly {
    problemFamilyKey: string | null
    outcome: ActivityAssessmentQuestionOutcome
    grade: number | null
  }[],
): { points: number; maximum: number; pendingItems: number } | null {
  const items = steps.map((step) => ({ ...step, item: obmepItemOf(step.problemFamilyKey) }))
  if (!items.length || items.some((step) => step.item === null)) return null
  let points = 0,
    maximum = 0,
    pendingItems = 0
  for (const step of items) {
    const item = step.item?.item ?? 'a'
    maximum += OBMEP_ITEM_POINTS[item]
    if (item === 'c') {
      if (step.outcome === 'blank') continue
      if (step.grade === null) pendingItems++
      else points += step.grade
    } else if (step.outcome === 'correct') points += OBMEP_ITEM_POINTS[item]
  }
  return { points, maximum, pendingItems }
}

/** `explorador-aula-NN` é a aula NN do curso, a parada NN do Explorador Básico. */
export function exploradorLessonOf(skillKey: string | null | undefined): number | null {
  const found = /^explorador-aula-(\d{1,2})$/.exec(skillKey ?? '')
  const lesson = found ? Number(found[1]) : 0
  return lesson > 0 ? lesson : null
}

/** O que o engano indica, em palavras do adulto e da criança (o player e o relatório usam os mesmos). */
export const ACTIVITY_ERROR_KIND_LABELS: Readonly<Record<ActivityErrorKind, string>> = {
  question: 'Respondeu outra pergunta',
  relation: 'Usou uma relação que não vale',
  cases: 'Contou de menos ou de mais',
  test: 'Faltou testar no enunciado',
}

/** Como conferiu, na 3ª pessoa (o relatório do adulto). */
export const ACTIVITY_CHECK_METHOD_LABELS: Readonly<Record<ActivityCheckMethod, string>> = {
  back: 'Fez a conta de volta',
  estimate: 'Estimou',
  'other-way': 'Fez por outro caminho',
  case: 'Testou um caso',
}
/** A prova de Computação não tem conta: conferir é refazer o raciocínio (o que a tela oferece). */
export const ACTIVITY_CHECK_METHOD_LABELS_COMPUTACAO: Readonly<
  Record<ActivityCheckMethod, string>
> = { ...ACTIVITY_CHECK_METHOD_LABELS, back: 'Refez o raciocínio' }

/** O prefixo das famílias das provas do Arquiteto, cujo processo é privado por padrão. */
export const ARQUITETO_SIMULADO_FAMILY_PREFIX = 'simulado-arquiteto:'

/** O prefixo das famílias das provas do Visionário: o que o adulto vê segue o nível que a pessoa
 * escolheu (`shareLevel`); sem a escolha, "acertos e tempo". */
export const VISIONARIO_SIMULADO_FAMILY_PREFIX = 'simulado-visionario:'

/** O prefixo das famílias das provas do Realizador (18 anos ou mais): o resumo é só da pessoa. O
 * responsável nunca recebe; quem acompanha só vê o que ela escolheu ao gerar um link. */
export const REALIZADOR_SIMULADO_FAMILY_PREFIX = 'simulado-realizador:'

/** A aula da questão: a do Explorador (`explorador-aula-NN`), a do Arquiteto (`arquiteto-aula-NN`),
 * a do Visionário (`visionario-aula-NN`) ou a do Realizador (`realizador-aula-NN`). */
function lessonOfSkill(skillKey: string | null | undefined): number | null {
  return (
    exploradorLessonOf(skillKey) ??
    arquitetoLessonOf(skillKey) ??
    visionarioLessonOf(skillKey) ??
    realizadorLessonOf(skillKey)
  )
}

/**
 * O plano da prova do Arquiteto, guardado à parte da resposta (`activity_assessment_plans`): a
 * estratégia (na ordem ou em duas voltas), a meta por trecho e se a criança escolheu mostrar o
 * processo (como conferiu, o que riscou, o que deixou para verificar) ao responsável.
 */
export const ASSESSMENT_PLAN_STRATEGIES = ['order', 'two_passes'] as const
/** A meta por trecho; `0` = sem meta (só no Realizador, o padrão dele: o tempo não entra no
 * resultado). Quem confere a faixa é o serviço. 20 e 25 são da prova de Educação financeira, que
 * leva 100 minutos em quatro trechos; 33 e 40, do Canguru (três trechos); 60 e 75, da 2ª fase da
 * OBMEP (três horas em três trechos). */
export const ASSESSMENT_PLAN_GOALS = [0, 20, 25, 30, 33, 38, 40, 45, 60, 75] as const
/** A meta de quem ainda não escolheu na prova de Educação financeira (100 minutos em 4 trechos). */
export const ASSESSMENT_PLAN_FINANCE_GOAL = 25
/**
 * O que o adulto vê (Visionário, o acompanhamento combinado): só que fez a prova (`done`), os
 * acertos e o tempo (`scores`, o padrão) ou também o processo (`process`).
 */
export const ASSESSMENT_SHARE_LEVELS = ['done', 'scores', 'process'] as const
export type AssessmentShareLevel = (typeof ASSESSMENT_SHARE_LEVELS)[number]
const planStrategy = z.enum(ASSESSMENT_PLAN_STRATEGIES)
const planGoal = z.literal(ASSESSMENT_PLAN_GOALS)
/** A calculadora na prova olímpica do Realizador: ligada (o padrão) ou "como na OBMEP" (`off`). */
export const ASSESSMENT_PLAN_CALCULATOR = ['on', 'off'] as const
export type AssessmentPlanCalculator = (typeof ASSESSMENT_PLAN_CALCULATOR)[number]
const planCalculator = z.enum(ASSESSMENT_PLAN_CALCULATOR)
const planShareLevel = z.enum(ASSESSMENT_SHARE_LEVELS)
/** O plano do dia (Visionário): 1 ou 2 trechos hoje; null = a prova toda. */
const planTodaySections = z.union([z.literal(1), z.literal(2)]).nullable()
export const ActivityAssessmentPlanInputSchema = z
  .strictObject({
    strategy: planStrategy.optional(),
    goalMinutes: planGoal.optional(),
    shareProcess: z.boolean().optional(),
    shareLevel: planShareLevel.optional(),
    todaySections: planTodaySections.optional(),
    calculator: planCalculator.optional(),
  })
  .refine(
    (input) =>
      input.strategy !== undefined ||
      input.goalMinutes !== undefined ||
      input.shareProcess !== undefined ||
      input.shareLevel !== undefined ||
      input.todaySections !== undefined ||
      input.calculator !== undefined,
    'Diga o que muda no plano.',
  )
  .refine(
    (input) => input.shareProcess === undefined || input.shareLevel === undefined,
    'Mude o processo ou o nível, um de cada vez.',
  )
export type ActivityAssessmentPlanInput = z.infer<typeof ActivityAssessmentPlanInputSchema>
export const ActivityAssessmentPlanSchema = z.strictObject({
  attemptId: IdentityUuidSchema,
  strategy: planStrategy,
  goalMinutes: planGoal,
  shareProcess: z.boolean(),
  /** null = ainda não escolheu: vale `shareProcess` (Arquiteto) ou "acertos e tempo" (Visionário). */
  shareLevel: planShareLevel.nullable(),
  todaySections: planTodaySections,
  /** Realizador, prova olímpica: null = ligada. */
  calculator: planCalculator.nullable(),
  updatedAt: z.iso.datetime(),
})
export type ActivityAssessmentPlan = z.infer<typeof ActivityAssessmentPlanSchema>
/** O plano de quem ainda não escolheu (o da abertura do protótipo). */
export const ASSESSMENT_PLAN_DEFAULT = {
  strategy: 'two_passes',
  goalMinutes: 38,
  shareProcess: false,
  shareLevel: null,
  todaySections: null,
  calculator: null,
} as const

/** O que se grava da sondagem do Realizador: o objetivo, a sugestão e a escolha. Nunca as
 * respostas (a sondagem não é nota). `suggested` nulo = escolheu sem as perguntas. */
export const RealizadorPlacementInputSchema = z.strictObject({
  objective: z.enum(REALIZADOR_OBJECTIVES).nullable(),
  suggested: z.enum(REALIZADOR_TRACKS).nullable(),
  chosen: z.enum(REALIZADOR_TRACKS),
})
export type RealizadorPlacementInput = z.infer<typeof RealizadorPlacementInputSchema>
export const RealizadorPlacementSchema = z.strictObject({
  ...RealizadorPlacementInputSchema.shape,
  updatedAt: z.iso.datetime(),
})
export type RealizadorPlacement = z.infer<typeof RealizadorPlacementSchema>

/**
 * O link do resumo do Realizador para quem acompanha (a escola, a turma da EJA, um mentor): a
 * pessoa gera com o nível (só os acertos e o que treinar, ou também o processo), ele vale
 * `ASSESSMENT_SHARE_LINK_DAYS` dias e pode ser desfeito antes. O token (32 bytes aleatórios em
 * base64url) aparece uma vez só, na resposta de criar; o members guarda só o hash.
 */
export const ASSESSMENT_SHARE_LINK_DAYS = 30
export const ASSESSMENT_SHARE_LINKS_MAX = 5
export const ASSESSMENT_SHARE_LINK_LEVELS = ['scores', 'process'] as const
export type AssessmentShareLinkLevel = (typeof ASSESSMENT_SHARE_LINK_LEVELS)[number]
export const ASSESSMENT_SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/
export const AssessmentShareTokenSchema = z.string().regex(ASSESSMENT_SHARE_TOKEN_PATTERN)
export const AssessmentShareLinkCreateSchema = z.strictObject({
  level: z.enum(ASSESSMENT_SHARE_LINK_LEVELS),
})
export const AssessmentShareLinkSchema = z.strictObject({
  id: IdentityUuidSchema,
  level: z.enum(ASSESSMENT_SHARE_LINK_LEVELS),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
})
export type AssessmentShareLink = z.infer<typeof AssessmentShareLinkSchema>
export const AssessmentShareLinkCreatedSchema = z.strictObject({
  ...AssessmentShareLinkSchema.shape,
  token: AssessmentShareTokenSchema,
})
export type AssessmentShareLinkCreated = z.infer<typeof AssessmentShareLinkCreatedSchema>
export const AssessmentShareLinksSchema = z.strictObject({
  links: z.array(AssessmentShareLinkSchema).max(ASSESSMENT_SHARE_LINKS_MAX),
})
/** Quando o link criado agora vence (30 dias exatos depois). */
export function assessmentShareLinkExpiresAt(createdAt: Date): string {
  return new Date(createdAt.getTime() + ASSESSMENT_SHARE_LINK_DAYS * 86_400_000).toISOString()
}
/** O link vale: não desfeito e antes do prazo. */
export function assessmentShareLinkLive(
  link: { readonly expiresAt: string | Date; readonly revokedAt: string | Date | null },
  now: Date,
): boolean {
  return link.revokedAt === null && new Date(link.expiresAt).getTime() > now.getTime()
}

/** O nível que vale: o escolhido; sem ele, "também o processo" se o processo foi mostrado, senão
 * "acertos e tempo". */
export function assessmentShareLevel(
  plan: { readonly shareProcess: boolean; readonly shareLevel?: string | null } | null | undefined,
): AssessmentShareLevel {
  const chosen = plan?.shareLevel
  if ((ASSESSMENT_SHARE_LEVELS as readonly unknown[]).includes(chosen))
    return chosen as AssessmentShareLevel
  return plan?.shareProcess ? 'process' : 'scores'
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

/**
 * A questão explicada (o item c da 2ª fase da OBMEP do Inventor) no relatório do RESPONSÁVEL: o
 * passo (para dar a nota), o que a criança escreveu, o desenho e a fala, a resposta-modelo e a
 * rubrica da revisão fixada. Só nesta rota: a da criança e o agregado do Admin nunca levam isto.
 * O Members manda a CHAVE do desenho e da fala (`…Stored…`); o BFF troca por um link curto e o
 * navegador só vê o link.
 */
export const ASSESSMENT_EXPLAINED_TEXT_MAX = 1_600
const explainedShape = {
  stepId: IdentityUuidSchema,
  /** O que a criança escreveu (cortado a 1.600); null sem texto. */
  text: z.string().min(1).max(ASSESSMENT_EXPLAINED_TEXT_MAX).nullable(),
  /** "Um jeito de resolver" e a rubrica, da revisão fixada. */
  sampleResponse: z.string().min(1).max(ACTIVITY_JUSTIFICATION_ANSWER_MAX).nullable(),
  rubric: z.array(z.string().min(1).max(1_600)).max(6),
  /** O responsável pode dar a nota: item c da 2ª fase da OBMEP, entregue e não em branco. */
  gradable: z.boolean(),
  /** A nota que a criança se deu depois de revisar com os critérios (Arquiteto); null sem nota. */
  selfGrade: z
    .union([z.literal(10), z.literal(6), z.literal(2), z.literal(0)])
    .nullable()
    .optional(),
}
export const ActivityAssessmentExplainedStoredSchema = z.strictObject({
  ...explainedShape,
  drawing: ExamDrawingRefSchema.nullable(),
  voice: ExamVoiceRefSchema.nullable(),
})
export type ActivityAssessmentExplainedStored = z.infer<
  typeof ActivityAssessmentExplainedStoredSchema
>
/** O que o navegador recebe: o link curto no lugar da chave; null quando o link falhou. */
export const ActivityAssessmentExplainedSchema = z.strictObject({
  ...explainedShape,
  drawing: z
    .strictObject({
      url: z.url(),
      width: z.number().int().min(1).max(EXAM_DRAWING_WIDTH),
      height: z.number().int().min(1).max(EXAM_DRAWING_HEIGHT),
    })
    .nullable(),
  voice: z
    .strictObject({
      url: z.url(),
      seconds: z.number().min(EXAM_VOICE_MIN_SECONDS).max(EXAM_VOICE_MAX_SECONDS),
    })
    .nullable(),
})
export type ActivityAssessmentExplained = z.infer<typeof ActivityAssessmentExplainedSchema>

/** A nota do responsável no item c: o pedido (`{points}`) e o que fica gravado. */
export const ActivityAssessmentGradePointsSchema = z.union([
  z.literal(10),
  z.literal(6),
  z.literal(2),
  z.literal(0),
])
export const ActivityAssessmentGradeInputSchema = z.strictObject({
  points: ActivityAssessmentGradePointsSchema,
})
export type ActivityAssessmentGradeInput = z.infer<typeof ActivityAssessmentGradeInputSchema>
export const ActivityAssessmentGradeSchema = z.strictObject({
  attemptId: IdentityUuidSchema,
  stepId: IdentityUuidSchema,
  points: ActivityAssessmentGradePointsSchema,
  gradedAt: z.iso.datetime(),
})
export type ActivityAssessmentGrade = z.infer<typeof ActivityAssessmentGradeSchema>

/**
 * Os contratos do relatório, com a questão explicada em uma das duas formas: a do Members (com a
 * chave do arquivo) e a do navegador (com o link). O resto é o mesmo.
 */
function assessmentReportSchemas<Explained extends z.ZodType>(explained: Explained) {
  const question = z
    .strictObject({
      number: z.number().int().positive(),
      theme: z.string().min(1).max(300),
      lesson: lessonNumber.nullable(),
      /** Matemática: o jogo que treina a questão; ausente nas provas sem destino (vale a aula). */
      training: TrainingGameSchema.optional(),
      outcome: ActivityAssessmentQuestionOutcomeSchema,
      /** null é "em branco". */
      answer: z
        .strictObject({ letter: letter.nullable(), text: z.string().min(1).max(1_600) })
        .nullable(),
      correctLetter: letter.nullable(),
      /** O porquê da alternativa escolhida, só quando errou. */
      errorHint: z.string().min(1).max(2_000).nullable(),
      points: z.number().int().positive().max(99).nullable(),
      /** Segundos com a questão na tela (do aparelho); null em resposta de antes da medição. */
      activeSeconds: count.max(7_200).nullable(),
      /** Quantas vezes pediu a leitura; null em resposta de antes da medição. */
      readAloud: count.max(99).nullable(),
      /** Marcou para revisar (a bandeirinha; no Inventor, "vou verificar"); null quando a prova não
       * tem a marcação. */
      flagged: z.boolean().nullable(),
      /** Disse que conferiu ("conferi", Inventor); null quando a prova não tem a marcação. */
      checked: z.boolean().nullable(),
      /** O relógio esteve à vista nesta questão (Inventor); null quando a prova não mede. */
      clockShown: z.boolean().nullable(),
      /** A nota do responsável na questão explicada (2ª fase da OBMEP: 10, 6, 2 ou 0); null sem nota. */
      grade: z.number().int().min(0).max(10).nullable(),
      /** Como disse que conferiu (Arquiteto); null sem a marcação ou com o processo guardado. */
      checkMethod: z.enum(ACTIVITY_CHECK_METHODS).nullable().optional(),
      /** Riscou a alternativa certa (Arquiteto); null sem riscadas ou com o processo guardado. */
      struckCorrect: z.boolean().nullable().optional(),
      /** O que o engano indica (Arquiteto), só quando errou. */
      errorKind: ActivityErrorKindSchema.nullable().optional(),
      /** Visionário (processo): a estimativa caiu na faixa certa; ausente sem estimativa. */
      estimateInBand: z.boolean().nullable().optional(),
      /** Visionário (processo): abriu a folha de consulta nesta questão. */
      consulted: z.literal(true).nullable().optional(),
      /** Visionário (processo): por que pulou. */
      skipReason: z.enum(ACTIVITY_SKIP_REASONS).nullable().optional(),
      /** Realizador (processo): usou a calculadora nesta questão. */
      calculator: z.literal(true).nullable().optional(),
      /** A questão explicada, com o que a criança respondeu; null nas outras. */
      explained: explained.nullable(),
    })
    .refine(
      (value) =>
        (value.outcome === 'blank') === (value.answer === null) &&
        (value.outcome === 'wrong' || (value.errorHint === null && !value.errorKind)),
      'A resposta e o que o erro indica precisam combinar com o resultado da questão.',
    )
  const report = z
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
      questions: z.array(question).max(200),
      practice: z.array(ActivityAssessmentPracticeSchema).max(99),
      /** O tempo de cada trecho é a soma das questões dele; null se faltar a medição de alguma. */
      sections: z
        .array(
          z.strictObject({
            number: z.number().int().positive(),
            from: z.number().int().positive(),
            to: z.number().int().positive(),
            activeSeconds: count.nullable(),
          }),
        )
        .max(ASSESSMENT_MAX_SECTIONS),
      /** Em quantas questões pediu a leitura e quantas vezes ao todo; null sem nenhuma medição. */
      readQuestions: count.nullable(),
      readAloudTotal: count.nullable(),
      /** Quantas questões ficaram marcadas para revisar; null quando nenhuma resposta traz a marcação. */
      markedQuestions: count.nullable(),
      /** Das marcadas para revisar ("vou verificar"), quantas estavam certas; null sem a marcação. */
      markedCorrect: count.nullable(),
      /** Quantas a criança disse ter conferido, e quantas destas estavam certas (Inventor). */
      checkedQuestions: count.nullable(),
      checkedCorrect: count.nullable(),
      /** Em quantas questões o relógio esteve à vista; null quando a prova não mede. */
      clockShownQuestions: count.nullable(),
      /** Arquiteto: o acerto por método de conferir; null sem a marcação ou com o processo guardado. */
      checkMethods: z
        .array(
          z.strictObject({
            method: z.enum(ACTIVITY_CHECK_METHODS),
            questions: count,
            correct: count,
          }),
        )
        .max(ACTIVITY_CHECK_METHODS.length)
        .nullable()
        .optional(),
      /** Arquiteto: em quantas questões riscou a certa; null sem riscadas ou com o processo guardado. */
      struckCorrectQuestions: count.nullable().optional(),
      /** Arquiteto: as erradas pelo tipo do engano; null quando a prova não traz os tipos. */
      errorKinds: z
        .array(z.strictObject({ kind: ActivityErrorKindSchema, questions: count }))
        .max(ACTIVITY_ERROR_KINDS.length)
        .nullable()
        .optional(),
      /** Arquiteto e Visionário: a estratégia e a meta por trecho que a pessoa escolheu (e, no
       * Visionário, o plano do dia). */
      plan: z
        .strictObject({
          strategy: planStrategy,
          goalMinutes: planGoal,
          todaySections: planTodaySections.optional(),
          calculator: planCalculator.nullable().optional(),
        })
        .nullable()
        .optional(),
      /** Só na prova de Computação: ela não oferece a meta de tempo nem a conta de volta. */
      subject: z.literal('computacao').optional(),
      /** Arquiteto: a criança escolheu mostrar o processo; null nas provas sem processo privado. */
      processShared: z.boolean().nullable().optional(),
      /** Visionário: o nível que a pessoa escolheu. Com `done`, o relatório é só a entrega. */
      shareLevel: planShareLevel.nullable().optional(),
      /** Visionário (processo): estimativas feitas e quantas na faixa certa. */
      estimates: z.strictObject({ questions: count, inBand: count }).nullable().optional(),
      /** Visionário (processo): em quantas questões abriu a folha de consulta. */
      consultedQuestions: count.nullable().optional(),
      /** Realizador (processo): em quantas questões usou a calculadora. */
      calculatorQuestions: count.nullable().optional(),
      /** Visionário (processo): as puladas por motivo e quantas acertou depois. */
      skipReasons: z
        .array(
          z.strictObject({
            reason: z.enum(ACTIVITY_SKIP_REASONS),
            questions: count,
            correct: count,
          }),
        )
        .max(ACTIVITY_SKIP_REASONS.length)
        .nullable()
        .optional(),
      /** A 2ª fase da OBMEP: itens a e b corrigidos na hora, c pela nota do responsável. */
      obmep: z
        .strictObject({
          points: count,
          maximum: z.number().int().positive(),
          /** Itens c ainda sem a nota do responsável. */
          pendingItems: count,
        })
        .nullable(),
    })
    .refine(
      (value) =>
        JSON.stringify(value.sections.map(({ number, from, to }) => ({ number, from, to }))) ===
        JSON.stringify(assessmentSections(value.total)),
      'Os trechos do relatório precisam seguir a régua da prova.',
    )
    .refine(
      (value) =>
        value.total === value.questions.length &&
        (['correct', 'wrong', 'blank', 'recorded'] as const).every(
          (outcome) =>
            value[outcome] === value.questions.filter((item) => item.outcome === outcome).length,
        ),
      'As contagens do relatório precisam bater com as questões.',
    )
  /** O mesmo item do histórico, com o relatório (só na rota do responsável). */
  const historyItem = z
    .strictObject({
      ...assessmentHistoryShape,
      report: report.nullable().optional(),
    })
    .refine(resultOnlyWhenCompleted, RESULT_ONLY_WHEN_COMPLETED)
    .refine(
      (value) => !value.report || (value.state === 'completed' && value.completedAt !== null),
      'O relatório só existe depois de encerrar a avaliação.',
    )
  const guardianReport = z.strictObject({
    ...ActivityLearningReportSchema.shape,
    assessments: z.strictObject({
      items: z.array(historyItem).max(20),
      next: ActivityLearningReportSchema.shape.assessments.shape.next,
    }),
  })
  return { question, report, historyItem, guardianReport }
}

export const ActivityAssessmentPracticeSchema = z.strictObject({
  lesson: lessonNumber,
  /** O número do jogo do Básico, quando difere da aula (Arquiteto); ausente = o da aula. */
  game: z.number().int().min(1).max(99).optional(),
  /** O nível do jogo, quando não é o Básico. */
  level: z.enum(NIVEIS_DE_MATEMATICA).exclude(['basico']).optional(),
  title: z.string().min(1).max(200),
  skill: z.string().min(1).max(200).nullable(),
  home: z.string().min(1).max(600),
})
export type ActivityAssessmentPractice = z.infer<typeof ActivityAssessmentPracticeSchema>

const storedSchemas = assessmentReportSchemas(ActivityAssessmentExplainedStoredSchema)
const viewSchemas = assessmentReportSchemas(ActivityAssessmentExplainedSchema)

/** O contrato que o navegador recebe (o BFF já trocou as chaves por links). */
export const ActivityAssessmentQuestionSchema = viewSchemas.question
export type ActivityAssessmentQuestion = z.infer<typeof ActivityAssessmentQuestionSchema>
export const ActivityAssessmentReportSchema = viewSchemas.report

/** O resumo do Realizador para a própria pessoa (`GET …/activity-attempts/:id/summary`): o
 * relatório completo e o objetivo da sondagem (as ideias de usar no dia a dia seguem ele). */
export const RealizadorOwnSummarySchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  completedAt: z.iso.datetime(),
  objective: z.enum(REALIZADOR_OBJECTIVES).nullable(),
  report: viewSchemas.report,
})
export type RealizadorOwnSummary = z.infer<typeof RealizadorOwnSummarySchema>

/** O que o link mostra a quem acompanha: só o primeiro nome, a prova, a data e o relatório no
 * nível escolhido (sem o tempo de cada questão, sem Ouvir, sem a sondagem). */
export const AssessmentSharedSummarySchema = z.strictObject({
  firstName: z.string().trim().min(1).max(40).nullable(),
  title: z.string().trim().min(1).max(200),
  completedAt: z.iso.datetime(),
  level: z.enum(ASSESSMENT_SHARE_LINK_LEVELS),
  expiresAt: z.iso.datetime(),
  report: viewSchemas.report,
})
export type AssessmentSharedSummary = z.infer<typeof AssessmentSharedSummarySchema>
export type ActivityAssessmentReport = z.infer<typeof ActivityAssessmentReportSchema>
export const ActivityGuardianAssessmentHistoryItemSchema = viewSchemas.historyItem
export type ActivityGuardianAssessmentHistoryItem = z.infer<
  typeof ActivityGuardianAssessmentHistoryItemSchema
>
export const ActivityGuardianLearningReportSchema = viewSchemas.guardianReport
export type ActivityGuardianLearningReport = z.infer<typeof ActivityGuardianLearningReportSchema>

/** O contrato que o Members devolve ao BFF: a questão explicada com a CHAVE do desenho e da fala. */
export const ActivityAssessmentReportStoredSchema = storedSchemas.report
export type ActivityAssessmentStoredReport = z.infer<typeof ActivityAssessmentReportStoredSchema>
export const ActivityGuardianLearningReportStoredSchema = storedSchemas.guardianReport
export type ActivityGuardianLearningStoredReport = z.infer<
  typeof ActivityGuardianLearningReportStoredSchema
>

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
  /** O tipo do engano de cada errada e os erros típicos da questão de número (Arquiteto). */
  readonly errorKindByChoiceId?: Readonly<Record<string, string>> | null
  readonly misreads?: readonly { readonly feedback: string; readonly kind?: string | null }[] | null
  /** A faixa da estimativa em que a certa está (Visionário), da revisão fixada. */
  readonly estimateBand?: number | null
  readonly response: {
    readonly result: string
    readonly submitted: boolean
    readonly choiceId: string | null
    readonly summary: string
    readonly feedback: string
    /** Do `support` da última resposta (salva ou enviada); ausente em respostas antigas. */
    readonly readAloud?: number | null
    readonly activeSeconds?: number | null
    /** A bandeirinha ("vou verificar") da última resposta. */
    readonly flagged?: boolean | null
    /** O "conferi" da última resposta (Inventor). */
    readonly checked?: boolean | null
    /** O relógio esteve à vista (Inventor). */
    readonly clockShown?: boolean | null
    /** Como conferiu e o que riscou (Arquiteto), da última resposta. */
    readonly checkMethod?: string | null
    readonly struck?: readonly string[] | null
    /** A nota que a criança se deu no item c (Arquiteto), do estado da resposta. */
    readonly selfGrade?: number | null
    /** Visionário: a faixa estimada, a consulta e o motivo de pular, da última resposta. */
    readonly estimate?: number | null
    readonly consulted?: boolean | null
    readonly skipReason?: string | null
    /** Realizador: usou a calculadora com a questão na tela. */
    readonly calculator?: boolean | null
    /** Numérica entregue em branco (`state.blank`). */
    readonly blank?: boolean | null
  } | null
  /** A nota do responsável na questão explicada (0, 2, 6 ou 10); ausente sem nota. */
  readonly grade?: number | null
  /**
   * A questão explicada (`justification`), só na rota do responsável: o passo, o que a criança
   * respondeu (`state.answer`, `drawing`, `voice`) e a resposta-modelo e a rubrica da revisão
   * fixada. O agregado do Admin nunca manda isto.
   */
  readonly explained?: {
    readonly stepId: string
    readonly answer: string
    readonly drawing: unknown
    readonly voice: unknown
    readonly sampleResponse: string | null
    readonly rubric: readonly string[]
  } | null
}

const measured = (value: number | null | undefined, max: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(0, Math.round(value)))
    : null
const clip = (value: string, max: number) => (value.length > max ? value.slice(0, max) : value)
const themeOf = (fact: ActivityAssessmentStepFact, number: number) => {
  const theme = /^Questão\s+\d+\s*:\s*(.+?)\.?\s*$/su.exec(fact.criterion ?? '')?.[1]?.trim()
  return clip(theme || fact.title.trim() || `Questão ${number}`, 300)
}

const isCheckMethod = (value: unknown): value is ActivityCheckMethod =>
  (ACTIVITY_CHECK_METHODS as readonly unknown[]).includes(value)
const isErrorKind = (value: unknown): value is ActivityErrorKind =>
  (ACTIVITY_ERROR_KINDS as readonly unknown[]).includes(value)
const isBand = (value: unknown): value is 0 | 1 | 2 => value === 0 || value === 1 || value === 2
const isSkipReason = (value: unknown): value is (typeof ACTIVITY_SKIP_REASONS)[number] =>
  (ACTIVITY_SKIP_REASONS as readonly unknown[]).includes(value)

function questionOutcome(fact: ActivityAssessmentStepFact, number: number) {
  const struck = fact.response?.struck
  const method = fact.response?.checkMethod
  const training = trainingGameOf(fact.problemFamilyKey)
  const base = {
    number,
    theme: themeOf(fact, number),
    lesson: lessonOfSkill(fact.skillKey),
    ...(training ? { training } : {}),
    points: canguruQuestionPoints(fact.problemFamilyKey),
    activeSeconds: measured(fact.response?.activeSeconds, 7_200),
    readAloud: measured(fact.response?.readAloud, 99),
    flagged: typeof fact.response?.flagged === 'boolean' ? fact.response.flagged : null,
    checked: typeof fact.response?.checked === 'boolean' ? fact.response.checked : null,
    clockShown: typeof fact.response?.clockShown === 'boolean' ? fact.response.clockShown : null,
    grade:
      typeof fact.grade === 'number' && OBMEP_ITEM_GRADES.includes(fact.grade) ? fact.grade : null,
    // O método só vale com o "conferi" ligado: tirar o método manda `checked: false`, e o servidor
    // guarda o método mais novo que já veio (o apoio não apaga campo).
    checkMethod: fact.response?.checked === true && isCheckMethod(method) ? method : null,
    struckCorrect:
      Array.isArray(struck) && struck.length && fact.answerId
        ? struck.includes(fact.answerId)
        : null,
    estimateInBand:
      isBand(fact.response?.estimate) && isBand(fact.estimateBand)
        ? fact.response.estimate === fact.estimateBand
        : null,
    consulted: fact.response?.consulted === true ? (true as const) : null,
    skipReason: isSkipReason(fact.response?.skipReason) ? fact.response.skipReason : null,
    calculator: fact.response?.calculator === true ? (true as const) : null,
  }
  const response = fact.response?.submitted ? fact.response : null
  const blank = {
    ...base,
    outcome: 'blank',
    answer: null,
    errorHint: null,
    errorKind: null,
  } as const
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
    const kind = correct ? null : fact.errorKindByChoiceId?.[chosen]
    return {
      ...base,
      outcome: correct ? 'correct' : 'wrong',
      errorKind: isErrorKind(kind) ? kind : null,
      answer: {
        letter: letterOf(chosen),
        text: clip(options.find((choice) => choice.id === chosen)?.label ?? chosen, 1_600),
      },
      correctLetter,
      errorHint: hint ? clip(hint, 2_000) : null,
    } as const
  }
  if (!response || response.blank) return { ...blank, correctLetter: null }
  const outcome =
    response.result === 'passed' ? 'correct' : response.result === 'recorded' ? 'recorded' : 'wrong'
  const hint = outcome === 'wrong' ? response.feedback.trim() : ''
  // O erro típico da questão de número é achado pelo porquê que o avaliador devolveu.
  const kind =
    outcome === 'wrong'
      ? fact.misreads?.find((misread) => misread.feedback.trim() === hint)?.kind
      : null
  return {
    ...base,
    outcome,
    errorKind: isErrorKind(kind) ? kind : null,
    answer: {
      letter: null,
      text: clip(
        response.summary
          .trim()
          .replace(/^Resposta registrada:\s*/u, '')
          .replace(/\.$/u, '') || 'Resposta registrada.',
        1_600,
      ),
    },
    correctLetter: null,
    errorHint: hint ? clip(hint, 2_000) : null,
  } as const
}

/**
 * A questão explicada para o responsável. A nota só vale no item c da 2ª fase da OBMEP entregue (não
 * em branco); um desenho ou uma fala fora do contrato vira null em vez de derrubar o relatório.
 */
function explainedOf(
  fact: ActivityAssessmentStepFact,
  outcome: ActivityAssessmentQuestionOutcome,
): ActivityAssessmentExplainedStored | null {
  const source = fact.explained
  if (fact.kind !== 'justification' || !source) return null
  const stepId = IdentityUuidSchema.safeParse(source.stepId)
  if (!stepId.success) return null
  const answered = outcome !== 'blank'
  const text = answered ? source.answer.trim() : ''
  const drawing = answered ? ExamDrawingRefSchema.safeParse(source.drawing) : null
  const voice = answered ? ExamVoiceRefSchema.safeParse(source.voice) : null
  const sample = source.sampleResponse?.trim() ?? ''
  return {
    stepId: stepId.data,
    text: text ? clip(text, ASSESSMENT_EXPLAINED_TEXT_MAX) : null,
    drawing: drawing?.success ? drawing.data : null,
    voice: voice?.success ? voice.data : null,
    sampleResponse: sample ? clip(sample, ACTIVITY_JUSTIFICATION_ANSWER_MAX) : null,
    rubric: source.rubric
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 6)
      .map((line) => clip(line, 1_600)),
    gradable: outcome === 'recorded' && obmepItemOf(fact.problemFamilyKey)?.item === 'c',
    selfGrade:
      answered && typeof fact.response?.selfGrade === 'number'
        ? ((OBMEP_ITEM_GRADES.includes(fact.response.selfGrade) ? fact.response.selfGrade : null) as
            | 10
            | 6
            | 2
            | 0
            | null)
        : null,
  }
}

/** Os campos do Arquiteto só saem quando existem: o relatório das outras faixas não muda. */
function withoutEmpty<T extends object, K extends keyof T>(value: T, keys: readonly K[]): T {
  const copy = { ...value }
  for (const key of keys) if (copy[key] === null || copy[key] === undefined) delete copy[key]
  return copy
}
const ARQUITETO_QUESTION_FIELDS = [
  'checkMethod',
  'struckCorrect',
  'errorKind',
  'estimateInBand',
  'consulted',
  'skipReason',
  'calculator',
] as const

function assessmentQuestion(fact: ActivityAssessmentStepFact, number: number) {
  const question = questionOutcome(fact, number)
  const explained = explainedOf(fact, question.outcome)
  return withoutEmpty(
    { ...question, explained: explained && withoutEmpty(explained, ['selfGrade'] as const) },
    ARQUITETO_QUESTION_FIELDS,
  )
}

/**
 * Monta o relatório de uma tentativa encerrada; o chamador garante dono, guarda e encerramento. A
 * questão explicada sai com a CHAVE do desenho e da fala: o BFF troca por link antes do navegador.
 */
export function activityAssessmentReport(input: {
  startedAt: string
  completedAt: string
  steps: readonly ActivityAssessmentStepFact[]
  /** O plano do Arquiteto e do Visionário (`activity_assessment_plans`); ausente nas outras provas. */
  plan?: {
    readonly strategy: string
    readonly goalMinutes: number
    readonly shareProcess: boolean
    readonly shareLevel?: string | null
    readonly todaySections?: number | null
    readonly calculator?: string | null
  } | null
  /**
   * A quem o relatório se destina, só nas provas do Realizador: a própria pessoa (`owner`, tudo), o
   * link que ela gerou (`link-scores`, sem o processo; `link-process`, com ele) ou o responsável
   * (`guardian`, ou ausente): nesse caso, nada além da entrega, porque o resumo é só da pessoa.
   */
  audience?: 'owner' | 'guardian' | 'link-scores' | 'link-process'
}): ActivityAssessmentStoredReport {
  const daFaixa = (prefix: string) =>
    input.steps.length > 0 && input.steps.every((fact) => fact.problemFamilyKey?.startsWith(prefix))
  // O processo do Arquiteto é da criança: sem a escolha dela, o responsável não vê como conferiu,
  // o que riscou nem o que deixou para verificar. Privado por padrão, mesmo sem o plano gravado.
  const arquiteto = daFaixa(ARQUITETO_SIMULADO_FAMILY_PREFIX)
  // No Visionário a pessoa combina o que o adulto vê: só a entrega, os acertos e o tempo (o
  // padrão) ou também o processo. E nunca o tempo de cada questão nem quem usou o Ouvir.
  const visionario = daFaixa(VISIONARIO_SIMULADO_FAMILY_PREFIX)
  // No Realizador o resumo é da pessoa: ela vê tudo; o link leva o nível escolhido; o responsável,
  // nada além da entrega (o members nem pede, mas a régua mora aqui).
  const realizador = daFaixa(REALIZADOR_SIMULADO_FAMILY_PREFIX)
  const shareLevel: AssessmentShareLevel | null = visionario
    ? assessmentShareLevel(input.plan)
    : realizador
      ? input.audience === 'owner'
        ? null
        : input.audience === 'link-scores'
          ? 'scores'
          : input.audience === 'link-process'
            ? 'process'
            : 'done'
      : null
  const processShared = arquiteto
    ? (input.plan?.shareProcess ?? false)
    : visionario
      ? shareLevel === 'process'
      : realizador
        ? shareLevel !== 'scores'
        : null
  const semTempoPorQuestao = visionario || realizador
  if (shareLevel === 'done')
    return ActivityAssessmentReportStoredSchema.parse({
      format: 'assessment',
      total: 0,
      correct: 0,
      wrong: 0,
      blank: 0,
      recorded: 0,
      durationSeconds: 0,
      canguru: null,
      questions: [],
      practice: [],
      sections: [],
      readQuestions: null,
      readAloudTotal: null,
      markedQuestions: null,
      markedCorrect: null,
      checkedQuestions: null,
      checkedCorrect: null,
      clockShownQuestions: null,
      processShared: false,
      shareLevel,
      obmep: null,
    })
  const todaySections =
    semTempoPorQuestao && (input.plan?.todaySections === 1 || input.plan?.todaySections === 2)
      ? input.plan.todaySections
      : null
  const calculator =
    realizador &&
    (ASSESSMENT_PLAN_CALCULATOR as readonly unknown[]).includes(input.plan?.calculator)
      ? (input.plan?.calculator as AssessmentPlanCalculator)
      : null
  const plan =
    (arquiteto || visionario || realizador) &&
    input.plan &&
    (ASSESSMENT_PLAN_STRATEGIES as readonly string[]).includes(input.plan.strategy) &&
    (ASSESSMENT_PLAN_GOALS as readonly number[]).includes(input.plan.goalMinutes) &&
    (realizador || input.plan.goalMinutes !== 0)
      ? {
          strategy: input.plan.strategy as (typeof ASSESSMENT_PLAN_STRATEGIES)[number],
          goalMinutes: input.plan.goalMinutes as (typeof ASSESSMENT_PLAN_GOALS)[number],
          ...(semTempoPorQuestao ? { todaySections } : {}),
          ...(realizador ? { calculator } : {}),
        }
      : null
  const measuredQuestions = input.steps.map((fact, index) => assessmentQuestion(fact, index + 1))
  const questions = measuredQuestions.map((question) => {
    const semProcesso =
      processShared === false
        ? withoutEmpty(
            {
              ...question,
              flagged: null,
              checked: null,
              checkMethod: null,
              struckCorrect: null,
              estimateInBand: null,
              consulted: null,
              skipReason: null,
              calculator: null,
            },
            [
              'checkMethod',
              'struckCorrect',
              'estimateInBand',
              'consulted',
              'skipReason',
              'calculator',
            ] as const,
          )
        : question
    return semTempoPorQuestao
      ? { ...semProcesso, activeSeconds: null, readAloud: null }
      : semProcesso
  })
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
  const reads = questions.flatMap((question) =>
    question.readAloud === null ? [] : [question.readAloud],
  )
  // O jogo de cada aula com erro (Arquiteto ao Realizador): o destino escrito na questão ou, sem
  // ele, o do Básico da aula. Várias questões levam ao mesmo jogo: fica a primeira. A ideia para o
  // dia a dia é sempre a da aula.
  const jogos = (
    faixa: 'arquiteto' | 'visionario' | 'realizador',
    jogoDaAula: (aula: number) => number | null,
    parada: (jogo: number) => Readonly<{ title: string; home: string }> | null,
  ) => {
    const list: ActivityAssessmentPractice[] = []
    for (const lesson of lessons) {
      const daAula = jogoDaAula(lesson)
      const stop = daAula ? parada(daAula) : null
      if (!daAula || !stop) continue
      const destinos = questions.flatMap((question) =>
        question.lesson === lesson && (question.outcome === 'wrong' || question.outcome === 'blank')
          ? [question.training ?? { level: 'basico' as const, game: daAula }]
          : [],
      )
      for (const { level, game } of destinos) {
        const title = JOGOS_DE_MATEMATICA[faixa][level][game - 1]
        const nivel = level === 'basico' ? undefined : level
        if (!title || list.some((item) => item.game === game && item.level === nivel)) continue
        list.push({
          lesson,
          game,
          ...(nivel ? { level: nivel } : {}),
          title,
          skill: null,
          home: stop.home,
        })
      }
    }
    return list
  }
  const comCampo = <K extends 'estimateInBand' | 'consulted' | 'skipReason' | 'calculator'>(
    campo: K,
  ) =>
    questions.some((question) => {
      const value = (question as Partial<Record<K, unknown>>)[campo]
      return value !== null && value !== undefined
    })
  return ActivityAssessmentReportStoredSchema.parse(
    withoutEmpty(
      {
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
        canguru: canguruScore(
          questions,
          canguruBaseOf(input.steps.map((fact) => fact.problemFamilyKey)),
        ),
        questions,
        practice: arquiteto
          ? jogos('arquiteto', jogoDaAulaDoArquiteto, paradaDoJogoDoArquiteto)
          : visionario
            ? jogos('visionario', jogoDaAulaDoVisionario, paradaDoJogoDoVisionario)
            : realizador
              ? jogos('realizador', jogoDaAulaDoRealizador, paradaDoJogoDoRealizador)
              : lessons.flatMap((lesson) => {
                  const stop = EXPLORADOR_BASICO_STOPS.find((entry) => entry.number === lesson)
                  return stop?.home
                    ? [{ lesson, title: stop.title, skill: stop.skill ?? null, home: stop.home }]
                    : []
                }),
        // O tempo do trecho sai da medição de cada questão, antes de o Visionário escondê-la.
        sections: assessmentSections(measuredQuestions.length).map((section) => {
          const part = measuredQuestions.slice(section.from - 1, section.to)
          return {
            ...section,
            activeSeconds: part.every((question) => question.activeSeconds !== null)
              ? part.reduce((sum, question) => sum + (question.activeSeconds ?? 0), 0)
              : null,
          }
        }),
        readQuestions: reads.length ? reads.filter((value) => value > 0).length : null,
        readAloudTotal: reads.length ? reads.reduce((sum, value) => sum + value, 0) : null,
        markedQuestions: questions.some((question) => question.flagged !== null)
          ? questions.filter((question) => question.flagged === true).length
          : null,
        markedCorrect: questions.some((question) => question.flagged !== null)
          ? questions.filter(
              (question) => question.flagged === true && question.outcome === 'correct',
            ).length
          : null,
        checkedQuestions: questions.some((question) => question.checked !== null)
          ? questions.filter((question) => question.checked === true).length
          : null,
        checkedCorrect: questions.some((question) => question.checked !== null)
          ? questions.filter(
              (question) => question.checked === true && question.outcome === 'correct',
            ).length
          : null,
        clockShownQuestions: questions.some((question) => question.clockShown !== null)
          ? questions.filter((question) => question.clockShown === true).length
          : null,
        checkMethods: questions.some((question) => question.checkMethod)
          ? ACTIVITY_CHECK_METHODS.flatMap((method) => {
              const list = questions.filter((question) => question.checkMethod === method)
              return list.length
                ? [
                    {
                      method,
                      questions: list.length,
                      correct: list.filter((question) => question.outcome === 'correct').length,
                    },
                  ]
                : []
            })
          : null,
        struckCorrectQuestions: questions.some(
          (question) => typeof question.struckCorrect === 'boolean',
        )
          ? questions.filter((question) => question.struckCorrect === true).length
          : null,
        errorKinds: input.steps.some((fact) => fact.errorKindByChoiceId || fact.misreads?.length)
          ? ACTIVITY_ERROR_KINDS.flatMap((kind) => {
              const total = questions.filter((question) => question.errorKind === kind).length
              return total ? [{ kind, questions: total }] : []
            })
          : null,
        plan,
        subject:
          input.steps.length > 0 &&
          input.steps.every((fact) => fact.problemFamilyKey?.includes(':computacao:'))
            ? ('computacao' as const)
            : null,
        processShared,
        shareLevel,
        estimates: comCampo('estimateInBand')
          ? {
              questions: questions.filter(
                (question) => typeof question.estimateInBand === 'boolean',
              ).length,
              inBand: questions.filter((question) => question.estimateInBand === true).length,
            }
          : null,
        consultedQuestions: comCampo('consulted')
          ? questions.filter((question) => question.consulted === true).length
          : null,
        calculatorQuestions: comCampo('calculator')
          ? questions.filter((question) => question.calculator === true).length
          : null,
        skipReasons: comCampo('skipReason')
          ? ACTIVITY_SKIP_REASONS.flatMap((reason) => {
              const list = questions.filter((question) => question.skipReason === reason)
              return list.length
                ? [
                    {
                      reason,
                      questions: list.length,
                      correct: list.filter((question) => question.outcome === 'correct').length,
                    },
                  ]
                : []
            })
          : null,
        obmep: obmepSecondPhaseScore(
          questions.map((question, index) => ({
            problemFamilyKey: input.steps[index]?.problemFamilyKey ?? null,
            outcome: question.outcome,
            grade: question.grade,
          })),
        ),
      },
      [
        'checkMethods',
        'struckCorrectQuestions',
        'errorKinds',
        'plan',
        'subject',
        'processShared',
        'shareLevel',
        'estimates',
        'consultedQuestions',
        'calculatorQuestions',
        'skipReasons',
      ] as const,
    ),
  )
}

/**
 * O resultado AGREGADO de uma prova, para a equipe calibrar as questões no Admin: por revisão,
 * as entregas, a média de acertos, o tempo médio por trecho e, por questão, o acerto, o branco,
 * cada alternativa, o erro típico (a errada mais marcada, com o porquê dela), o tempo médio e
 * quantos pediram a leitura. Nunca leva perfil, tentativa nem resposta individual.
 */
const rate = z.number().min(0).max(1)
export const ActivityAssessmentResultsQuestionSchema = z.strictObject({
  number: z.number().int().positive(),
  theme: z.string().min(1).max(300),
  lesson: lessonNumber.nullable(),
  correctLetter: letter.nullable(),
  correctRate: rate,
  blankRate: rate,
  choices: z.array(z.strictObject({ letter, text: z.string().min(1).max(1_600), count })).max(26),
  typicalError: z
    .strictObject({
      /** A letra da errada mais marcada; null na questão de número (vale o texto). */
      letter: letter.nullable(),
      text: z.string().min(1).max(1_600),
      rate,
      hint: z.string().min(1).max(2_000).nullable(),
    })
    .nullable(),
  averageActiveSeconds: z.number().min(0).nullable(),
  readRate: rate.nullable(),
})
export const ActivityAssessmentResultsRevisionSchema = z.strictObject({
  // Posição na revisão publicada. Ausente em provas únicas e respostas antigas.
  variantNumber: z.number().int().min(1).max(24).optional(),
  revisionNumber: z.number().int().positive(),
  deliveries: count,
  total: count,
  averageCorrect: z.number().min(0),
  sections: z
    .array(
      z.strictObject({
        number: z.number().int().positive(),
        from: z.number().int().positive(),
        to: z.number().int().positive(),
        averageActiveSeconds: z.number().min(0).nullable(),
      }),
    )
    .max(ASSESSMENT_MAX_SECTIONS),
  questions: z.array(ActivityAssessmentResultsQuestionSchema).max(200),
  /** Arquiteto: as respostas erradas pelo tipo do engano, somadas nas entregas (nunca o processo). */
  errorKinds: z
    .array(z.strictObject({ kind: ActivityErrorKindSchema, count }))
    .max(ACTIVITY_ERROR_KINDS.length)
    .optional(),
  /** Arquiteto: as notas que as crianças se deram no item c, somadas nas entregas. */
  selfGrades: z
    .array(
      z.strictObject({
        grade: z.union([z.literal(10), z.literal(6), z.literal(2), z.literal(0)]),
        count,
      }),
    )
    .max(4)
    .optional(),
})
export const ActivityAssessmentResultsSchema = z.strictObject({
  revisions: z
    .array(ActivityAssessmentResultsRevisionSchema)
    .max(50 * 24)
    .refine((reports) => {
      const revisions = new Set(reports.map((row) => row.revisionNumber))
      const groups = new Set(
        reports.map((row) => `${row.revisionNumber}:${row.variantNumber ?? 1}`),
      )
      return revisions.size <= 50 && groups.size === reports.length
    }),
})
export type ActivityAssessmentResults = z.infer<typeof ActivityAssessmentResultsSchema>
export type ActivityAssessmentResultsRevision = z.infer<
  typeof ActivityAssessmentResultsRevisionSchema
>

const average = (values: readonly number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null

/** Monta o agregado de UMA revisão a partir das entregas encerradas (o chamador filtra). */
export function activityAssessmentResultsRevision(input: {
  revisionNumber: number
  attempts: readonly { readonly steps: readonly ActivityAssessmentStepFact[] }[]
}): ActivityAssessmentResultsRevision {
  const reports = input.attempts.map((attempt) =>
    // Sem a questão explicada: o agregado nunca lê o que a criança escreveu, desenhou ou falou.
    attempt.steps.map((fact, index) => ({ fact, question: questionOutcome(fact, index + 1) })),
  )
  const total = Math.max(0, ...reports.map((steps) => steps.length))
  const deliveries = reports.length
  const questions = Array.from({ length: total }, (_, index) => {
    const entries = reports.flatMap((steps) => (steps[index] ? [steps[index]] : []))
    const first = entries[0]
    const options = (first?.fact.choices ?? []).filter(
      (choice) => choice.id !== ASSESSMENT_BLANK_CHOICE_ID,
    )
    const counts = new Map<string, number>()
    for (const entry of entries)
      if (entry.question.answer?.letter)
        counts.set(
          entry.question.answer.letter,
          (counts.get(entry.question.answer.letter) ?? 0) + 1,
        )
    const n = entries.length || 1
    const choices = options.slice(0, 26).map((choice, k) => {
      const choiceLetter = String.fromCharCode(65 + k)
      return {
        letter: choiceLetter,
        text: clip(choice.label, 1_600),
        count: counts.get(choiceLetter) ?? 0,
      }
    })
    const correctLetter = first?.question.correctLetter ?? null
    let wrong: { letter: string | null; text: string; count: number } | undefined = choices
      .filter((choice) => choice.letter !== correctLetter && choice.count > 0)
      .sort((a, b) => b.count - a.count || a.letter.localeCompare(b.letter))[0]
    const wrongId = wrong?.letter ? options[wrong.letter.charCodeAt(0) - 65]?.id : undefined
    let hint = wrongId ? (first?.fact.feedbackByChoiceId?.[wrongId] ?? '').trim() : ''
    if (!options.length) {
      // Questão de número: o erro típico é a resposta errada mais repetida, com o que ela indica.
      const textos = new Map<string, { count: number; hint: string }>()
      for (const entry of entries)
        if (entry.question.outcome === 'wrong' && entry.question.answer) {
          const atual = textos.get(entry.question.answer.text) ?? { count: 0, hint: '' }
          textos.set(entry.question.answer.text, {
            count: atual.count + 1,
            hint: atual.hint || entry.question.errorHint || '',
          })
        }
      const topo = [...textos.entries()].sort(
        (a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]),
      )[0]
      if (topo) {
        wrong = { letter: null, text: clip(topo[0], 1_600), count: topo[1].count }
        hint = topo[1].hint.trim()
      }
    }
    const seconds = entries.flatMap((entry) =>
      entry.question.activeSeconds === null ? [] : [entry.question.activeSeconds],
    )
    const reads = entries.flatMap((entry) =>
      entry.question.readAloud === null ? [] : [entry.question.readAloud],
    )
    return {
      number: index + 1,
      theme: first?.question.theme ?? `Questão ${index + 1}`,
      lesson: first?.question.lesson ?? null,
      correctLetter,
      correctRate: entries.filter((entry) => entry.question.outcome === 'correct').length / n,
      blankRate: entries.filter((entry) => entry.question.outcome === 'blank').length / n,
      choices,
      typicalError: wrong
        ? {
            letter: wrong.letter,
            text: wrong.text,
            rate: wrong.count / n,
            hint: hint ? clip(hint, 2_000) : null,
          }
        : null,
      averageActiveSeconds: average(seconds),
      readRate: reads.length ? reads.filter((value) => value > 0).length / reads.length : null,
    }
  })
  return ActivityAssessmentResultsRevisionSchema.parse({
    revisionNumber: input.revisionNumber,
    deliveries,
    total,
    averageCorrect:
      average(
        reports.map(
          (steps) => steps.filter((entry) => entry.question.outcome === 'correct').length,
        ),
      ) ?? 0,
    sections: assessmentSections(total).map((section) => {
      const sums = reports.flatMap((steps) => {
        const part = steps.slice(section.from - 1, section.to)
        return part.length && part.every((entry) => entry.question.activeSeconds !== null)
          ? [part.reduce((sum, entry) => sum + (entry.question.activeSeconds ?? 0), 0)]
          : []
      })
      return { ...section, averageActiveSeconds: average(sums) }
    }),
    questions,
    ...(() => {
      const all = reports.flat()
      const kinds = ACTIVITY_ERROR_KINDS.flatMap((kind) => {
        const total = all.filter((entry) => entry.question.errorKind === kind).length
        return total ? [{ kind, count: total }] : []
      })
      const grades = ([10, 6, 2, 0] as const).flatMap((grade) => {
        const total = all.filter(
          (entry) =>
            entry.fact.kind === 'justification' &&
            entry.question.outcome !== 'blank' &&
            entry.fact.response?.selfGrade === grade,
        ).length
        return total ? [{ grade, count: total }] : []
      })
      return {
        ...(kinds.length ? { errorKinds: kinds } : {}),
        ...(grades.length ? { selfGrades: grades } : {}),
      }
    })(),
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

/** Para o adulto que acompanha. A criança lê a frase da faixa dela, na lista de avaliações do Kids. */
export const ASSESSMENT_NOVELTY_TEXT: Record<AssessmentNovelty, string> = {
  fresh: 'Problemas que ainda não tinham aparecido.',
  mixed: 'Parte dos problemas já tinha aparecido. Compare os resultados com cuidado.',
  practice: 'Estes problemas já tinham aparecido. Vale como treino.',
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
