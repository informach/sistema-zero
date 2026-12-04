import { z } from 'zod'

/**
 * Dúvidas das aulas (proposta de melhoria do admin, Lote 10). A pergunta privada que a pessoa
 * faz na aula guarda o segundo do vídeo; a equipe junta as perguntas parecidas de uma aula em
 * grupos (pela janela de minutos e pelo assunto que ela escreve, sem IA) e decide: explicação
 * coletiva, corrigir a aula ou sem mudança. Explicação e correção viram item na Publicação.
 */

export const LESSON_QUESTION_DECISIONS = ['explicacao', 'correcao', 'sem_mudanca'] as const
export type LessonQuestionDecision = (typeof LESSON_QUESTION_DECISIONS)[number]

export const LESSON_QUESTION_DECISION_LABELS: Record<LessonQuestionDecision, string> = {
  explicacao: 'Explicação coletiva',
  correcao: 'Corrigir a aula',
  sem_mudanca: 'Sem mudança',
}

/** O segundo do vídeo vale até 24 horas; acima disso é lixo. */
export const LESSON_QUESTION_MAX_SECOND = 86_400
/** Quantas semanas a contagem "antes e depois" mostra. */
export const LESSON_QUESTION_WEEKS = 12
/** Quantos dias de perguntas a triagem lê. */
export const LESSON_QUESTION_WINDOW_DAYS = 180
export const LESSON_QUESTION_GROUP_MAX = 100

const uuid = z.string().uuid()
const instant = z.string().datetime()
const second = z.number().int().min(0).max(LESSON_QUESTION_MAX_SECOND)
const person = z.object({ userId: uuid, name: z.string() }).strict()

/** Uma aula com perguntas no período: quantas no total e quantas ainda sem grupo. */
export const lessonQuestionLessonSchema = z
  .object({
    lessonId: uuid,
    lessonTitle: z.string(),
    courseId: uuid,
    courseTitle: z.string(),
    audience: z.enum(['kids', 'adult']),
    total: z.number().int().min(0),
    open: z.number().int().min(0),
    oldestOpenAt: instant.nullable(),
  })
  .strict()
export type LessonQuestionLesson = z.infer<typeof lessonQuestionLessonSchema>
export const lessonQuestionLessonListSchema = z
  .object({ lessons: z.array(lessonQuestionLessonSchema) })
  .strict()

/**
 * A pergunta como a triagem vê: o texto, a parte da aula e o minuto, sem o nome de quem perguntou
 * (a resposta individual continua em Recados, pela conversa). Cada mensagem da pessoa é uma
 * pergunta.
 */
export const lessonQuestionViewSchema = z
  .object({
    messageId: uuid,
    conversationId: uuid,
    sectionTitle: z.string().nullable(),
    body: z.string(),
    videoSecond: second.nullable(),
    createdAt: instant,
    answered: z.boolean(),
    groupId: uuid.nullable(),
  })
  .strict()
export type LessonQuestionView = z.infer<typeof lessonQuestionViewSchema>

export const lessonQuestionWeekSchema = z
  .object({ weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), count: z.number().int().min(0) })
  .strict()

export const lessonQuestionGroupViewSchema = z
  .object({
    id: uuid,
    lessonId: uuid,
    courseId: uuid,
    subject: z.string(),
    startSecond: second.nullable(),
    endSecond: second.nullable(),
    questionCount: z.number().int().min(0),
    decision: z.enum(LESSON_QUESTION_DECISIONS).nullable(),
    decidedBy: person.nullable(),
    decidedAt: instant.nullable(),
    editorialItemId: uuid.nullable(),
    /** Quando a explicação ou a correção foi publicada (o item da Publicação fechou). */
    publishedAt: instant.nullable(),
    /** Perguntas novas na mesma aula e janela de minutos, por semana (a mais antiga primeiro). */
    weekly: z.array(lessonQuestionWeekSchema),
    version: z.number().int().positive(),
    createdBy: person,
    createdAt: instant,
  })
  .strict()
export type LessonQuestionGroupView = z.infer<typeof lessonQuestionGroupViewSchema>

