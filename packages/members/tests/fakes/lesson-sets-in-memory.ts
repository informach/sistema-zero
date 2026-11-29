import { randomUUID } from 'node:crypto'
import type { JourneyLevelSlug } from '@sistemazero/core/journey'
import type { LessonSection } from '@sistemazero/core/learning'
import type { LessonSetStatus } from '@sistemazero/core/lesson-sets'
import type { Logger } from '@sistemazero/core/logging'
import { JourneyLevelsService } from '../../src/application/lesson-sets/journey-levels.service'
import { LessonEvidenceService } from '../../src/application/lesson-sets/lesson-evidence.service'
import { LessonSetAdminService } from '../../src/application/lesson-sets/lesson-set-admin.service'
import { LessonSetCatalogService } from '../../src/application/lesson-sets/lesson-set-catalog.service'
import type {
  LessonEvidenceFacts,
  LessonEvidenceLessonRow,
  LessonEvidenceTimelineRow,
} from '../../src/domain/lesson-sets/lesson-evidence'
import type {
  LessonSetCourseRecord,
  LessonSetOutlineLesson,
  LessonSetRecord,
} from '../../src/domain/lesson-sets/lesson-set'
import type { SkillFacts } from '../../src/domain/ports/learning-repository.port'
import type {
  JourneyLevelsReader,
  LessonEvidenceReader,
} from '../../src/domain/ports/lesson-evidence-reader.port'
import type {
  LessonSetChanges,
  LessonSetRepository,
} from '../../src/domain/ports/lesson-set-repository.port'
import { silentLogger } from './in-memory'

/**
 * Os falsos em memória dos conjuntos de aulas e das evidências (lote 18). O conteúdo (cursos,
 * módulos, aulas, estruturas, quizzes) e os conjuntos moram juntos em `LessonSetsContent`, para que
 * apagar uma aula a tire dos conjuntos como a FK em cascata faz no Postgres. O leitor das evidências
 * guarda as linhas CRUAS (com o projeto, as regras e as respostas) e agrega como o SQL: é o que
 * prova que nada disso chega à resposta.
 */

interface FakeModule {
  id: string
  courseId: string
  sortOrder: number
  archived: boolean
}

interface FakeLesson {
  id: string
  courseId: string
  moduleId: string
  title: string
  sortOrder: number
  isPublished: boolean
  archived: boolean
}

export class LessonSetsContent {
  readonly courses = new Map<string, LessonSetCourseRecord>()
  readonly modules = new Map<string, FakeModule>()
  readonly lessons = new Map<string, FakeLesson>()
  readonly sections = new Map<string, LessonSection[]>()
  readonly quizBlocks: { id: string; lessonId: string; archived: boolean }[] = []
  readonly sets = new Map<string, LessonSetRecord>()

  addCourse(fields: Partial<LessonSetCourseRecord> & { title: string }): LessonSetCourseRecord {
    const course: LessonSetCourseRecord = {
      id: randomUUID(),
      slug: fields.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      status: 'published',
      audience: 'kids',
      learner: 'child',
      modality: 'recorded',
      ...fields,
    }
    this.courses.set(course.id, course)
    return course
  }

  addModule(courseId: string, sortOrder: number, archived = false): string {
    const id = randomUUID()
    this.modules.set(id, { id, courseId, sortOrder, archived })
    return id
  }

  addLesson(fields: {
    courseId: string
    moduleId: string
    title: string
    sortOrder: number
    isPublished?: boolean
    archived?: boolean
    sections?: LessonSection[]
    id?: string
  }): string {
    const id = fields.id ?? randomUUID()
    this.lessons.set(id, {
      id,
      courseId: fields.courseId,
      moduleId: fields.moduleId,
      title: fields.title,
      sortOrder: fields.sortOrder,
      isPublished: fields.isPublished ?? true,
      archived: fields.archived ?? false,
    })
    if (fields.sections) this.sections.set(id, fields.sections)
    return id
  }

  addQuizBlock(lessonId: string, archived = false): string {
    const id = randomUUID()
    this.quizBlocks.push({ id, lessonId, archived })
    return id
  }

