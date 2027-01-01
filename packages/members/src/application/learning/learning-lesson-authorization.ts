import type { AccessAction, AccessDecision } from '@sistemazero/core/access-rights'
import type { CommerceAccessSource } from '@sistemazero/core/commerce'
import { isParentsCourse } from '@sistemazero/core/course/learner'
import { recordedCourseLiveCohortEligible } from '@sistemazero/core/course/modality'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema, isTeamRole } from '@sistemazero/core/identity'
import {
  type AccountSessionLearningStorageContext as LearningStorageContext,
  AccountSessionLearningStorageContextSchema as LearningStorageContextSchema,
  type LearningStorageContext as NativeLearningStorageContext,
} from '@sistemazero/core/learning-identity'
import {
  archivedCreatorJourney,
  type Course,
  isCourseAccessible,
  type LessonWithContent,
} from '../../domain/course/course'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import { type CourseSession, courseServesSession } from '../../domain/course/course-distribution'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { activeCoursePurchase } from '../../domain/entitlement/independent-course-access'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LearningLiveLessonReader } from '../../domain/ports/learning-live-lesson-reader.port'
import type { StaffLearningPreviewAuthority } from '../../domain/ports/staff-learning-preview-authority.port'
import type { CheckAccessService } from '../access/check-access.service'
import type { AccessDecisionService } from '../access-rights/access-decision.service'
import type { LearnerLegacyRecordedAccessService } from './learner-legacy-recorded-access.service'
import type { LearningOwnIdentityService } from './learning-own-identity.service'
import type { LearningStorageProvider } from './learning-storage-provider'
import { isStaffLearningPreviewActor } from './staff-learning-preview'

export interface LearningExecutionActor {
  userId: string
  accountId: string
  privileged: boolean
  /** Explicit management BFF intent, never inferred from a family account role. */
  contentPreview?: true
  regularSessionId?: string
  sessionExpiresAt?: string
  /** Jornada única (J4c): a sessão atestada; sem ela, a régua de antes (público do curso). */
  session?: CourseSession
}

export interface AuthorizedLearningLesson {
  context: NativeLearningStorageContext
  lesson: LessonWithContent
  course: Course
  privileged: boolean
  /** Existing enrollment reference only; a positive grant is never a fictional enrollment. */
  commerceAccessSource: CommerceAccessSource | null
  assertCurrent(): number
}
export type AuthorizedAccountLearningLesson = Omit<AuthorizedLearningLesson, 'context'> & {
  context: LearningStorageContext
}

/** Commercial authority and storage provenance remain separate even when A paid and B authorized. */
export class LearningLessonAuthorization {
  constructor(
    private readonly deps: {
      courses: CourseRepository
      legacy: Pick<CheckAccessService, 'requireById'>
      recorded: Pick<LearnerLegacyRecordedAccessService, 'read'>
      decisions: Pick<AccessDecisionService, 'decide'>
      live: LearningLiveLessonReader
      preview: StaffLearningPreviewAuthority
      clock: () => Date
      own: Pick<LearningOwnIdentityService, 'resolve'>
    },
  ) {}

