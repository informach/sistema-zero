import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { LessonWithContent } from '../../domain/course/course'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import { accessibleSectionBlockIds } from '../../domain/learning/section-progress-calculation'
import type { LearningCourseProgressReader } from '../../domain/ports/learning-course-progress-reader.port'
import {
  buildLessonBaseView,
  decorateLessonDetailView,
} from '../get-lesson/lesson-detail-projection'
import type { LearnerBandService } from '../learner-band/learner-band.service'
import { assertLessonUnlockedFromState } from '../lesson-locking/lesson-locking'
import type { LearnerSectionProgressionService } from './learner-section-progression.service'

/** Internal learner projection. Caller supplies server-authorized content; this creates no commercial authority. */
export class LearnerLessonViewService {
  constructor(
    private readonly deps: {
      courses: LearningCourseProgressReader
      sections: LearnerSectionProgressionService
      bands?: Pick<LearnerBandService, 'presentationOf'>
      clock: () => Date
    },
  ) {}

  /**
   * `sequenceSettled`: a execução (`LearningExecutionService`) já decidiu a trava de sequência e ela
   * não é aplicada de novo aqui. Liga quando o serviço das escolas confirmou a atividade da
   * professora para esta aula (revisão do C2) ou quando a aula abriu só pela vaga na turma (curso
   * gravado marcado, 08/12/2026: abre pela data do encontro). Todo o resto da leitura continua igual.
   */
  async read(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    options: { sequenceSettled?: boolean } = {},
  ) {
    const current = captureLearningStorageWindow(input, this.deps.clock),
      context = current.context,
      lesson = structuredClone(lessonInput)
    const [courseState, presentation] = await Promise.all([
      this.deps.courses.read(context, lesson.courseId),
      this.deps.bands?.presentationOf(current.identity) ?? null,
    ])
    const orderedPublishedLessonIds = courseState.modules.flatMap((module) =>
      module.lessons.map((item) => item.id),
    )
    if (!lesson.isPublished || !orderedPublishedLessonIds.includes(lesson.id))
      throw new LessonNotFoundError()
    const { course } = courseState
    if (options.sequenceSettled !== true)
      assertLessonUnlockedFromState(
        course,
        lesson.id,
        { completedLessonIds: courseState.completedLessonIds, orderedPublishedLessonIds },
        false,
      )
    const { facts, sectionProgress } = await this.deps.sections.inspect(context, lesson)
    if (facts.publication.courseId !== course.id || facts.publication.modality !== course.modality)
      throw new LearningConflictError()
    const structure = {
      ...facts.structure,
      conhecaFeitos: facts.conhecaFeitos ?? [],
      ...(facts.familyInterests ? { familyInterests: facts.familyInterests } : {}),
      progress: {
        sectionId: facts.structure.sections.some(
          (section) => section.id === facts.learning.sectionId,
        )
          ? facts.learning.sectionId
          : null,
        blocks: facts.learning.blocks.filter((progress) =>
          lesson.blocks.some(
            (block) => block.id === progress.blockId && block.contentRevision === progress.revision,
          ),
        ),
      },
    }
    const view = buildLessonBaseView({
      lesson,
      course,
      completed: facts.lessonCompleted,
      positionSeconds: facts.lessonState.positionSeconds,
      summaries: facts.quizzes,
      studioSummaries: facts.submissions,
      now: this.deps.clock(),
      privileged: false,
    })
    const result = decorateLessonDetailView({
      view,
      lesson,
      course,
      completed: facts.lessonCompleted,
      structure,
      sectionProgress,
      accessible: sectionProgress
        ? accessibleSectionBlockIds(facts.structure, sectionProgress)
        : null,
      certificateIssued: facts.certificateIssued,
      privileged: false,
    })
    current.assertCurrent()
    return {
      ...result,
      creatorBand:
        presentation?.band ??
        (current.identity.kind === 'adult_account' ? ('realizador' as const) : null),
    }
  }
}
