import type { CourseLearner } from '@sistemazero/core/course/learner'
import { isTeamRole } from '@sistemazero/core/identity'
import { LearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import { type CourseAudience, isCourseAccessible } from '../../domain/course/course'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import {
  independentCourseAccessReason,
  parentsCourseAccessReason,
} from '../../domain/entitlement/independent-course-access'
import {
  adultJourneyCopySlugs,
  adultSharedJourneyEntitlement,
  courseEnrollments,
  NO_ADULT_JOURNEY_READING,
} from '../../domain/learning/course-enrollment'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type { LearningCourseCollectionReader } from '../../domain/ports/learning-course-collection-reader.port'
import { computeProgress, resolveContinueLesson } from '../../domain/progress/progress'
import { assertKidsProfileOfAccount } from '../access/kids-profile-ownership'
import type { KidsProfileRegistry } from '../gamification/get-gamification.service'
import { lockedLessonSetForCourse } from '../lesson-locking/lesson-locking'
import { type MyCourseView, resolveSalesPageUrl, toMyCourseView } from '../mappers/views'
import type { LearnerLegacyRecordedAccessService } from './learner-legacy-recorded-access.service'
import type { LearningAdultFamilyAccessService } from './learning-adult-family-access.service'
import type { LearningCourseRequest } from './learning-course-authorization'
import type { LearningOwnIdentityService } from './learning-own-identity.service'
import { isStaffLearningPreviewActor } from './staff-learning-preview'

export interface CourseCollectionPreviewEntry {
  courseId: string
  courseSlug: string
  title: string
  subtitle: string | null
  description: string | null
  coverImageUrl: string | null
  audience: CourseAudience
  level: string
  track: string
  salesPageUrl: string | null
  createdAt: string
}
export type NativeCourseCollectionView =
  | { viewMode: 'study'; courses: MyCourseView[] }
  | { viewMode: 'content_preview'; courses: CourseCollectionPreviewEntry[] }

/** Uma coleção usa uma identidade e uma origem V1, com fatos nativos e a mesma janela até o retorno. */
export class LearnerCoursesService {
  constructor(
    private readonly deps: {
      own: Pick<LearningOwnIdentityService, 'resolve'>
      adultFamily?: Pick<LearningAdultFamilyAccessService, 'catalog'>
      recorded: Pick<LearnerLegacyRecordedAccessService, 'collection'>
      entitlements: Pick<EntitlementRepository, 'listActiveByUser'>
      courses: Pick<
        CourseRepository,
        | 'listPublishedCourses'
        | 'findAccessibleCoursesBySlugs'
        | 'findCoursesByIds'
        | 'adultJourneyReading'
      >
      facts: LearningCourseCollectionReader
      /** Lote FC1: o perfil Kids precisa estar admitido na conta (no lugar do currículo da Jornada). */
      kidsRegistry: KidsProfileRegistry
      clock: () => Date
    },
  ) {}
  async list(
    request: LearningCourseRequest,
    audience: CourseAudience = 'adult',
    learner: CourseLearner = 'child',
  ): Promise<NativeCourseCollectionView> {
    const own = await this.deps.own.resolve(request)
    if (
      own.context.kind === 'adult_account' &&
      own.sessionKind === 'regular' &&
      isStaffLearningPreviewActor(request.actor) &&
      own.role &&
      isTeamRole(own.role)
    ) {
      const published = await this.deps.courses.listPublishedCourses(audience, learner)
      own.assertCurrent()
      return {
        viewMode: 'content_preview',
        courses: published.map((course) => ({
          courseId: course.id,
          courseSlug: course.slug,
          title: course.title,
          subtitle: course.subtitle,
          description: course.description,
          coverImageUrl: course.coverImageUrl,
          audience: course.audience,
          level: course.level,
          track: course.track,
          salesPageUrl: resolveSalesPageUrl(course),
          createdAt: course.createdAt.toISOString(),
        })),
      }
    }
    const commercialExempt =
      own.context.kind !== 'learner_profile' && own.role !== null && isTeamRole(own.role)
    const child = own.context.kind === 'learner_profile',
      parents = learner === 'parents'
    if (parents && audience !== 'kids') return { viewMode: 'study', courses: [] }
    if (child && (audience !== 'kids' || parents)) return { viewMode: 'study', courses: [] }
    if (!child && audience === 'kids' && !parents) throw new AccessDeniedError()
    const readOwnActive = (at: Date) => {
      if (own.context.kind === 'learner_profile') throw new LearningIdentityUnavailableError()
      const accountId =
        own.context.kind === 'adult_account'
          ? own.context.accountId
          : own.context.scope.session.accountId
      return this.deps.entitlements.listActiveByUser(accountId, at)
    }
    const recorded = child ? await this.deps.recorded.collection(own.context) : null,
      context = recorded?.context ?? own.context,
      ownAccountId =
        own.context.kind === 'adult_account'
          ? own.context.accountId
          : own.context.kind === 'owned_learner_profile'
            ? own.context.scope.session.accountId
            : null,
      window = captureLearningStorageWindow(context, this.deps.clock),
      active = recorded ? recorded.active : await readOwnActive(new Date(own.assertCurrent())),
      expected = new Map(active.map((item) => [item.id, item.toSnapshot()])),
      // Jornada única (J7): depois da conversão, a matrícula da cópia `-adulto` vale no canônico.
      adultReader = !child && !parents && audience === 'adult',
      reading = adultReader
        ? await this.deps.courses.adultJourneyReading()
        : NO_ADULT_JOURNEY_READING,
      selection = courseEnrollments(active, audience, reading.aliases),
      sharedForAdult = (course: { origin?: string | null }) =>
        adultReader && course.origin === 'shared_journey',
      // O curso da Jornada vale para o adulto pela compra da cópia ou pela chave-mestra dele; a
      // compra do Kids pelo slug do canônico não conta.
      entitlementFor = (course: { slug: string; origin?: string | null }) =>
        sharedForAdult(course)
          ? adultSharedJourneyEntitlement(course.slug, active, reading)
          : selection.forCourse(course.slug)
    let deadline = window.deadline,
      last = window.started.getTime(),
      closed = false
    const assertCurrent = () => {
      if (closed) throw new LearningIdentityUnavailableError()
      try {
        own.assertCurrent()
        recorded?.assertCurrent()
        const at = window.assertCurrent()
        if (at < last || at >= deadline) throw new LearningIdentityUnavailableError()
        last = at
        return at
      } catch (error) {
        closed = true
        throw error
      }
    }
    assertCurrent()
    const family =
      !child && !commercialExempt && this.deps.adultFamily
        ? await this.deps.adultFamily.catalog(
            request.actor,
            own.context,
            { assertCurrent },
            own.captured,
          )
        : null
    assertCurrent()
    const profileLicense = recorded?.profileLicense
    if (
      !commercialExempt &&
      !selection.master &&
      !selection.bySlug.size &&
      !profileLicense &&
      !family?.hasCatalogResource &&
      !family?.directCourseIds.length
    )
      return { viewMode: 'study', courses: [] }
    const candidates =
      commercialExempt || selection.master || profileLicense || family?.hasCatalogResource
        ? await this.deps.courses.listPublishedCourses(audience, learner)
        : await this.deps.courses.findAccessibleCoursesBySlugs(
            [...selection.bySlug.keys()],
            learner,
          )
    if ((selection.master || family?.hasCatalogResource) && selection.bySlug.size) {
      const present = new Set(candidates.map((course) => course.slug)),
        missing = [...selection.bySlug.keys()].filter((slug) => !present.has(slug))
      if (missing.length)
        candidates.push(...(await this.deps.courses.findAccessibleCoursesBySlugs(missing, learner)))
    }
    if (family?.directCourseIds.length) {
      const present = new Set(candidates.map((course) => course.id)),
        missing = family.directCourseIds.filter((id) => !present.has(id))
      if (missing.length) candidates.push(...(await this.deps.courses.findCoursesByIds(missing)))
    }
    if (profileLicense && recorded.profileCourseIds?.length) {
      const present = new Set(candidates.map((course) => course.id))
      const missing = recorded.profileCourseIds.filter((id) => !present.has(id))
      if (missing.length) candidates.push(...(await this.deps.courses.findCoursesByIds(missing)))
    }
    assertCurrent()
    const familyProjection = family?.project(candidates)
    if (familyProjection) deadline = Math.min(deadline, familyProjection.validUntil)
    assertCurrent()
    const courses = candidates.filter(
        (course) =>
          course.modality === 'recorded' &&
          isCourseAccessible(course.status) &&
          (!profileLicense || profileLicense(course) !== null) &&
          (child ||
            commercialExempt ||
            entitlementFor(course) !== null ||
            familyProjection?.courses.has(course.id)) &&
          !(reading.converted && course.origin === 'journey_copy') &&
          (course.audience === audience ||
            (sharedForAdult(course) &&
              (commercialExempt ||
                entitlementFor(course) !== null ||
                familyProjection?.courses.has(course.id)))),
      ),
      courseIds = courses.map((course) => course.id),
      selected = courses.flatMap((course) => {
        const item = entitlementFor(course)
        return item ? [item] : []
      })
    for (const item of selected) {
      if (!item.isActiveAt(new Date(assertCurrent()))) throw new LearningIdentityUnavailableError()
      if (item.expiresAt) deadline = Math.min(deadline, item.expiresAt.getTime())
    }
    assertCurrent()
    if (!courses.length) return { viewMode: 'study', courses: [] }
    if (child && context.kind === 'learner_profile' && !recorded?.teamAccess) {
      await assertKidsProfileOfAccount(
        this.deps.kidsRegistry,
        context.scope.identity.profileId,
        context.scope.identity.creatorAccountSnapshotId,
      )
      assertCurrent()
    }
    const clipped = LearningStorageContextSchema.parse({
        ...context,
        executionWindow: {
          checkedAt: window.started.toISOString(),
          validUntil: new Date(deadline).toISOString(),
        },
      }),
      facts = await this.deps.facts.read(clipped, courseIds)
    assertCurrent()
    const result: MyCourseView[] = []
    for (const course of courses) {
      const state = facts.courses.get(course.id),
        entitlement = entitlementFor(course),
        familyLicense = familyProjection?.courses.get(course.id),
        license = profileLicense?.(course)
      if (
        !state ||
        state.course.version !== course.version ||
        (!entitlement && !license && !familyLicense && !commercialExempt)
      )
        throw new LearningConflictError()
      const direct = license?.independent
          ? ('profile-license' as const)
          : parents
            ? parentsCourseAccessReason(course.slug, active, new Date(assertCurrent()))
            : // A compra avulsa da cópia `-adulto` vale no canônico depois da conversão (J7).
              ([
                ...(sharedForAdult(course) ? [] : [course.slug]),
                ...adultJourneyCopySlugs(course.slug, reading),
              ]
                .map((slug) =>
                  independentCourseAccessReason(slug, active, new Date(assertCurrent())),
                )
                .find(Boolean) ?? null),
        complete = new Set(state.completedLessonIds),
        ordered = state.modules.flatMap((module) => module.lessons.map((lesson) => lesson.id)),
        locked = lockedLessonSetForCourse(course, ordered, complete, false)
      let resume = state.lastAccess?.lessonId ?? null
      if (resume && locked.has(resume))
        resume = resolveContinueLesson(state.modules, complete, resume, locked)
      result.push({
        ...toMyCourseView(
          course,
          entitlement ?? {
            accessType: license?.resource.kind === 'journey' ? 'journey' : 'course',
            expiresAt: familyLicense
              ? familyLicense.period.endsAt
              : license?.coverage.validUntil == null
                ? null
                : new Date(license.coverage.validUntil).toISOString(),
          },
          computeProgress(state.completedLessons, state.totalLessons),
          resume,
          facts.milestones.get(course.id),
        ),
        accessReason:
          recorded?.teamAccess || commercialExempt
            ? 'staff'
            : (direct ?? (familyLicense ? 'family-license' : 'journey')),
      })
      recorded?.observe(course.id, true)
    }
    if (recorded) await recorded.verify(selected)
    else {
      const fresh = await readOwnActive(new Date(assertCurrent())),
        byId = new Map(fresh.map((item) => [item.id, item]))
      for (const item of selected) {
        const old = expected.get(item.id),
          next = byId.get(item.id),
          snapshot = next?.toSnapshot()
        if (
          !old ||
          !next ||
          !snapshot ||
          snapshot.version !== old.version ||
          snapshot.userId !== ownAccountId ||
          snapshot.revokedAt ||
          !next.isActiveAt(new Date(assertCurrent()))
        )
          throw new LearningIdentityUnavailableError()
      }
    }
    assertCurrent()
    const latest = await this.deps.courses.findCoursesByIds(courseIds),
      byId = new Map(latest.map((course) => [course.id, course]))
    if (courses.some((course) => byId.get(course.id)?.version !== course.version))
      throw new LearningConflictError()
    assertCurrent()
    return { viewMode: 'study', courses: result }
  }
}
