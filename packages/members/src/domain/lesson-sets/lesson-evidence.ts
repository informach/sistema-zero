import type {
  LessonEvidenceLesson,
  LessonEvidenceObjective,
  LessonEvidenceRequest,
  LessonEvidenceResponse,
  ProfileLessonEvidence,
} from '@sistemazero/core/lesson-sets'
import { type LessonSetCourseRecord, lessonOnAir, lessonSetCourseEligible } from './lesson-set'

/**
 * As evidências de vários perfis (Famílias e Escolas, lote 18; contrato
 * `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seção 3). A resposta é montada aqui, PURA,
 * a partir das linhas que o repositório (só `select`) leu. Nada do que a 3.5 proíbe chega até aqui:
 * o repositório devolve só datas, contagens, ids e a estrutura publicada, e desta só sai o `label`
 * de cada objetivo (nunca a regra, a dica nem o gabarito).
 */

/** Uma aula pedida que ainda existe, com o curso e a estrutura publicada de AGORA. */
export interface LessonEvidenceLessonRow {
  id: string
  title: string
  course: Pick<LessonSetCourseRecord, 'id' | 'status' | 'audience' | 'learner' | 'modality'>
  isPublished: boolean
  archived: boolean
  /** O módulo da aula foi arquivado (a aula sai do ar junto). */
  moduleArchived: boolean
  /** `lesson_structures.sections` (pode faltar: aula sem estrutura). Lido sem confiar na forma. */
  sections: unknown
  /** Os blocos de quiz ativos da aula (`kind = 'quiz'`, fora do arquivo). */
  quizBlockIds: string[]
}

