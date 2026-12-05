import {
  LESSON_EVIDENCE_TIMELINE_MAX,
  type LessonEvidenceLesson,
  type LessonEvidenceObjective,
  type LessonEvidenceResponse,
  type LessonEvidenceTimelineEvent,
  type LessonEvidenceTimelineKind,
  type ParsedLessonEvidenceRequest,
  type ProfileEvidence,
  type ProfileLessonEvidence,
} from '@sistemazero/core/lesson-sets'
import { SKILL_IDS, type SkillId } from '@sistemazero/core/skills'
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
  /**
   * A primeira conclusão de cada aula (`lesson_completions`). `lastCompletedAt` (revisão da E6): a
   * passada mais nova até o corte (`last_completed_at`); ausente quando só a primeira é conhecida ou
   * quando a mais nova veio depois do corte.
   */
  completions: { profileId: string; lessonId: string; completedAt: Date; lastCompletedAt?: Date }[]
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

/**
 * Sistema Zero Escola, E6 ("Feita antes"): tira dos fatos o que cada perfil fez antes de receber a
 * atividade da escola (`hidden`: perfil → instante em que recebeu), para quem a família NÃO deixou
 * compartilhar. É conservador: o que não tem data (a navegação, o quiz sem aprovação) só fica se o
 * perfil tem outro fato da aula depois de receber, e a verificação fica só quando a última veio
 * depois (a contagem dela pode incluir as de antes, já que o banco devolve o total agregado).
 *
 * Revisão: a conclusão é única por perfil e aula, então quem fez em casa antes e refez na aula depois
 * de receber tem a primeira data antes. Ela conta quando há uma passada (`lastCompletedAt`) depois de
 * receber, e a data que vai para a escola é a dessa passada (a escola não fica sabendo da de antes).
 */
export function hideFactsBeforeAssignment(
  facts: LessonEvidenceFacts,
  hidden: ReadonlyMap<string, Date>,
  quizLessons: ReadonlyMap<string, string>,
): LessonEvidenceFacts {
  if (hidden.size === 0) return facts
  const after = (profileId: string, at: Date) => {
    const since = hidden.get(profileId)
    return since === undefined || at.getTime() >= since.getTime()
  }
  const completions = facts.completions.flatMap((row) => {
    if (after(row.profileId, row.completedAt)) return [row]
    if (row.lastCompletedAt && after(row.profileId, row.lastCompletedAt))
      return [{ ...row, completedAt: row.lastCompletedAt }]
    return []
  })
  const verifications = facts.verifications.filter((row) => after(row.profileId, row.lastAt))
  const passes = facts.passes.filter((row) => after(row.profileId, row.passedAt))
  const quizzes = facts.quizzes.filter(
    (row) =>
      !hidden.has(row.profileId) ||
      (row.firstPassedAt !== null && after(row.profileId, row.firstPassedAt)),
  )
  const touched = new Set<string>()
  for (const row of [...completions, ...verifications, ...passes])
    touched.add(`${row.profileId}:${row.lessonId}`)
  for (const row of quizzes) {
    const lessonId = quizLessons.get(row.blockId)
    if (lessonId) touched.add(`${row.profileId}:${lessonId}`)
  }
  const opened = facts.opened.filter(
    (row) => !hidden.has(row.profileId) || touched.has(`${row.profileId}:${row.lessonId}`),
  )
  return { completions, verifications, passes, quizzes, opened }
}

/**
 * Lote 19 (contrato `docs/familias-e-escolas/contratos/lote-19-area.md`, seção 6.2): um registro da
 * linha do tempo como o leitor o devolve. Só a data, a aula, o tipo e um booleano: a verificação
 * passou inteira (`bool_and` dos resultados), o quiz foi aprovado, a conclusão é sempre `true`.
 */
export interface LessonEvidenceTimelineRow {
  at: Date
  lessonId: string
  kind: LessonEvidenceTimelineKind
  passed: boolean
}

/**
 * Lote 19: o que a montagem acrescenta ao perfil, só quando o pedido trouxe `timelineSince` ou
 * `skillsSince`. `timeline.cut` diz que alguma das três leituras bateu no teto (havia mais).
 */