  /** Como o `deleteLesson` de hoje: a aula some, e a FK em cascata a tira dos conjuntos. */
  deleteLesson(id: string): void {
    this.lessons.delete(id)
    this.sections.delete(id)
    for (const [setId, set] of this.sets)
      this.sets.set(setId, {
        ...set,
        lessonIds: set.lessonIds.filter((lessonId) => lessonId !== id),
      })
  }

  updateLesson(
    id: string,
    fields: Partial<Pick<FakeLesson, 'isPublished' | 'archived' | 'title'>>,
  ) {
    const lesson = this.lessons.get(id)
    if (lesson) this.lessons.set(id, { ...lesson, ...fields })
  }

  updateCourse(id: string, fields: Partial<LessonSetCourseRecord>) {
    const course = this.courses.get(id)
    if (course) this.courses.set(id, { ...course, ...fields })
  }
}

const copy = (set: LessonSetRecord): LessonSetRecord => ({ ...set, lessonIds: [...set.lessonIds] })

export class InMemoryLessonSetRepository implements LessonSetRepository {
  constructor(readonly content: LessonSetsContent) {}

  async list(filter: { courseId?: string; status?: LessonSetStatus }): Promise<LessonSetRecord[]> {
    return [...this.content.sets.values()]
      .filter((set) => !filter.courseId || set.courseId === filter.courseId)
      .filter((set) => !filter.status || set.status === filter.status)
      .map(copy)
  }

  async find(id: string): Promise<LessonSetRecord | null> {
    const set = this.content.sets.get(id)
    return set ? copy(set) : null
  }

  async insert(set: LessonSetRecord): Promise<void> {
    if (this.content.sets.has(set.id)) throw new Error('duplicate key')
    if (!this.content.courses.has(set.courseId)) throw new Error('foreign key: course')
    for (const lessonId of set.lessonIds)
      if (!this.content.lessons.has(lessonId)) throw new Error('foreign key: lesson')
    this.content.sets.set(set.id, copy(set))
  }

  async update(id: string, changes: LessonSetChanges): Promise<LessonSetRecord | null> {
    const current = this.content.sets.get(id)
    if (!current) return null
    const next: LessonSetRecord = {
      ...current,
      ...(changes.title !== undefined ? { title: changes.title } : {}),
      ...(changes.description !== undefined ? { description: changes.description } : {}),
      ...(changes.meetings !== undefined ? { meetings: changes.meetings } : {}),
      ...(changes.status !== undefined ? { status: changes.status } : {}),
      ...(changes.lessonIds !== undefined ? { lessonIds: [...changes.lessonIds] } : {}),
      updatedBy: changes.updatedBy,
      updatedAt: changes.updatedAt,
    }
    this.content.sets.set(id, next)
    return copy(next)
  }

  async deleteDraft(id: string): Promise<boolean> {
    if (this.content.sets.get(id)?.status !== 'rascunho') return false
    this.content.sets.delete(id)
    return true
  }

  async coursesByIds(ids: readonly string[]): Promise<LessonSetCourseRecord[]> {
    return ids.flatMap((id) => {
      const course = this.content.courses.get(id)
      return course ? [{ ...course }] : []
    })
  }

  async eligibleCourses(): Promise<LessonSetCourseRecord[]> {
    return [...this.content.courses.values()].filter(
      (course) =>
        course.audience === 'kids' &&
        course.learner === 'child' &&
        course.modality === 'recorded' &&
        course.status !== 'archived',
    )
  }

  async outline(courseIds: readonly string[]): Promise<LessonSetOutlineLesson[]> {
    const wanted = new Set(courseIds)
    return [...this.content.lessons.values()]
      .filter((lesson) => wanted.has(lesson.courseId))
      .map((lesson) => {
        const module = this.content.modules.get(lesson.moduleId)
        return {
          id: lesson.id,
          courseId: lesson.courseId,
          title: lesson.title,
          isPublished: lesson.isPublished,
          archived: lesson.archived,
          moduleArchived: module?.archived ?? false,
          moduleSortOrder: module?.sortOrder ?? 0,
          sortOrder: lesson.sortOrder,
        }
      })
  }

  async sections(lessonIds: readonly string[]): Promise<Map<string, LessonSection[]>> {
    const out = new Map<string, LessonSection[]>()
    for (const id of lessonIds) {
      const sections = this.content.sections.get(id)
      if (sections) out.set(id, sections)
    }
    return out
  }
}

