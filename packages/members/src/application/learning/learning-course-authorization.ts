import type { AccessDecision, ResourceRef } from '@sistemazero/core/access-rights'
import type { CommerceAccessSource } from '@sistemazero/core/commerce'
import { InstantSchema } from '@sistemazero/core/contracts'
import { isParentsCourse } from '@sistemazero/core/course/learner'
import { recordedCourseLiveCohortEligible } from '@sistemazero/core/course/modality'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema, isTeamRole } from '@sistemazero/core/identity'
import {
  type LearningOwnReadReceipt,
  LearningOwnReadReceiptSchema,
  type AccountSessionLearningStorageContext as LearningStorageContext,
  AccountSessionLearningStorageContextSchema as LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import {
  archivedCreatorJourney,
  type Course,
  type CourseAudience,
  isCourseAccessible,
} from '../../domain/course/course'
import { CourseNotFoundError } from '../../domain/course/course.errors'
import { courseMatchesRead, courseServesSession } from '../../domain/course/course-distribution'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { activeCoursePurchase } from '../../domain/entitlement/independent-course-access'
import {
  type LearningCoursePeriod,
  learningCoursePeriod,
} from '../../domain/learning/learning-course-period'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LearningLiveLessonReader } from '../../domain/ports/learning-live-lesson-reader.port'
import type { OwnRegularSessionAuthority } from '../../domain/ports/own-regular-session-authority.port'
import type { StaffLearningPreviewAuthority } from '../../domain/ports/staff-learning-preview-authority.port'
import type { CheckAccessService } from '../access/check-access.service'
import type { AccessDecisionService } from '../access-rights/access-decision.service'
import type { AccessView, CourseAccessReason } from '../mappers/views'
import type { LearnerLegacyRecordedAccessService } from './learner-legacy-recorded-access.service'
import type { LearningExecutionActor } from './learning-lesson-authorization'
import { LearningOwnIdentityService } from './learning-own-identity.service'
import type { LearningStorageProvider } from './learning-storage-provider'
import { isStaffLearningPreviewActor } from './staff-learning-preview'

export interface LearningCourseRequest {
  actor: LearningExecutionActor & { sessionExpiresAt?: string }
  storage: LearningStorageProvider
}
interface AuthorizedCourseBase {
  course: Course
  access: AccessView
  period: LearningCoursePeriod | null
  familyCatalogEndsAt?: string
  accessReason?: CourseAccessReason
  window: { checkedAt: string; validUntil: string }
  readReceipt: LearningOwnReadReceipt | null
  assertCurrent(): number
}
export type AuthorizedLearningCourse = AuthorizedCourseBase &
  (
    | { mode: 'content_preview'; context: null; commerceAccessSource: null; liveLessonIds: null }
    | {
        mode: 'study'
        context: LearningStorageContext
        commerceAccessSource: CommerceAccessSource | null
        liveLessonIds: ReadonlySet<string> | null
      }
  )

/** Autoridade própria do curso: nenhuma aula aleatória, matrícula virtual ou conta pagadora substitui o sujeito. */
export class LearningCourseAuthorization {
  constructor(
    private readonly deps: {
      courses: Pick<CourseRepository, 'findCourseById' | 'findCourseBySlug'>
      legacy: Pick<CheckAccessService, 'requireById'>
      recorded: Pick<LearnerLegacyRecordedAccessService, 'read'>
      decisions: Pick<AccessDecisionService, 'decide'>
      rights: Pick<AccessRightsRepository, 'evidence'>
      live: LearningLiveLessonReader
      preview: StaffLearningPreviewAuthority
      regular: OwnRegularSessionAuthority
      clock: () => Date
    },
  ) {}

