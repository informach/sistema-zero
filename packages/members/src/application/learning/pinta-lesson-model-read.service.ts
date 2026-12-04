import { PintaLessonModelSchema } from '@sistemazero/core/learning/pinta-lesson-model'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import type { CourseSession } from '../../domain/course/course-distribution'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LessonDraftAccessService } from '../creations/lesson-draft-access.service'

export class PintaLessonModelReadService {
  constructor(
    private readonly courses: CourseRepository,
    private readonly access: LessonDraftAccessService,
  ) {}
  async read(
    actor: {
      userId: string
      accountId: string
      privileged: boolean
      /** Jornada única (J7): o tipo do sujeito e a sessão atestada. */
      subjectKind?: 'learner_profile' | 'adult_account'
      session?: CourseSession
    },
    lessonId: string,
    blockId: string,
    signal: AbortSignal,
  ) {
    signal.throwIfAborted()
    const lesson = await this.courses.findLesson(lessonId)
    const course = lesson && (await this.courses.findCourseById(lesson.courseId))
    if (!course) throw new LessonNotFoundError()
    await this.access.assert({
      ...actor,
      // O adulto no curso canônico da Jornada estuda no público dele (J7).
      audience:
        actor.subjectKind === 'adult_account' && course.origin === 'shared_journey'
          ? 'adult'
          : course.audience,
      tool: 'lesson-pinta',
      blockId,
      fresh: true,
    })
    signal.throwIfAborted()
    const current = await this.courses.findLessonWithContent(lessonId, {
      includeAttachments: false,
    })
    const block =
      current?.isPublished &&
      current.blocks.find((item) => item.id === blockId && item.content.kind === 'pinta')
    if (!block || block.content.kind !== 'pinta') throw new LessonNotFoundError()
    const model = PintaLessonModelSchema.safeParse(block.content.initialAsset)
    if (!model.success) throw new LessonNotFoundError('Esta atividade não tem um modelo completo.')
    return { model: model.data }
  }
}
