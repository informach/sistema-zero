import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { ParentCourseProgressSchema } from '@sistemazero/core/family-identity/parent-progress'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { GuardianCourseProgressReader } from '../../domain/ports/guardian-course-progress-reader.port'
import { authorizeGuardianAction } from './authorize-guardian-action'

/** Fresh real guardian authority. No payer, privileged flag, lesson URL or synthetic Study actor. */
export class GetGuardianCourseProgressService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      reader: GuardianCourseProgressReader
      clock: () => Date
    },
  ) {}

  async gameDestination(actor: ParentProfileActor, profileId: string) {
    const authorization = await authorizeGuardianAction(this.deps.authority, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    const current = captureGuardianActionWindow(authorization, 'read_progress', this.deps.clock)
    const lessonId = await this.deps.reader.gameDestination?.(current.authorization)
    current.assertCurrent()
    return { lessonId: lessonId ?? null }
  }
  async execute(actor: ParentProfileActor, profileId: string, courseInput: string) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    const authorization = await authorizeGuardianAction(this.deps.authority, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    const current = captureGuardianActionWindow(authorization, 'read_progress', this.deps.clock)
    const progress = await this.deps.reader.read(current.authorization, courseId)
    const result = ParentCourseProgressSchema.safeParse({
      profileId: current.authorization.profileId,
      courseId: progress.course.id,
      title: progress.course.title,
      totalLessons: progress.totalLessons,
      completedLessons: progress.completedLessons,
      lastCompletedAt: progress.lastCompletedAt?.toISOString() ?? null,
      lastAccess: progress.lastAccess
        ? { lessonId: progress.lastAccess.lessonId, at: progress.lastAccess.at.toISOString() }
        : null,
      lessons: progress.modules.flatMap((module) =>
        module.lessons.map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          completed: progress.completedLessonIds.includes(lesson.id),
        })),
      ),
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return result.data
  }
}