/** Os fatos lidos até o corte, já agregados no banco (nenhuma linha de verificação inteira). */
export interface LessonEvidenceFacts {
  /** A primeira conclusão de cada aula (`lesson_completions`). */
  completions: { profileId: string; lessonId: string; completedAt: Date }[]
  /** Quantas verificações do projeto e a última, por perfil, aula e parte. */
  verifications: {
    profileId: string
    lessonId: string
    sectionId: string | null
    count: number
    lastAt: Date
  }[]
  /** A primeira vez que cada objetivo passou e as verificações da parte até ela, inclusive. */
  passes: {
    profileId: string
    lessonId: string
    sectionId: string
    checkId: string
    passedAt: Date
    tries: number
  }[]
  /** Por perfil e bloco de quiz: a melhor nota, se passou, a primeira aprovação e as tentativas. */
  quizzes: {
    profileId: string
    blockId: string
    best: number
    passed: boolean
    firstPassedAt: Date | null
    attempts: number
  }[]
  /** Existe linha em `lesson_navigation` (estado, sem corte). */
  opened: { profileId: string; lessonId: string }[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const key = (...parts: string[]) => parts.map((part) => part.toLowerCase()).join('|')

/**
 * Os objetivos das partes da estrutura publicada (`completion.projectChecks`), JavaScript e Python:
 * só `{ sectionId, checkId, label, optional }`. A regra, a dica e as habilidades ficam no banco.
 */
export function lessonEvidenceObjectives(sections: unknown): LessonEvidenceObjective[] {
  if (!Array.isArray(sections)) return []
  const out: LessonEvidenceObjective[] = []
  const seen = new Set<string>()
  for (const section of sections) {
    if (!isRecord(section) || typeof section.id !== 'string') continue
    const completion = section.completion
    if (!isRecord(completion) || !Array.isArray(completion.projectChecks)) continue
    for (const check of completion.projectChecks) {
      if (!isRecord(check) || typeof check.id !== 'string' || typeof check.label !== 'string')
        continue
      const id = key(section.id, check.id)
      if (seen.has(id)) continue
      seen.add(id)
      out.push({
        sectionId: section.id,
        checkId: check.id,
        label: check.label,
        optional: check.optional === true,
      })
    }
  }
  return out
}

/**
 * As aulas que existem são de UM curso Kids de crianças, gravado (3.2). Assim nunca se lê o curso
 * para pais do responsável nem o progresso adulto. Nenhuma aula existente (todas apagadas) passa.
 */
export function lessonEvidenceCourseAllowed(lessons: readonly LessonEvidenceLessonRow[]): boolean {
  const courses = new Map(lessons.map((lesson) => [lesson.course.id, lesson.course]))
  if (courses.size > 1) return false
  const [course] = courses.values()
  return course === undefined || lessonSetCourseEligible(course)
}

const iso = (date: Date) => date.toISOString()

function emptyProfileLesson(lessonId: string): ProfileLessonEvidence {
  return {
    lessonId,
    opened: false,
    completedAt: null,
    verifications: 0,
    lastVerificationAt: null,
    objectives: [],
    quiz: { passed: 0, scoreSum: 0, attempts: 0, passedAt: null },
  }
}

/** Contagem inteira ≥ 0 (o fio do core recusa outra coisa). */
function count(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
}

/**
 * A resposta da rota (3.4), na ordem pedida: uma aula por aula pedida e um perfil por perfil
 * pedido, cada perfil com uma entrada por aula. A aula que não existe mais volta `available:
 * false, title: null`; a indisponível volta zerada e com as listas vazias. Datas depois do corte
 * são descartadas também aqui (defesa: o repositório já corta).
 */
export function buildLessonEvidence(
  rows: { lessons: readonly LessonEvidenceLessonRow[]; facts: LessonEvidenceFacts },
  request: Required<LessonEvidenceRequest>,
): LessonEvidenceResponse {
  const untilMs = Date.parse(request.until)
  const within = (date: Date | null | undefined): date is Date =>
    date instanceof Date && Number.isFinite(date.getTime()) && date.getTime() <= untilMs
  const byLesson = new Map(rows.lessons.map((lesson) => [lesson.id.toLowerCase(), lesson]))

  const lessons: (LessonEvidenceLesson & { quizBlockIds: string[] })[] = request.lessonIds.map(
    (lessonId) => {
      const row = byLesson.get(lessonId.toLowerCase())
      if (!row)
        return {
          lessonId,
          title: null,
          available: false,
          objectives: [],
          quizzes: 0,
          quizBlockIds: [],
        }
      const available = lessonOnAir(row, row.course)
      const quizBlockIds = available
        ? [...new Set(row.quizBlockIds.map((id) => id.toLowerCase()))]
        : []
      return {
        lessonId,
        title: row.title,
        available,
        objectives: available ? lessonEvidenceObjectives(row.sections) : [],
        quizzes: quizBlockIds.length,
        quizBlockIds,
      }
    },
  )

  const completions = new Map<string, Date>()
  for (const row of rows.facts.completions) {
    if (!within(row.completedAt)) continue
    const k = key(row.profileId, row.lessonId)
    const known = completions.get(k)
    if (!known || row.completedAt < known) completions.set(k, row.completedAt)
  }
  const lessonVerifications = new Map<string, { count: number; lastAt: Date | null }>()
  const sectionVerifications = new Map<string, number>()
  for (const row of rows.facts.verifications) {
    const lessonKey = key(row.profileId, row.lessonId)
    const current = lessonVerifications.get(lessonKey) ?? { count: 0, lastAt: null }
    current.count += count(row.count)
    if (within(row.lastAt) && (current.lastAt === null || row.lastAt > current.lastAt))
      current.lastAt = row.lastAt
    lessonVerifications.set(lessonKey, current)
    if (row.sectionId !== null) {
      const sectionKey = key(row.profileId, row.lessonId, row.sectionId)
      sectionVerifications.set(
        sectionKey,
        (sectionVerifications.get(sectionKey) ?? 0) + count(row.count),
      )
    }
  }
  const passes = new Map<string, { passedAt: Date; tries: number }>()
  for (const row of rows.facts.passes) {
    if (!within(row.passedAt)) continue
    const k = key(row.profileId, row.lessonId, row.sectionId, row.checkId)
    const known = passes.get(k)
    if (!known || row.passedAt < known.passedAt)
      passes.set(k, { passedAt: row.passedAt, tries: count(row.tries) })
  }
  const quizzes = new Map<string, LessonEvidenceFacts['quizzes'][number]>()
  for (const row of rows.facts.quizzes) quizzes.set(key(row.profileId, row.blockId), row)
  const opened = new Set(rows.facts.opened.map((row) => key(row.profileId, row.lessonId)))

  const profiles = request.profileIds.map((profileId) => ({
    profileId,
    lessons: lessons.map((lesson): ProfileLessonEvidence => {
      if (!lesson.available) return emptyProfileLesson(lesson.lessonId)
      const lessonKey = key(profileId, lesson.lessonId)
      const completedAt = completions.get(lessonKey) ?? null
      const verifications = lessonVerifications.get(lessonKey)
      const objectives = lesson.objectives.map((objective) => {
        const pass = passes.get(
          key(profileId, lesson.lessonId, objective.sectionId, objective.checkId),
        )
        return {
          sectionId: objective.sectionId,
          checkId: objective.checkId,
          passedAt: pass ? iso(pass.passedAt) : null,
          tries: pass
            ? pass.tries
            : (sectionVerifications.get(key(profileId, lesson.lessonId, objective.sectionId)) ?? 0),
        }
      })
      let passed = 0
      let scoreSum = 0
      let attempts = 0
      let lastPass: Date | null = null
      for (const blockId of lesson.quizBlockIds) {
        const quiz = quizzes.get(key(profileId, blockId))
        if (!quiz) continue
        attempts += count(quiz.attempts)
        scoreSum += Math.min(100, count(quiz.best))
        if (quiz.passed && within(quiz.firstPassedAt)) {
          passed++
          if (lastPass === null || quiz.firstPassedAt > lastPass) lastPass = quiz.firstPassedAt
        }
      }
      const allPassed = lesson.quizBlockIds.length > 0 && passed === lesson.quizBlockIds.length
      return {
        lessonId: lesson.lessonId,
        opened: opened.has(lessonKey),
        completedAt: completedAt ? iso(completedAt) : null,
        verifications: verifications?.count ?? 0,
        lastVerificationAt: verifications?.lastAt ? iso(verifications.lastAt) : null,
        objectives,
        quiz: {
          passed,
          scoreSum,
          attempts,
          passedAt: allPassed && lastPass ? iso(lastPass) : null,
        },
      }
    }),
  }))

  return {
    until: request.until,
    lessons: lessons.map(({ quizBlockIds: _quizBlockIds, ...lesson }) => lesson),
    profiles,
  }
}
