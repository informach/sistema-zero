import { isTeamRole } from '@sistemazero/core/identity'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CourseAudience } from '../../domain/course/course'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CatalogCourseView } from '../mappers/views'
import type { LearningCourseRequest } from './learning-course-authorization'
import type { LearningOwnIdentityService } from './learning-own-identity.service'

export interface LearningParentCatalogReader {
  read(
    context: LearningStorageContext,
    privileged: boolean,
    assertCurrent: () => number,
  ): Promise<CatalogCourseView[]>
}

/** Catálogo privado de cursos para pais. O JWT não atesta o SID nem o papel atual. */
export class LearnerParentCatalogService {
  constructor(
    private readonly deps: {
      own: LearningOwnIdentityService
      familyCourseAccess?: import('../access/family-course-access').FamilyCourseAccess
      catalog: LearningParentCatalogReader
    },
  ) {}

  async list(request: LearningCourseRequest, audience: CourseAudience) {
    if (!request.actor.sessionExpiresAt) throw new LearningIdentityUnavailableError()
    const own = await this.deps.own.resolve(request)
    if (own.context.kind !== 'adult_account') throw new AccessDeniedError()
    own.assertCurrent()
    if (audience !== 'kids') return { courses: [] }
    const [courses, family] = await Promise.all([
      this.deps.catalog.read(
        own.context,
        own.role !== null && isTeamRole(own.role),
        own.assertCurrent,
      ),
      this.deps.familyCourseAccess?.(own.context.accountId),
    ])
    const at = own.assertCurrent()
    if (family && family.validUntil > at)
      return { courses: courses.map((course) => ({ ...course, hasAccess: true })) }
    return { courses }
  }
}