export interface LessonEvidenceExtras {
  timeline?: { rows: readonly LessonEvidenceTimelineRow[]; cut: boolean }
  skills?: readonly { skill: SkillId; times: number }[]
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

/** A ordem do mesmo instante: a verificação antes da conclusão que ela causou, o quiz por último. */
const TIMELINE_ORDER: Readonly<Record<LessonEvidenceTimelineKind, number>> = {
  verificou: 0,
  concluiu: 1,
  quiz: 2,
}

/**
 * Lote 19: a linha do tempo de UM perfil, pura. Só as aulas no ar do pedido e só o que aconteceu de
 * `since` até `until` (as duas pontas incluídas); em ordem de tempo e, acima de
 * `LESSON_EVIDENCE_TIMELINE_MAX`, os 200 mais novos, com `timelineTruncated`.
 */
export function lessonEvidenceTimeline(
  rows: readonly LessonEvidenceTimelineRow[],
  window: { since: string; until: string; lessonIds: readonly string[]; cut: boolean },
): { timeline: LessonEvidenceTimelineEvent[]; timelineTruncated: boolean } {
  const sinceMs = Date.parse(window.since)
  const untilMs = Date.parse(window.until)
  const lessons = new Set(window.lessonIds.map((id) => id.toLowerCase()))
  const kept = rows
    .filter((row) => {
      const ms = row.at instanceof Date ? row.at.getTime() : Number.NaN
      return (
        Number.isFinite(ms) &&
        ms >= sinceMs &&
        ms <= untilMs &&
        lessons.has(row.lessonId.toLowerCase())
      )
    })
    .sort(
      (a, b) =>
        a.at.getTime() - b.at.getTime() ||
        TIMELINE_ORDER[a.kind] - TIMELINE_ORDER[b.kind] ||
        a.lessonId.localeCompare(b.lessonId),
    )
  return {
    timeline: kept.slice(-LESSON_EVIDENCE_TIMELINE_MAX).map((row) => ({
      at: iso(row.at),
      lessonId: row.lessonId.toLowerCase(),
      kind: row.kind,
      passed: row.kind === 'concluiu' ? true : row.passed === true,
    })),
    timelineTruncated: window.cut || kept.length > LESSON_EVIDENCE_TIMELINE_MAX,
  }
}

/** Lote 19: só as habilidades com pelo menos uma vez, da mais praticada (empate na ordem do Mapa). */
function skillTimes(
  counts: readonly { skill: SkillId; times: number }[],
): { skill: SkillId; times: number }[] {
  return counts
    .filter(
      (item) =>
        SKILL_IDS.includes(item.skill) && Number.isSafeInteger(item.times) && item.times > 0,
    )
    .sort((a, b) => b.times - a.times || SKILL_IDS.indexOf(a.skill) - SKILL_IDS.indexOf(b.skill))
    .map((item) => ({ skill: item.skill, times: item.times }))
}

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
 *
 * Lote 19: com `timelineSince` (um perfil só, a régua do core garante), o perfil ganha `timeline`
 * e `timelineTruncated`; com `skillsSince`, `skills`. Sem os dois, a resposta é a do lote 18, chave
 * por chave.
 */
export function buildLessonEvidence(
  rows: {
    lessons: readonly LessonEvidenceLessonRow[]
    facts: LessonEvidenceFacts
    extras?: LessonEvidenceExtras
  },
  request: ParsedLessonEvidenceRequest,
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

  const onAir = lessons.filter((lesson) => lesson.available).map((lesson) => lesson.lessonId)
  const profiles = request.profileIds.map(
    (profileId): ProfileEvidence => ({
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
              : (sectionVerifications.get(key(profileId, lesson.lessonId, objective.sectionId)) ??
                0),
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
    }),
  )

  // Lote 19: os campos novos, só quando pedidos (a régua do core garante um perfil só).
  const first = profiles[0]
  const { timelineSince, skillsSince } = request
  if (first && typeof timelineSince === 'string') {
    const read = lessonEvidenceTimeline(rows.extras?.timeline?.rows ?? [], {
      since: timelineSince,
      until: request.until,
      lessonIds: onAir,
      cut: rows.extras?.timeline?.cut === true,
    })
    first.timeline = read.timeline
    first.timelineTruncated = read.timelineTruncated
  }
  if (first && typeof skillsSince === 'string') first.skills = skillTimes(rows.extras?.skills ?? [])

  return {
    until: request.until,
    lessons: lessons.map(({ quizBlockIds: _quizBlockIds, ...lesson }) => lesson),
    profiles,
  }
}
