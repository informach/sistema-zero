import {
  LESSON_SET_INPUT_ISSUES,
  LESSON_SET_STATE_ISSUES,
  type LessonSetCourseOption,
  type LessonSetStatus,
  type LessonSetView,
  lessonSetIssuesFor,
  lessonSetStatusTransitionIssue,
  parseLessonSetInput,
} from '@sistemazero/core/lesson-sets'
import {
  type LessonSetCourseRecord,
  LessonSetInvalidError,
  LessonSetNotFoundError,
  type LessonSetRecord,
  LessonSetStateError,
  lessonPublished,
  lessonSetCourseEligible,
  lessonSetCourseOption,
} from '../../domain/lesson-sets/lesson-set'
import type {
  LessonSetChanges,
  LessonSetRepository,
} from '../../domain/ports/lesson-set-repository.port'
import { loadLessonSetViews } from './lesson-set-views'

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true })

/**
 * A autoria dos conjuntos de aulas pela equipe, no Admin (lote 18, seções 2.2 a 2.6). A régua do
 * corpo e as transições vêm do core; aqui o serviço confere o que pede o banco: o curso (Kids,
 * para crianças, gravado, fora do arquivo na criação), as aulas DO curso e fora do arquivo, e as
 * condições de publicar (todas as aulas no ar e o curso publicado).
 */
export class LessonSetAdminService {
  constructor(
    private readonly repo: LessonSetRepository,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}

  async list(filter: { courseId?: string; status?: LessonSetStatus }): Promise<LessonSetView[]> {
    return loadLessonSetViews(this.repo, await this.repo.list(filter))
  }

  async get(id: string): Promise<LessonSetView> {
    const set = await this.repo.find(id)
    const [view] = set ? await loadLessonSetViews(this.repo, [set]) : []
    if (!view) throw new LessonSetNotFoundError()
    return view
  }

  /** Os cursos Kids de crianças, gravados e fora do arquivo, com as aulas em ordem e o número. */
  async courses(): Promise<LessonSetCourseOption[]> {
    const courses = await this.repo.eligibleCourses()
    if (courses.length === 0) return []
    const outline = await this.repo.outline(courses.map((course) => course.id))
    return courses
      .map((course) =>
        lessonSetCourseOption(
          course,
          outline.filter((lesson) => lesson.courseId === course.id),
        ),
      )
      .sort((a, b) => collator.compare(a.title, b.title) || a.id.localeCompare(b.id))
  }

  async create(input: unknown, actorId: string): Promise<LessonSetView> {
    const parsed = parseLessonSetInput(input, 'create')
    if (!parsed.ok) throw new LessonSetInvalidError(parsed.issue)
    const { courseId, title, description, meetings, lessonIds } = parsed.value
    const [course] = await this.repo.coursesByIds([courseId])
    if (!course || !lessonSetCourseEligible(course) || course.status === 'archived')
      throw new LessonSetInvalidError(LESSON_SET_INPUT_ISSUES.course)
    await this.assertLessonsOfCourse(course, lessonIds)
    const now = this.clock()
    const set: LessonSetRecord = {
      id: this.newId(),
      courseId: course.id,
      title,
      description: description ?? null,
      meetings: meetings ?? null,
      status: 'rascunho',
      lessonIds,
      createdBy: actorId,
      updatedBy: actorId,
      createdAt: now,
      updatedAt: now,
    }
    await this.repo.insert(set)
    return this.get(set.id)
  }

  async update(id: string, input: unknown, actorId: string): Promise<LessonSetView> {
    const current = await this.repo.find(id)
    if (!current) throw new LessonSetNotFoundError()
    const parsed = parseLessonSetInput(input, 'update')
    if (!parsed.ok) throw new LessonSetInvalidError(parsed.issue)
    const patch = parsed.value
    const [course] = await this.repo.coursesByIds([current.courseId])
    if (!course) throw new LessonSetNotFoundError()

    const target = patch.status ?? current.status
    const transition = lessonSetStatusTransitionIssue(current.status, target)
    if (transition) throw new LessonSetStateError(transition)
    if (patch.lessonIds) await this.assertLessonsOfCourse(course, patch.lessonIds)

    // Publicar (do rascunho ou de volta do arquivo) exige o conjunto que vai ficar gravado no ar.
    if (target === 'publicado' && current.status !== 'publicado') {
      const lessonIds = patch.lessonIds ?? current.lessonIds
      const outline = await this.repo.outline([course.id])
      const byId = new Map(outline.map((lesson) => [lesson.id, lesson]))
      const lessons = lessonIds.flatMap((lessonId) => {
        const lesson = byId.get(lessonId)
        return lesson ? [{ available: lessonPublished(lesson) }] : []
      })
      if (lessonSetIssuesFor({ course: { status: course.status }, lessons }).length > 0)
        throw new LessonSetStateError(LESSON_SET_STATE_ISSUES.publishNeedsLessons)
    }

    const changes: LessonSetChanges = { updatedBy: actorId, updatedAt: this.clock() }
    if (patch.title !== undefined) changes.title = patch.title
    if (patch.description !== undefined) changes.description = patch.description
    if (patch.meetings !== undefined) changes.meetings = patch.meetings
    if (patch.lessonIds !== undefined) changes.lessonIds = patch.lessonIds
    if (target !== current.status) changes.status = target
    const changed = Object.keys(changes).length > 2
    if (changed && !(await this.repo.update(id, changes))) throw new LessonSetNotFoundError()
    return this.get(id)
  }

  /** Apaga só o rascunho; o publicado se arquiva (409 `LESSON_SET_STATE`). */
  async remove(id: string): Promise<void> {
    const current = await this.repo.find(id)
    if (!current) throw new LessonSetNotFoundError()
    if (current.status !== 'rascunho')
      throw new LessonSetStateError(LESSON_SET_STATE_ISSUES.deleteOnlyDraft)
    if (await this.repo.deleteDraft(id)) return
    // Corrida: publicado ou apagado entre a leitura e o apagar.
    if (await this.repo.find(id))
      throw new LessonSetStateError(LESSON_SET_STATE_ISSUES.deleteOnlyDraft)
    throw new LessonSetNotFoundError()
  }

  /** As aulas existem, são DO curso e estão fora do arquivo (as que têm número no curso). */
  private async assertLessonsOfCourse(
    course: LessonSetCourseRecord,
    lessonIds: readonly string[],
  ): Promise<void> {
    const outline = await this.repo.outline([course.id])
    const inCourse = new Set(
      outline
        .filter(
          (lesson) => lesson.courseId === course.id && !lesson.archived && !lesson.moduleArchived,
        )
        .map((lesson) => lesson.id),
    )
    if (!lessonIds.every((id) => inCourse.has(id)))
      throw new LessonSetInvalidError(LESSON_SET_INPUT_ISSUES.lessonsOfCourse)
  }
}
