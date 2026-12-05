import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { isTeamRole } from '@sistemazero/core/identity'
import { isGalleryBlock } from '@sistemazero/core/learning'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import { hasComingSoonBlock } from '../../domain/course/lesson-block'
import { LESSON_CREATION_BLOCK_KIND } from '../../domain/creations/creation'
import { LearningCreationContext } from '../../domain/creations/learning-creation-context'
import {
  AuthorizedLessonCreationContext,
  LessonCreationAccessRequestSchema,
} from '../../domain/creations/lesson-creation-context'
import { OwnParentLessonCreationOrigin } from '../../domain/creations/own-parent-lesson-creation-origin'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { SchoolLearningContext } from '../../domain/learning/school-learning-context'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'
import type { LessonCreationAccess } from '../../domain/ports/lesson-creation-access.port'
import type { OwnParentSessionAuthority } from '../../domain/ports/own-parent-session-authority.port'
import type { SchoolLearningScopeAuthority } from '../../domain/ports/school-learning-scope-authority.port'
import type { LearnerSectionProgressionService } from '../learning/learner-section-progression.service'
import type {
  NativeLearningExecutionRequest as LearningExecutionRequest,
  LearningLessonExecutionAuthorization,
} from '../learning/learning-execution-request'

/** Prepared only: no DI, writes, legacy fallback, FREE license or fabricated Study. */
export class LessonCreationAccessService implements LessonCreationAccess {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      school?: SchoolLearningScopeAuthority
      parent: OwnParentSessionAuthority
      lifecycle: LearningEventDeliveryLifecycleSource
      courses: Pick<CourseRepository, 'findBlockLessonId'>
      lessons: LearningLessonExecutionAuthorization
      sections: Pick<LearnerSectionProgressionService, 'assertBlockReadOnly'>
      clock: () => Date
      id?: () => string
    },
  ) {}
  async authorize(input: unknown): Promise<AuthorizedLessonCreationContext> {
    const request = LessonCreationAccessRequestSchema.parse(input),
      started = this.deps.clock().getTime()
    let last = started,
      closed = false
    const clock = () => {
      const at = this.deps.clock().getTime()
      if (
        closed ||
        !Number.isFinite(started) ||
        !Number.isFinite(at) ||
        at < last ||
        at >= Math.min(started + 2000, Date.parse(request.actor.sessionExpiresAt))
      ) {
        closed = true
        throw new LearningIdentityUnavailableError()
      }
      last = at
      return new Date(at)
    }
    clock()
    let creation: LearningCreationContext, execution: LearningExecutionRequest
    if (request.actor.kind === 'school_student') {
      if (!this.deps.school) throw new LearningIdentityUnavailableError()
      const origin = await SchoolLearningContext.resolve(
        this.deps.school,
        request.actor.school,
        clock,
      )
      creation = LearningCreationContext.captureSchool(origin, clock)
      creation.restrictUntil(request.actor.sessionExpiresAt)
      execution = {
        actor: {
          kind: 'school_student',
          userId: origin.identity.profileId,
          accountId: null,
          privileged: false,
          school: request.actor.school,
        },
        storage: { resolve: async () => origin.storage },
        source: { resolve: async () => origin },
      }
    } else if (request.actor.kind === 'own_parent') {
      const origin = await OwnParentLessonCreationOrigin.resolve(request.actor, {
        parent: this.deps.parent,
        lifecycle: this.deps.lifecycle,
        clock,
        operationId: (this.deps.id ?? randomUUID)(),
      })
      creation = LearningCreationContext.captureOwnParent(origin, clock)
      execution = {
        actor: {
          userId: origin.identity.accountId,
          accountId: origin.identity.accountId,
          privileged: false,
          parentSessionId: origin.actor.sessionId,
          sessionExpiresAt: origin.actor.sessionExpiresAt,
        },
        storage: { resolve: async () => creation.accountSessionStorage },
      }
    } else {
      const origin = await this.deps.actors.resolve(request.actor)
      clock()
      origin.assertCurrent()
      if (canonicalJson(origin.actor) !== canonicalJson(request.actor))
        throw new LearningIdentityUnavailableError()
      creation = LearningCreationContext.capture(origin, clock)
      const actor = origin.actor
      execution = {
        actor:
          actor.kind === 'learner_profile'
            ? {
                userId: actor.actor.profileId,
                accountId: actor.actor.userId,
                privileged: false,
                sessionExpiresAt: actor.sessionExpiresAt,
              }
            : {
                userId: actor.accountId,
                accountId: actor.accountId,
                privileged: isTeamRole(origin.currentRole),
                regularSessionId: actor.sessionId,
                sessionExpiresAt: actor.sessionExpiresAt,
              },
        storage: { resolve: async () => creation.accountSessionStorage },
      }
    }
    creation.assertCurrent()
    const selection = request.selection,
      curricular =
        selection.operation === 'reserve' ||
        (selection.operation === 'confirm_accepted' && selection.tool === 'lesson-pinta')
    if (!curricular && request.actor.kind !== 'school_student')
      return AuthorizedLessonCreationContext.capture({
        creation,
        request,
        curriculum: null,
        started,
        clock,
      })

    const lessonId = await this.deps.courses.findBlockLessonId(selection.blockId)
    creation.assertCurrent()
    if (!lessonId || (selection.lessonId !== undefined && lessonId !== selection.lessonId))
      throw new LessonNotFoundError()
    const authorized = await this.deps.lessons.authorizeLesson(execution, lessonId, 'read')
    creation.assertCurrent()
    authorized.assertCurrent()
    const actual = authorized.context,
      expected = creation.storage
    if (
      actual.kind !== expected.kind ||
      (actual.kind === 'adult_account' &&
        (expected.kind !== 'adult_account' || actual.accountId !== expected.accountId)) ||
      (actual.kind === 'learner_profile' &&
        (expected.kind !== 'learner_profile' ||
          canonicalJson(actual.scope) !== canonicalJson(expected.scope))) ||
      authorized.privileged !== (creation.currentRole !== null && isTeamRole(creation.currentRole))
    )
      throw new LearningIdentityUnavailableError()
    if (!actual.executionWindow) throw new LearningIdentityUnavailableError()
    const assertCurriculumCurrent = authorized.assertCurrent.bind(authorized)
    creation.restrictBy({
      validUntil: actual.executionWindow.validUntil,
      assertCurrent: assertCurriculumCurrent,
    })
    const block = authorized.lesson.blocks.find((item) => item.id === selection.blockId)
    if (
      authorized.lesson.id !== lessonId ||
      !authorized.lesson.isPublished ||
      authorized.lesson.courseId !== authorized.course.id ||
      hasComingSoonBlock(authorized.lesson.blocks) ||
      !block ||
      !block.contentRevision ||
      block.kind !== LESSON_CREATION_BLOCK_KIND[selection.tool] ||
      block.content.kind !== block.kind ||
      isGalleryBlock(block.content)
    )
      throw new LessonNotFoundError()
    const inspection = await this.deps.sections.assertBlockReadOnly(
      actual,
      authorized.lesson,
      selection.blockId,
    )
    creation.assertCurrent()
    authorized.assertCurrent()
    if (!curricular)
      return AuthorizedLessonCreationContext.capture({
        creation,
        request,
        started,
        clock,
        curriculum: null,
      })
    return AuthorizedLessonCreationContext.capture({
      creation,
      request,
      started,
      clock,
      curriculum: {
        snapshot: {
          courseId: authorized.course.id,
          courseVersion: authorized.course.version,
          lessonId,
          blockId: block.id,
          blockRevision: block.contentRevision,
          publication: inspection.facts.publication,
        },
        assertCurrent: assertCurriculumCurrent,
      },
    })
  }
}