/** Stable keyset order: video second (null last), original PG microseconds, message ID. */
export const LESSON_QUESTION_PAGE_DEFAULT = 100
export const LESSON_QUESTION_PAGE_MAX = 500
export const lessonQuestionCursorSchema = z.strictObject({
  lessonId: uuid,
  videoSecond: second.nullable(),
  createdAt: z.string().datetime({ precision: 6 }),
  messageId: uuid,
})
export type LessonQuestionCursor = z.infer<typeof lessonQuestionCursorSchema>
const encodedCursor = z
  .string()
  .min(1)
  .max(400)
  .transform((value, context): unknown => {
    try {
      return JSON.parse(value)
    } catch {
      context.addIssue({ code: 'custom', message: 'Cursor de perguntas inválido.' })
      return z.NEVER
    }
  })
  .pipe(lessonQuestionCursorSchema)
export const lessonQuestionPageQuerySchema = z.strictObject({
  after: encodedCursor.nullable().default(null),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(LESSON_QUESTION_PAGE_MAX)
    .default(LESSON_QUESTION_PAGE_DEFAULT),
})
export type LessonQuestionPageInput = z.infer<typeof lessonQuestionPageQuerySchema>
export const lessonQuestionPageSchema = z.strictObject({
  items: z.array(lessonQuestionViewSchema),
  nextCursor: lessonQuestionCursorSchema.nullable(),
})
export type LessonQuestionPage = z.infer<typeof lessonQuestionPageSchema>
export function lessonQuestionCursorFor(
  lessonId: string,
  question: Pick<LessonQuestionView, 'videoSecond' | 'createdAt' | 'messageId'>,
): LessonQuestionCursor {
  // Older application fixtures use ISO milliseconds. Never round an existing PG microsecond.
  const createdAt = question.createdAt.replace(
    /\.(\d{3})Z$/,
    (_match, millis: string) => `.${millis}000Z`,
  )
  return lessonQuestionCursorSchema.parse({
    lessonId,
    videoSecond: question.videoSecond,
    createdAt,
    messageId: question.messageId,
  })
}

export const lessonQuestionDetailSchema = z
  .object({
    lesson: lessonQuestionLessonSchema,
    questions: z.array(lessonQuestionViewSchema),
    nextCursor: lessonQuestionCursorSchema.nullable(),
    groups: z.array(lessonQuestionGroupViewSchema),
  })
  .strict()
export type LessonQuestionDetail = z.infer<typeof lessonQuestionDetailSchema>

const subject = z.string().trim().min(3, 'Escreva o assunto com pelo menos 3 letras.').max(200)
const messageIds = z
  .array(uuid)
  .max(LESSON_QUESTION_GROUP_MAX)
  .refine((ids) => new Set(ids).size === ids.length, {
    message: 'A mesma pergunta aparece duas vezes.',
  })

export const lessonQuestionGroupInputSchema = z
  .object({
    lessonId: uuid,
    subject,
    messageIds: messageIds.refine((ids) => ids.length > 0, {
      message: 'Escolha pelo menos uma pergunta.',
    }),
  })
  .strict()
export type LessonQuestionGroupInput = z.infer<typeof lessonQuestionGroupInputSchema>

export const lessonQuestionGroupPatchSchema = z
  .object({
    version: z.number().int().positive(),
    subject: subject.optional(),
    addMessageIds: messageIds.optional(),
    removeMessageIds: messageIds.optional(),
  })
  .strict()
export type LessonQuestionGroupPatch = z.infer<typeof lessonQuestionGroupPatchSchema>

export const lessonQuestionDecisionInputSchema = z
  .object({ version: z.number().int().positive(), decision: z.enum(LESSON_QUESTION_DECISIONS) })
  .strict()

export const LESSON_QUESTION_ERROR_STATUS = {
  LESSON_QUESTION_GROUP_NOT_FOUND: 404,
  LESSON_QUESTION_LESSON_NOT_FOUND: 404,
  LESSON_QUESTION_CONFLICT: 409,
  LESSON_QUESTION_INPUT_INVALID: 400,
} as const
export type LessonQuestionErrorCode = keyof typeof LESSON_QUESTION_ERROR_STATUS

/** "3:05" (minuto e segundo do vídeo); com hora, "1:02:05". */
export function videoTimeLabel(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  const h = Math.floor(whole / 3600)
  const m = Math.floor((whole % 3600) / 60)
  const s = String(whole % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** A janela de minutos do grupo, a partir dos segundos das perguntas que têm minuto. */
export function secondsWindow(seconds: readonly (number | null)[]): {
  startSecond: number | null
  endSecond: number | null
} {
  const known = seconds.filter((value): value is number => value !== null)
  if (known.length === 0) return { startSecond: null, endSecond: null }
  return { startSecond: Math.min(...known), endSecond: Math.max(...known) }
}