export interface FakeEvidenceRow {
  userId: string
  lessonId: string
  sectionId: string | null
  kind: 'section_project' | 'platform_action' | 'quiz' | 'studio'
  createdAt: Date
  payload: unknown
}

export interface FakeQuizAttempt {
  userId: string
  blockId: string
  score: number
  passed: boolean
  answers: Record<string, string[]>
  createdAt: Date
}

/** O `case jsonb_typeof(...) = 'array'` do SQL: o que não é lista vale como lista vazia. */
function resultsOf(payload: unknown): { checkId: string; passed: boolean }[] {
  const results =
    typeof payload === 'object' && payload !== null && 'results' in payload
      ? (payload as { results: unknown }).results
      : null
  if (!Array.isArray(results)) return []
  return results.flatMap((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) return []
    const { checkId, passed } = item as { checkId?: unknown; passed?: unknown }
    // `r ->> 'passed' = 'true'`: o booleano e o texto "true" passam.
    return typeof checkId === 'string'
      ? [{ checkId, passed: passed === true || passed === 'true' }]
      : []
  })
}

/**
 * Lote 19: o `bool_and` do SQL sobre os resultados da verificação: lista com pelo menos um item,
 * cada item um objeto com `passed` verdadeiro (o booleano ou o texto "true"). Sem resultado,
 * `results` que não é lista ou item que não é objeto: `false`.
 */
function verificationPassed(payload: unknown): boolean {
  const results =
    typeof payload === 'object' && payload !== null && 'results' in payload
      ? (payload as { results: unknown }).results
      : null
  if (!Array.isArray(results) || results.length === 0) return false
  return results.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      !Array.isArray(item) &&
      ((item as { passed?: unknown }).passed === true ||
        (item as { passed?: unknown }).passed === 'true'),
  )
}

export class InMemoryLessonEvidenceReader implements LessonEvidenceReader {
  readonly completions: { userId: string; lessonId: string; completedAt: Date }[] = []
  readonly evidence: FakeEvidenceRow[] = []
  readonly quizAttempts: FakeQuizAttempt[] = []
  readonly navigation: { userId: string; lessonId: string }[] = []
  /** Lote 19: as partes concluídas (`lesson_section_progress`), para o Mapa de habilidades. */
  readonly sectionCompletions: {
    userId: string
    accountId: string
    lessonId: string
    sectionId: string
    completedAt: Date
  }[] = []
  /** Quantas vezes cada leitura rodou (o serviço não lê fatos sem aula no ar). */
  readonly calls = { lessons: 0, facts: 0, timeline: 0, skillFacts: 0 }

  constructor(readonly content: LessonSetsContent) {}

