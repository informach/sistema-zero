import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ProfileScopedAccessService } from '../../../application/access-check/profile-scoped-access.service'
import type { GuardianActionAuthorization } from '../../../domain/guardians/guardian-action-authorization'
import type { EntitlementRepository } from '../../../domain/ports/entitlement-repository.port'
import type { GuardianCourseProgressReader } from '../../../domain/ports/guardian-course-progress-reader.port'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import { withGuardianLearningRead } from './guardian-learning-read'
import { readQualifiedLearningCourseProgress } from './learning-course-progress.reader'

export class DrizzleGuardianCourseProgressReader implements GuardianCourseProgressReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly destination?: {
      access: Pick<ProfileScopedAccessService, 'read'>
      entitlements: Pick<EntitlementRepository, 'findActiveForCourse'>
    },
  ) {}
  async gameDestination(auth: GuardianActionAuthorization) {
    const deps = this.destination
    if (!deps) return null
    const slug = 'cade-o-passaro'
    const scoped = await deps.access.read(auth.profileId, [slug])
    return withGuardianLearningRead(this.db, auth, this.clock, async (tx, identity, beforeSql) => {
      const catalog = new DrizzleCourseRepository(tx, beforeSql)
      const course = await catalog.findCourseBySlug(slug)
      if (
        !course ||
        course.status !== 'published' ||
        course.audience !== 'kids' ||
        course.learner === 'parents'
      )
        return null
      const outlines = await catalog.findOutlinesByCourseIds([course.id], { publishedOnly: true })
      const lesson = outlines
        .get(course.id)
        ?.flatMap((m) => m.lessons)
        .find((l) => l.slug === 'aula-2')
      if (!lesson) return null
      if (scoped)
        return scoped.nextChangeAt > this.clock() && scoped.access.grants.includes(slug)
          ? lesson.id
          : null
      const owner = identity.creatorAccountSnapshotId
      return owner &&
        (await deps.entitlements.findActiveForCourse(owner, slug, this.clock(), {
          masterType: 'all_kids_courses',
        }))
        ? lesson.id
        : null
    })
  }
  read(authorization: GuardianActionAuthorization, courseInput: string) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    return withGuardianLearningRead(this.db, authorization, this.clock, (tx, identity) =>
      readQualifiedLearningCourseProgress(tx, identity, courseId),
    )
  }
}