  async lesson(
    actorInput: LearningExecutionActor,
    provider: LearningStorageProvider,
    lessonInput: string,
    action: AccessAction = 'read',
    expectedCourseSlug?: string,
  ): Promise<AuthorizedAccountLearningLesson> {
    const actor = {
        ...actorInput,
        userId: IdentityUuidSchema.parse(actorInput.userId),
        accountId: IdentityUuidSchema.parse(actorInput.accountId),
      },
      lessonId = IdentityUuidSchema.parse(lessonInput),
      lesson = await this.deps.courses.findLessonWithContent(lessonId)
    if (!lesson?.isPublished) throw new LessonNotFoundError()
    const course = await this.deps.courses.findCourseById(lesson.courseId)
    if (
      !course ||
      !isCourseAccessible(course.status) ||
      (expectedCourseSlug !== undefined && course.slug !== expectedCourseSlug)
    )
      throw new LessonNotFoundError()
    const own = await this.deps.own.resolve({ actor, storage: provider }),
      context = own.context,
      window = captureLearningStorageWindow(context, this.deps.clock)
    const fromPurchase = archivedCreatorJourney(course)
    const commercialExempt = own.role !== null && isTeamRole(own.role)
    actor.privileged =
      commercialExempt && isStaffLearningPreviewActor({ ...actor, privileged: true })
    own.assertCurrent()
    const subjectId =
      context.kind === 'adult_account' ? context.accountId : context.scope.identity.profileId
    if (subjectId !== actor.userId) throw new LearningIdentityUnavailableError()
    let commerceAccessSource: AuthorizedLearningLesson['commerceAccessSource'] = null
    // Aberta só pela vaga (ao vivo, ou gravado marcado sem matrícula): a aula abre pela data do
    // encontro, não pela ordem do curso, então a trava sequencial não vale aqui.
    let seatOnly = false
    let grantDeadline = Infinity
    // Jornada única (J4c): o curso só vale no destino dele (app atestado, sujeito, equipe).
    if (!actor.privileged && actor.session && !courseServesSession(course, actor.session))
      throw new AccessDeniedError()
    if (context.kind === 'adult_account') {
      if (actor.accountId !== context.accountId) throw new AccessDeniedError()
      // Staff sees content only. Preview creates no fictional enrollment or learner license.
      if (!actor.privileged) {
        if (course.modality === 'live') throw new AccessDeniedError()
        // O canônico da Jornada (Kids com criança) também é do adulto (J4c).
        if (
          course.audience === 'kids' &&
          !isParentsCourse(course) &&
          course.origin !== 'shared_journey'
        )
          throw new AccessDeniedError()
        if (fromPurchase || !commercialExempt) {
          const {
            entitlement,
            course: currentCourse,
            familyProofUntil,
          } = await this.deps.legacy.requireById(
            context.accountId,
            course.id,
            actor.privileged,
            subjectId,
            { lessonId },
            actor.session,
          )
          if (currentCourse.id !== course.id || currentCourse.version !== course.version)
            throw new LearningIdentityUnavailableError()
          if (
            fromPurchase &&
            !activeCoursePurchase(entitlement, actor.userId, new Date(window.assertCurrent()))
          )
            throw new AccessDeniedError()
          const source = entitlement.toSnapshot()
          grantDeadline = Math.min(
            source.expiresAt?.getTime() ?? Infinity,
            familyProofUntil ?? Infinity,
          )
          commerceAccessSource = familyProofUntil
            ? null
            : {
                entitlementId: source.id,
                sourceKind: source.sourceKind,
                sourceId: source.sourceId,
                subscriptionId: source.subscriptionId,
              }
        }
      } else {
        const sid = IdentityUuidSchema.safeParse(actor.regularSessionId)
        if (!sid.success) throw new ForbiddenError('Entre novamente na sessão própria da equipe.')
        const proof = await this.deps.preview.read({
          purpose: 'learning_preview',
          actor: { userId: actor.userId, sessionId: sid.data },
          target: { kind: 'lesson', lessonId },
        })
        if (proof.state !== 'resolved')
          throw new ForbiddenError('A prévia exige uma sessão atual da equipe.')
        if (
          proof.request.actor.userId !== actor.userId ||
          proof.request.actor.sessionId !== sid.data ||
          proof.request.target.kind !== 'lesson' ||
          proof.request.target.lessonId !== lessonId ||
          Date.parse(proof.checkedAt) > window.assertCurrent()
        )
          throw new LearningIdentityUnavailableError()
        grantDeadline = Date.parse(proof.validUntil)
      }
    } else {
      if (
        actor.privileged ||
        actor.accountId !== context.scope.actor.userId ||
        course.audience !== 'kids' ||
        isParentsCourse(course)
      )
        throw new AccessDeniedError()
      // A regra vigente é V1 com comparação em sombra. A origem vem do Auth,
      // separada do criador histórico e do responsável que autorizou esta Study.
      // Curso gravado marcado "pode ser usado em turma ao vivo" (08/12/2026): sem matrícula ou
      // licença, vale a régua do ao vivo (licença positiva E vaga na aula), nunca o curso inteiro.
      const access =
        course.modality === 'recorded'
          ? await this.deps.recorded.read(context, course, action).catch((error: unknown) => {
              if (error instanceof AccessDeniedError && recordedCourseLiveCohortEligible(course))
                return null
              throw error
            })
          : null
      if (access) {
        access.assertCurrent()
        grantDeadline = Math.min(grantDeadline, Date.parse(access.validUntil))
        if (access.entitlement && !access.teamAccess) {
          const source = access.entitlement.toSnapshot()
          commerceAccessSource = {
            entitlementId: source.id,
            sourceKind: source.sourceKind,
            sourceId: source.sourceId,
            subscriptionId: source.subscriptionId,
          }
        }
      } else {
        const decision: AccessDecision = await this.deps.decisions.decide(
          context.scope.verifiedActor,
          { profileId: subjectId, resource: { kind: 'course', courseId: course.id }, action },
        )
        window.assertCurrent()
        if (decision.status === 'temporarily_unavailable')
          throw new LearningIdentityUnavailableError()
        if (decision.status !== 'allowed') throw new AccessDeniedError()
        if (decision.authorizationVersion !== context.scope.authorizationVersion)
          throw new LearningIdentityUnavailableError()
        grantDeadline = Math.min(grantDeadline, Date.parse(decision.validUntil))
        // A licença do curso não substitui a vaga efetiva na ocorrência desta aula.
        const open = await this.deps.live.open({
            profileId: subjectId,
            courseId: course.id,
            now: new Date(window.assertCurrent()),
          }),
          seat = open.find((item) => item.lessonId === lesson.id)
        if (!seat) throw new AccessDeniedError()
        seatOnly = true
        grantDeadline = Math.min(grantDeadline, seat.endsAt.getTime())
      }
    }
    const assertCurrent = () => {
      own.assertCurrent()
      const at = window.assertCurrent()
      if ((!Number.isFinite(grantDeadline) && grantDeadline !== Infinity) || at >= grantDeadline)
        throw new LearningIdentityUnavailableError()
      return at
    }
    assertCurrent()
    const qualified = LearningStorageContextSchema.parse({
      ...window.context,
      executionWindow: {
        checkedAt: window.started.toISOString(),
        validUntil: new Date(Math.min(window.deadline, grantDeadline)).toISOString(),
      },
    })
    return {
      context: qualified,
      lesson,
      course: seatOnly ? { ...course, sequentialLock: false } : course,
      commerceAccessSource,
      privileged: actor.privileged,
      assertCurrent,
    }
  }
}