  async course(
    request: LearningCourseRequest,
    reference: { kind: 'slug'; slug: string } | { kind: 'id'; courseId: string },
    audience?: CourseAudience,
  ): Promise<AuthorizedLearningCourse> {
    const started = this.deps.clock().getTime(),
      actor = {
        ...request.actor,
        userId: IdentityUuidSchema.parse(request.actor.userId),
        accountId: IdentityUuidSchema.parse(request.actor.accountId),
      }
    if (!Number.isFinite(started)) throw new LearningIdentityUnavailableError()
    let deadline = Math.min(
        started + 2000,
        actor.sessionExpiresAt ? Date.parse(InstantSchema.parse(actor.sessionExpiresAt)) : Infinity,
      ),
      last = started
    const assertCurrent = () => {
      const at = this.deps.clock().getTime()
      if (!Number.isFinite(at) || at < last || at >= deadline)
        throw new LearningIdentityUnavailableError()
      last = at
      return at
    }
    assertCurrent()
    const course =
      reference.kind === 'slug'
        ? await this.deps.courses.findCourseBySlug(reference.slug)
        : await this.deps.courses.findCourseById(IdentityUuidSchema.parse(reference.courseId))
    if (
      !course ||
      !isCourseAccessible(course.status) ||
      !courseMatchesRead(course, audience, actor.session)
    )
      throw new CourseNotFoundError()
    assertCurrent()
    // Study tokens deliberately retain the team's role. Only a regular SID requests
    // content preview; a Study must keep its profile and prove current access below.
    if (isStaffLearningPreviewActor(actor)) {
      if (actor.userId !== actor.accountId) throw new AccessDeniedError()
      const sessionId = IdentityUuidSchema.parse(actor.regularSessionId),
        proof = await this.deps.preview.read({
          purpose: 'learning_preview',
          actor: { userId: actor.userId, sessionId },
          target: { kind: 'course', courseId: course.id },
        })
      if (proof.state !== 'resolved')
        throw new ForbiddenError('A prévia exige uma sessão atual da equipe.')
      if (
        proof.request.actor.userId !== actor.userId ||
        proof.request.actor.sessionId !== sessionId ||
        proof.request.target.kind !== 'course' ||
        proof.request.target.courseId !== course.id ||
        Date.parse(proof.checkedAt) > assertCurrent()
      )
        throw new LearningIdentityUnavailableError()
      deadline = Math.min(deadline, Date.parse(proof.validUntil))
      assertCurrent()
      return {
        mode: 'content_preview',
        readReceipt: actor.sessionExpiresAt
          ? LearningOwnReadReceiptSchema.parse({
              authority: {
                actor: { userId: actor.userId, sessionId },
                subject: { kind: 'adult_account', accountId: actor.userId },
                sessionKind: 'regular',
                jwtExpiresAt: actor.sessionExpiresAt,
              },
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(deadline).toISOString(),
            })
          : null,
        context: null,
        commerceAccessSource: null,
        liveLessonIds: null,
        course,
        access: { accessType: 'staff_preview', expiresAt: null },
        period: null,
        window: {
          checkedAt: new Date(started).toISOString(),
          validUntil: new Date(deadline).toISOString(),
        },
        accessReason: 'staff',
        assertCurrent,
      }
    }
    // Jornada única (J4c): o curso só vale no destino dele (app atestado, sujeito, equipe).
    if (actor.session && !courseServesSession(course, actor.session)) throw new AccessDeniedError()
    const own = await new LearningOwnIdentityService({
        regular: this.deps.regular,
        clock: this.deps.clock,
      }).resolve(request),
      context = own.context,
      window = captureLearningStorageWindow(context, this.deps.clock)
    deadline = Math.min(deadline, window.deadline)
    assertCurrent()
    let familyCatalogEndsAt: string | undefined
    let access: AccessView,
      period: LearningCoursePeriod | null,
      commerceAccessSource: CommerceAccessSource | null = null,
      accessReason: CourseAccessReason | undefined,
      liveLessonIds: ReadonlySet<string> | null = null
    if (context.kind === 'adult_account') {
      if (
        context.accountId !== actor.accountId ||
        actor.userId !== context.accountId ||
        course.modality === 'live'
      )
        throw new AccessDeniedError()
      // O canônico da Jornada (Kids com criança) também é do adulto (J4c).
      if (
        course.audience === 'kids' &&
        !isParentsCourse(course) &&
        course.origin !== 'shared_journey'
      )
        throw new AccessDeniedError()
      if (!archivedCreatorJourney(course) && own.role && isTeamRole(own.role)) {
        access = { accessType: 'course', expiresAt: null }
        period = null
        accessReason = 'staff'
      } else {
        const legacy = await this.deps.legacy.requireById(
            actor.accountId,
            course.id,
            false,
            actor.userId,
            'course',
            actor.session,
          ),
          state = legacy.entitlement.toSnapshot()
        if (legacy.course.id !== course.id || legacy.course.version !== course.version)
          throw new LearningIdentityUnavailableError()
        if (
          (archivedCreatorJourney(course) &&
            !activeCoursePurchase(legacy.entitlement, actor.userId, new Date(assertCurrent()))) ||
          state.userId !== actor.userId ||
          state.status !== 'active' ||
          state.revokedAt ||
          !legacy.entitlement.isActiveAt(new Date(assertCurrent()))
        )
          throw new AccessDeniedError()
        familyCatalogEndsAt = legacy.familyProofUntil
          ? state.expiresAt?.toISOString()
          : legacy.familyCatalogEndsAt
        period = legacy.familyProofUntil
          ? null
          : state.expiresAt || state.snapshot.accessPolicy?.mode === 'lifetime'
            ? {
                startsAt: state.snapshot.accessStartsAt ?? state.grantedAt.toISOString(),
                endsAt: state.expiresAt?.toISOString() ?? null,
              }
            : null
        if (state.expiresAt) deadline = Math.min(deadline, state.expiresAt.getTime())
        access = { accessType: state.accessType, expiresAt: state.expiresAt?.toISOString() ?? null }
        if (legacy.familyProofUntil) deadline = Math.min(deadline, legacy.familyProofUntil)
        commerceAccessSource = legacy.familyProofUntil
          ? null
          : {
              entitlementId: state.id,
              sourceKind: state.sourceKind,
              sourceId: state.sourceId,
              subscriptionId: state.subscriptionId,
            }
        accessReason = legacy.accessReason
      }
    } else {
      if (
        actor.userId !== context.scope.identity.profileId ||
        actor.accountId !== context.scope.actor.userId ||
        course.audience !== 'kids' ||
        isParentsCourse(course)
      )
        throw new AccessDeniedError()
      // Curso gravado marcado "pode ser usado em turma ao vivo" (08/12/2026): sem matrícula ou
      // licença do curso, vale a régua do ao vivo (licença positiva E vaga), que abre só as aulas
      // dos encontros (`liveLessonIds`), nunca o curso inteiro.
      const legacy =
        course.modality === 'recorded'
          ? await this.deps.recorded.read(context, course).catch((error: unknown) => {
              if (error instanceof AccessDeniedError && recordedCourseLiveCohortEligible(course))
                return null
              throw error
            })
          : null
      if (legacy) {
        deadline = Math.min(deadline, Date.parse(legacy.validUntil))
        assertCurrent()
        if (legacy.license) {
          access = {
            accessType: legacy.license.resource.kind === 'journey' ? 'journey' : 'course',
            expiresAt: legacy.license.period.endsAt,
          }
          period = legacy.license.period
        } else {
          const source = legacy.entitlement.toSnapshot()
          access = {
            accessType: source.accessType,
            expiresAt: source.expiresAt?.toISOString() ?? null,
          }
          period =
            source.expiresAt || source.snapshot.accessPolicy?.mode === 'lifetime'
              ? {
                  startsAt: source.snapshot.accessStartsAt ?? source.grantedAt.toISOString(),
                  endsAt: source.expiresAt?.toISOString() ?? null,
                }
              : null
          commerceAccessSource = legacy.teamAccess
            ? null
            : {
                entitlementId: source.id,
                sourceKind: source.sourceKind,
                sourceId: source.sourceId,
                subscriptionId: source.subscriptionId,
              }
        }
        accessReason = legacy.accessReason
      } else {
        const resources: ResourceRef[] = [{ kind: 'course', courseId: course.id }]
        let positive: {
          resource: ResourceRef
          decision: Extract<AccessDecision, { status: 'allowed' }>
        } | null = null
        for (const resource of resources) {
          const decision = await this.deps.decisions.decide(context.scope.verifiedActor, {
            profileId: actor.userId,
            resource,
            action: 'read',
          })
          assertCurrent()
          if (decision.status === 'temporarily_unavailable')
            throw new LearningIdentityUnavailableError()
          if (decision.status === 'allowed') {
            if (decision.authorizationVersion !== context.scope.authorizationVersion)
              throw new LearningIdentityUnavailableError()
            positive = { resource, decision }
            break
          }
          if (decision.reason === 'policy_blocked' || decision.reason === 'admission_pending')
            throw new AccessDeniedError()
        }
        if (!positive) throw new AccessDeniedError()
        deadline = Math.min(deadline, Date.parse(positive.decision.validUntil))
        const selection = {
            profileId: actor.userId,
            resource: positive.resource,
            action: 'read' as const,
          },
          evidence = await this.deps.rights.evidence(selection)
        period = learningCoursePeriod(
          selection,
          positive.decision,
          evidence,
          new Date(assertCurrent()),
        )
        access = {
          accessType: positive.resource.kind === 'journey' ? 'journey' : 'course',
          expiresAt: period.endsAt,
        }
        // Ao vivo, ou gravado marcado sem matrícula: a vaga decide quais aulas abrem.
        const seats = await this.deps.live.open({
          profileId: actor.userId,
          courseId: course.id,
          now: new Date(assertCurrent()),
        })
        if (!seats.length) throw new AccessDeniedError()
        liveLessonIds = new Set(seats.map((seat) => seat.lessonId))
        deadline = Math.min(deadline, ...seats.map((seat) => seat.endsAt.getTime()))
      }
    }
    assertCurrent()
    return {
      mode: 'study',
      readReceipt: own.authority
        ? LearningOwnReadReceiptSchema.parse({
            authority: own.authority,
            checkedAt: new Date(started).toISOString(),
            validUntil: new Date(deadline).toISOString(),
          })
        : null,
      // Aberto só pela vaga: as aulas abrem pela data do encontro, sem a trava sequencial.
      course: liveLessonIds ? { ...course, sequentialLock: false } : course,
      access,
      period,
      ...(familyCatalogEndsAt ? { familyCatalogEndsAt } : {}),
      commerceAccessSource,
      liveLessonIds,
      accessReason,
      window: {
        checkedAt: new Date(started).toISOString(),
        validUntil: new Date(deadline).toISOString(),
      },
      context: LearningStorageContextSchema.parse({
        ...window.context,
        executionWindow: {
          checkedAt: new Date(started).toISOString(),
          validUntil: new Date(deadline).toISOString(),
        },
      }),
      assertCurrent,
    }
  }
}
