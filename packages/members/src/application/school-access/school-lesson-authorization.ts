import { SchoolLearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import { isCourseAccessible } from '../../domain/course/course'
import { CourseNotFoundError, LessonNotFoundError } from '../../domain/course/course.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { SchoolSeatAuthority } from '../../domain/ports/school-student-lessons.port'
import { SchoolSeatRequiredError } from '../../domain/school-access/school-access.errors'
import { SCHOOL_JOURNEY_RESOURCE } from '../../domain/school-access/school-license'
import type { SchoolLearningExecutionRequest } from '../learning/learning-execution-request'
import type { AuthorizedLearningLesson } from '../learning/learning-lesson-authorization'

/** Same pedagogical writers; only the current principal and commercial source differ. */
export class SchoolLessonAuthorization {
  constructor(
    private readonly deps: {
      seats: SchoolSeatAuthority
      courses: Pick<CourseRepository, 'findLessonWithContent' | 'findCourseById'>
      clock: () => Date
    },
  ) {}
  async lesson(
    request: SchoolLearningExecutionRequest,
    lessonId: string,
    action: 'read' | 'continue' | 'execute' = 'read',
    expectedCourseSlug?: string,
  ): Promise<AuthorizedLearningLesson> {
    const lesson = await this.deps.courses.findLessonWithContent(lessonId)
    if (!lesson?.isPublished) throw new LessonNotFoundError()
    const scope = await this.course(request, lesson.courseId, action)
    if (expectedCourseSlug !== undefined && expectedCourseSlug !== scope.course.slug)
      throw new LessonNotFoundError()
    scope.assertCurrent()
    return {
      context: scope.context,
      course: scope.course,
      lesson,
      commerceAccessSource: null,
      privileged: false,
      assertCurrent: scope.assertCurrent,
    }
  }

  /** Reads the actual catalogue again under the same short Auth/seat window; no arbitrary lesson grants course authority. */
  async course(
    request: SchoolLearningExecutionRequest,
    courseId: string,
    action: 'read' | 'continue' | 'execute' = 'read',
  ) {
    const current = await request.source.resolve(),
      scope = SchoolLearningStorageContextSchema.parse(current.storage),
      window = captureLearningStorageWindow(scope, this.deps.clock),
      source = scope.scope,
      actor = request.actor
    if (
      actor.accountId !== null ||
      actor.privileged !== false ||
      actor.kind !== 'school_student' ||
      actor.userId !== source.identity.profileId ||
      actor.school.profileId !== actor.userId ||
      actor.school.sessionId !== source.request.sessionId ||
      actor.school.institutionId !== source.request.institutionId
    )
      throw new LearningIdentityUnavailableError()
    const course = await this.deps.courses.findCourseById(courseId)
    window.assertCurrent()
    if (
      !course ||
      !isCourseAccessible(course.status) ||
      course.origin !== 'shared_journey' ||
      course.audience !== 'kids' ||
      course.learner !== 'child' ||
      course.modality !== 'recorded'
    )
      throw new CourseNotFoundError()
    const seat = await this.deps.seats.covers({
      profileId: actor.userId,
      institutionId: actor.school.institutionId,
      resource: SCHOOL_JOURNEY_RESOURCE,
      action,
    })
    window.assertCurrent()
    if (!seat) throw new SchoolSeatRequiredError()
    const end = Math.min(window.deadline, seat.validUntil?.getTime() ?? Infinity),
      context = SchoolLearningStorageContextSchema.parse({
        ...scope,
        executionWindow: {
          checkedAt: window.started.toISOString(),
          validUntil: new Date(end).toISOString(),
        },
      })
    const assertCurrent = () => {
      const at = window.assertCurrent()
      if (at >= end) throw new LearningIdentityUnavailableError()
      return at
    }
    assertCurrent()
    current.restrictUntil(new Date(end).toISOString())
    return {
      mode: 'study' as const,
      context,
      course,
      access: {
        accessType: 'institution_contract',
        expiresAt: seat.validUntil?.toISOString() ?? null,
      },
      period: null,
      liveLessonIds: null,
      commerceAccessSource: null,
      privileged: false,
      assertCurrent,
    }
  }
}
