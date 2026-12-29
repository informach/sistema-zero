import { z } from 'zod'

/**
 * A Saúde do curso (proposta de melhoria do admin, Lote 11): por aula, quem chegou, quem
 * terminou, as dúvidas (e o minuto mais citado) e quem baixou o material; no curso, quem voltou
 * depois de 30 dias. Valores ou complementos com menos de 10 pessoas não aparecem (o subconjunto vem `null`).
 */

export const COURSE_HEALTH_PRIVACY_FLOOR = 10
/** Quantos dias de dúvidas a saúde lê (o mesmo período da triagem). */
export const COURSE_HEALTH_QUESTION_DAYS = 180
/** "Voltou": teve atividade no curso pelo menos 30 dias depois da primeira. */
export const COURSE_HEALTH_RETURN_DAYS = 30

const uuid = z.string().uuid()
const count = z.number().int().min(0).nullable()
const rate = z.number().min(0).max(1).nullable()

export const courseHealthLessonSchema = z
  .object({
    lessonId: uuid,
    title: z.string(),
    moduleTitle: z.string(),
    /** Quem abriu ou concluiu a aula. */
    reached: count,
    /** Quem concluiu a aula. */
    completed: count,
    /** Concluíram ÷ começaram o curso. */
    completedRate: rate,
    /** Perguntas feitas na aula no período (cada mensagem que abriu uma pergunta). */
    questions: count,
    busiestMinute: z
      .object({ minute: z.number().int().min(0), questions: z.number().int().min(1) })
      .strict()
      .nullable(),
    hasMaterials: z.boolean(),
    /** Concluintes que baixaram algum material obrigatório da revisão atual. */
    downloaded: count,
    /** Os mesmos concluintes qualificados que formam a população do material. */
    completedForMaterials: count,
  })
  .strict()
export type CourseHealthLesson = z.infer<typeof courseHealthLessonSchema>

export const courseHealthViewSchema = z
  .object({
    courseId: uuid,
    title: z.string(),
    starters: count,
    finishers: count,
    /** Quem concluiu a primeira aula há 30 dias ou mais (a base da volta). */
    eligibleForReturn: count,
    returned: count,
    returnRate: rate,
    /** Marco global de início da coleta; null quando não existe um marco comprovado. */
    downloadsSince: z.string().datetime().nullable(),
    /** The conversations source must be canonical; a hold does not hide independent learning facts. */
    questionsState: z.enum(['available', 'unavailable']),
    lessons: z.array(courseHealthLessonSchema),
  })
  .strict()
export type CourseHealthView = z.infer<typeof courseHealthViewSchema>

/** O número com o piso de privacidade. */
export function healthCount(value: number): number | null {
  return value >= COURSE_HEALTH_PRIVACY_FLOOR ? value : null
}

/** A visible subset must not disclose a positive complementary group below the floor. */
export function healthSubsetCount(part: number, whole: number): number | null {
  if (
    !Number.isInteger(part) ||
    !Number.isInteger(whole) ||
    part < 0 ||
    part > whole ||
    healthCount(whole) === null
  )
    return null
  const complement = whole - part
  return complement > 0 && complement < COURSE_HEALTH_PRIVACY_FLOOR ? null : healthCount(part)
}

/** Ratios follow the same disclosure rule and never clamp an invalid population. */
export function healthRate(part: number | null, whole: number | null): number | null {
  if (part === null || whole === null || whole === 0 || healthSubsetCount(part, whole) === null)
    return null
  return part / whole
}

export interface CourseHealthHighlight {
  kind: 'queda' | 'duvidas' | 'material' | 'volta'
  lessonId: string | null
  text: string
}

const percent = (value: number) => `${Math.round(value * 100)}%`

function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = String(seconds % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** O minuto do vídeo como faixa de tempo: o minuto 3 é "entre 3:00 e 3:59". */
export function minuteRangeLabel(minute: number): string {
  return `entre ${clock(minute * 60)} e ${clock(minute * 60 + 59)}`
}

/**
 * "O que olhar primeiro": regras simples sobre os números que aparecem (nunca sobre os que o
 * piso escondeu), no máximo três, a mais forte de cada tipo.
 */
export function courseHealthHighlights(view: CourseHealthView): CourseHealthHighlight[] {
  const highlights: CourseHealthHighlight[] = []
  // A maior queda entre uma aula e a seguinte (15 pontos ou mais).
  let drop: { lesson: CourseHealthLesson; points: number } | null = null
  for (let index = 1; index < view.lessons.length; index += 1) {
    const before = view.lessons[index - 1]?.completedRate
    const lesson = view.lessons[index]
    if (!lesson || before == null || lesson.completedRate === null) continue
    const points = before - lesson.completedRate
    if (points >= 0.15 && (!drop || points > drop.points)) drop = { lesson, points }
  }
  if (drop)
    highlights.push({
      kind: 'queda',
      lessonId: drop.lesson.lessonId,
      text: `Na aula "${drop.lesson.title}", ${percent(drop.points)} a menos de quem começou o curso chega ao fim do que na aula anterior.`,
    })
  // A aula com mais dúvidas (5 ou mais), com o minuto mais citado.
  const asked = view.lessons
    .filter(
      (lesson): lesson is CourseHealthLesson & { questions: number } => lesson.questions !== null,
    )
    .sort((a, b) => b.questions - a.questions)[0]
  if (asked && asked.questions >= 5)
    highlights.push({
      kind: 'duvidas',
      lessonId: asked.lessonId,
      text: asked.busiestMinute
        ? `A aula "${asked.title}" tem ${asked.questions} dúvidas; ${asked.busiestMinute.questions} delas ${minuteRangeLabel(asked.busiestMinute.minute)} do vídeo.`
        : `A aula "${asked.title}" tem ${asked.questions} dúvidas.`,
    })
  // A hidden count can mean a small numerator OR small complement: infer no behavior from null.
  const shareOf = (lesson: CourseHealthLesson): number | null => {
    const base = lesson.completedForMaterials
    if (view.downloadsSince === null || !lesson.hasMaterials || base === null) return null
    if (lesson.downloaded === null) return null
    return lesson.downloaded / base
  }
  const material = view.lessons
    .map((lesson) => ({ lesson, share: shareOf(lesson) }))
    .filter((entry): entry is { lesson: CourseHealthLesson; share: number } => entry.share !== null)
    .filter((entry) => entry.share < 0.3)
    .sort((a, b) => a.share - b.share)[0]?.lesson
  if (material)
    highlights.push({
      kind: 'material',
      lessonId: material.lessonId,
      text: `Pouca gente baixa o material da aula "${material.title}".`,
    })
  if (view.returnRate !== null && view.returnRate < 0.2)
    highlights.push({
      kind: 'volta',
      lessonId: null,
      text: `Só ${percent(view.returnRate)} voltaram ao curso 30 dias depois da primeira aula concluída.`,
    })
  return highlights.slice(0, 3)
}