  /** Lote 19: as três leituras da linha do tempo, cada uma com os `limit + 1` mais novos. */
  async timeline(input: {
    profileId: string
    lessonIds: readonly string[]
    quizBlocks: readonly { blockId: string; lessonId: string }[]
    since: Date
    until: Date
    limit: number
  }): Promise<{ rows: LessonEvidenceTimelineRow[]; cut: boolean }> {
    this.calls.timeline++
    const lessons = new Set(input.lessonIds)
    const blocks = new Map(input.quizBlocks.map((b) => [b.blockId, b.lessonId]))
    const inWindow = (at: Date) =>
      at.getTime() >= input.since.getTime() && at.getTime() <= input.until.getTime()
    const newest = <T extends { at: Date }>(rows: T[]) =>
      rows.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, input.limit + 1)
    const verifications = newest(
      this.evidence
        .filter(
          (row) =>
            row.userId === input.profileId &&
            lessons.has(row.lessonId) &&
            row.kind === 'section_project' &&
            inWindow(row.createdAt),
        )
        .map((row) => ({
          at: row.createdAt,
          lessonId: row.lessonId,
          kind: 'verificou' as const,
          passed: verificationPassed(row.payload),
        })),
    )
    const completions = newest(
      this.completions
        .filter(
          (row) =>
            row.userId === input.profileId &&
            lessons.has(row.lessonId) &&
            inWindow(row.completedAt),
        )
        .map((row) => ({
          at: row.completedAt,
          lessonId: row.lessonId,
          kind: 'concluiu' as const,
          passed: true,
        })),
    )
    const quizzes = newest(
      this.quizAttempts
        .filter(
          (row) =>
            row.userId === input.profileId && blocks.has(row.blockId) && inWindow(row.createdAt),
        )
        .map((row) => ({
          at: row.createdAt,
          lessonId: blocks.get(row.blockId) as string,
          kind: 'quiz' as const,
          passed: row.passed,
        })),
    )
    return {
      rows: [...verifications, ...completions, ...quizzes],
      cut: [verifications, completions, quizzes].some((list) => list.length > input.limit),
    }
  }

  /** Lote 19: o Mapa de habilidades só nas aulas pedidas, sem a conta (a variante do SQL). */
  async skillFacts(input: {
    profileId: string
    lessonIds: readonly string[]
    since: Date
    until: Date
  }): Promise<SkillFacts> {
    this.calls.skillFacts++
    const lessons = new Set(input.lessonIds)
    const inWindow = (at: Date) =>
      at.getTime() >= input.since.getTime() && at.getTime() <= input.until.getTime()
    const completions = this.sectionCompletions
      .filter(
        (row) =>
          row.userId === input.profileId && lessons.has(row.lessonId) && inWindow(row.completedAt),
      )
      .map((row) => ({
        lessonId: row.lessonId,
        sectionId: row.sectionId,
        completedAt: row.completedAt,
      }))
    const mine = this.evidence.filter(
      (row) =>
        row.userId === input.profileId &&
        lessons.has(row.lessonId) &&
        row.kind === 'section_project' &&
        row.sectionId !== null,
    )
    const verifications = mine
      .filter((row) => inWindow(row.createdAt))
      .map((row) => ({
        lessonId: row.lessonId,
        sectionId: row.sectionId as string,
        createdAt: row.createdAt,
        results: resultsOf(row.payload),
      }))
    const passedBefore = mine
      .filter((row) => row.createdAt.getTime() < input.since.getTime())
      .flatMap((row) =>
        resultsOf(row.payload)
          .filter((result) => result.passed)
          .map((result) => ({
            lessonId: row.lessonId,
            sectionId: row.sectionId as string,
            checkId: result.checkId,
          })),
      )
    const read = new Set([...completions, ...verifications].map((row) => row.lessonId))
    return {
      lessons: [...read].map((lessonId) => ({
        lessonId,
        lessonTitle: this.content.lessons.get(lessonId)?.title ?? '',
        sections: this.content.sections.get(lessonId) ?? [],
      })),
      completions,
      verifications,
      passedBefore,
    }
  }

  async lessons(lessonIds: readonly string[]): Promise<LessonEvidenceLessonRow[]> {
    this.calls.lessons++
    return lessonIds.flatMap((id) => {
      const lesson = this.content.lessons.get(id)
      const course = lesson ? this.content.courses.get(lesson.courseId) : undefined
      if (!lesson || !course) return []
      return [
        {
          id: lesson.id,
          title: lesson.title,
          course: {
            id: course.id,
            status: course.status,
            audience: course.audience,
            learner: course.learner,
            modality: course.modality,
          },
          isPublished: lesson.isPublished,
          archived: lesson.archived,
          moduleArchived: this.content.modules.get(lesson.moduleId)?.archived ?? false,
          sections: this.content.sections.get(lesson.id) ?? null,
          quizBlockIds: this.content.quizBlocks
            .filter((block) => block.lessonId === lesson.id && !block.archived)
            .map((block) => block.id),
        },
      ]
    })
  }

  async facts(input: {
    profileIds: readonly string[]
    lessonIds: readonly string[]
    quizBlockIds: readonly string[]
    until: Date
  }): Promise<LessonEvidenceFacts> {
    this.calls.facts++
    const profiles = new Set(input.profileIds)
    const lessons = new Set(input.lessonIds)
    const blocks = new Set(input.quizBlockIds)
    const until = input.until.getTime()
    const mine = <T extends { userId: string; lessonId: string }>(row: T) =>
      profiles.has(row.userId) && lessons.has(row.lessonId)

    const completions = this.completions
      .filter((row) => mine(row) && row.completedAt.getTime() <= until)
      .map((row) => ({
        profileId: row.userId,
        lessonId: row.lessonId,
        completedAt: row.completedAt,
      }))

    const verifications = this.evidence.filter(
      (row) => mine(row) && row.kind === 'section_project' && row.createdAt.getTime() <= until,
    )
    const groups = new Map<string, FakeEvidenceRow[]>()
    for (const row of verifications) {
      const key = `${row.userId}|${row.lessonId}|${row.sectionId ?? ''}`
      groups.set(key, [...(groups.get(key) ?? []), row])
    }
    const summary = [...groups.values()].map((rows) => {
      const first = rows[0] as FakeEvidenceRow
      return {
        profileId: first.userId,
        lessonId: first.lessonId,
        sectionId: first.sectionId,
        count: rows.length,
        lastAt: new Date(Math.max(...rows.map((row) => row.createdAt.getTime()))),
      }
    })

    const passes: LessonEvidenceFacts['passes'] = []
    for (const rows of groups.values()) {
      const first = rows[0] as FakeEvidenceRow
      if (first.sectionId === null) continue
      const firstPass = new Map<string, Date>()
      for (const row of rows)
        for (const result of resultsOf(row.payload)) {
          if (!result.passed) continue
          const known = firstPass.get(result.checkId)
          if (!known || row.createdAt < known) firstPass.set(result.checkId, row.createdAt)
        }
      for (const [checkId, passedAt] of firstPass)
        passes.push({
          profileId: first.userId,
          lessonId: first.lessonId,
          sectionId: first.sectionId,
          checkId,
          passedAt,
          tries: rows.filter((row) => row.createdAt <= passedAt).length,
        })
    }

    const attempts = this.quizAttempts.filter(
      (row) =>
        profiles.has(row.userId) && blocks.has(row.blockId) && row.createdAt.getTime() <= until,
    )
    const byBlock = new Map<string, FakeQuizAttempt[]>()
    for (const row of attempts) {
      const key = `${row.userId}|${row.blockId}`
      byBlock.set(key, [...(byBlock.get(key) ?? []), row])
    }
    const quizzes = [...byBlock.values()].map((rows) => {
      const first = rows[0] as FakeQuizAttempt
      const passedAt = rows
        .filter((row) => row.passed)
        .map((row) => row.createdAt.getTime())
        .sort((a, b) => a - b)[0]
      return {
        profileId: first.userId,
        blockId: first.blockId,
        best: Math.max(...rows.map((row) => row.score)),
        passed: rows.some((row) => row.passed),
        firstPassedAt: passedAt === undefined ? null : new Date(passedAt),
        attempts: rows.length,
      }
    })

    const opened = this.navigation
      .filter(mine)
      .map((row) => ({ profileId: row.userId, lessonId: row.lessonId }))

    return { completions, verifications: summary, passes, quizzes, opened }
  }
}

/**
 * Lote 19: o posto guardado de cada perfil (`kids_journey_earned`). Só leitura: a porta não tem
 * escrita, e o teste confere que o mapa não muda.
 */
export class InMemoryJourneyLevelsReader implements JourneyLevelsReader {
  readonly earned = new Map<string, JourneyLevelSlug>()
  readonly calls: string[][] = []

  async levels(profileIds: readonly string[]) {
    this.calls.push([...profileIds])
    return profileIds.flatMap((profileId) => {
      const level = this.earned.get(profileId)
      return level ? [{ profileId, level }] : []
    })
  }
}

/** Os serviços das rotas dos lotes 18 e 19 sobre os falsos (o `lessonSets` do `buildApp`). */
export function lessonSetsServices(
  content: LessonSetsContent,
  reader: InMemoryLessonEvidenceReader,
  opts: { clock?: () => Date; logger?: Logger; levels?: InMemoryJourneyLevelsReader } = {},
) {
  const repo = new InMemoryLessonSetRepository(content)
  const clock = opts.clock ?? (() => new Date('2026-09-10T12:00:00.000Z'))
  const logger = opts.logger ?? silentLogger
  return {
    admin: new LessonSetAdminService(repo, clock, () => randomUUID()),
    catalog: new LessonSetCatalogService(repo),
    evidence: new LessonEvidenceService(reader, clock, logger),
    journeyLevels: new JourneyLevelsService(
      opts.levels ?? new InMemoryJourneyLevelsReader(),
      logger,
    ),
  }
}
