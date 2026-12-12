import { OwnRegularSessionScopeSchema } from '@sistemazero/core/account-session'
import { canonicalJson } from '@sistemazero/core/creations'
import type { AccountSessionLearningStorageContext } from '@sistemazero/core/learning-identity'
import type { FamilyAdultLicenseSelection } from '../../domain/access-rights/family-adult-license'
import { type Course, isCourseAccessible } from '../../domain/course/course'
import { courseServesSession, isSchoolCourse } from '../../domain/course/course-distribution'
import type { LearningCourseLicenseCoverage } from '../../domain/learning/learning-course-period'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { FamilyAdultLicenseReader } from '../../domain/ports/family-adult-license-reader.port'
import type { CapturedLearningStorage } from '../../domain/ports/learning-storage-provider.port'
import type { OwnRegularSessionAuthority } from '../../domain/ports/own-regular-session-authority.port'
import type { OwnedProfileCourseLicenseReader } from '../../domain/ports/owned-profile-course-license-reader.port'
import type { LearningExecutionActor } from './learning-lesson-authorization'

/** Financial fallback only; the caller must first establish the current physical learner. */
export class LearningAdultFamilyAccessService {
  constructor(
    private readonly deps: {
      regular: OwnRegularSessionAuthority
      licenses: FamilyAdultLicenseReader
      profiles?: OwnedProfileCourseLicenseReader
    },
  ) {}

  async readCourse(
    actor: LearningExecutionActor,
    context: AccountSessionLearningStorageContext,
    course: Course,
    captured: CapturedLearningStorage,
  ) {
    captured.assertCurrent()
    if (course.modality !== 'recorded' || isSchoolCourse(course)) return null
    const profile =
      context.kind === 'owned_learner_profile' && this.deps.profiles
        ? await this.deps.profiles.read(captured, course)
        : null
    captured.assertCurrent()
    if (profile?.state === 'covered')
      return { period: profile.period, validUntil: profile.validUntil }
    const family = await this.read(
      actor,
      context,
      {
        resource: { kind: 'course', courseId: course.id },
        action: 'read',
        catalogPublished: course.status === 'published',
      },
      captured,
    )
    if (family) return family
    if (profile?.state === 'unavailable') throw new LearningIdentityUnavailableError()
    return null
  }

  private async current(
    actor: LearningExecutionActor,
    context: AccountSessionLearningStorageContext,
    original: { assertCurrent(): number },
  ) {
    const started = original.assertCurrent()
    if (context.kind === 'learner_profile') return null
    const accountId =
        context.kind === 'adult_account' ? context.accountId : context.scope.session.accountId,
      subjectId =
        context.kind === 'adult_account' ? context.accountId : context.scope.identity.profileId,
      sessionId = actor.regularSessionId,
      originalEnd = context.executionWindow?.validUntil
    if (
      !sessionId ||
      !originalEnd ||
      actor.accountId !== accountId ||
      actor.userId !== subjectId ||
      (context.kind === 'owned_learner_profile' &&
        context.scope.request.actor.sessionId !== sessionId)
    )
      throw new LearningIdentityUnavailableError()
    const request = {
        purpose: 'own_regular_session' as const,
        includeFamilyMembership: true as const,
        actor: { userId: accountId, sessionId },
      },
      embedded = context.kind === 'owned_learner_profile' ? context.scope.session : null,
      parsed = OwnRegularSessionScopeSchema.safeParse(
        embedded?.familyMembership ? embedded : await this.deps.regular.read(request),
      )
    if (!parsed.success) throw new LearningIdentityUnavailableError()
    const proof = parsed.data
    const now = original.assertCurrent()
    if (
      proof.state !== 'resolved' ||
      canonicalJson(proof.request) !== canonicalJson(request) ||
      proof.accountId !== accountId ||
      !proof.familyMembership ||
      Date.parse(proof.checkedAt) > now ||
      (embedded !== null && proof.userVersion !== embedded.userVersion)
    )
      throw new LearningIdentityUnavailableError()
    const end = Math.min(started + 2000, Date.parse(originalEnd), Date.parse(proof.validUntil)),
      at = () => {
        const current = original.assertCurrent()
        if (current < Date.parse(proof.checkedAt) || current >= end)
          throw new LearningIdentityUnavailableError()
        return current
      }
    at()
    return {
      accountId,
      membership: {
        facts: proof.familyMembership,
        window: { checkedAt: proof.checkedAt, validUntil: new Date(end).toISOString() },
      },
      at,
    }
  }

  async read(
    actor: LearningExecutionActor,
    context: AccountSessionLearningStorageContext,
    selection: Omit<FamilyAdultLicenseSelection, 'accountId'>,
    original: { assertCurrent(): number },
  ) {
    const current = await this.current(actor, context, original)
    if (!current) return null
    const { accountId, membership, at } = current,
      coverage = await this.deps.licenses.read({ ...selection, accountId }, membership, at)
    at()
    if (coverage.state === 'unavailable') throw new LearningIdentityUnavailableError()
    return coverage.state === 'covered'
      ? { period: coverage.period, validUntil: coverage.validUntil }
      : null
  }

  async catalog(
    actor: LearningExecutionActor,
    context: AccountSessionLearningStorageContext,
    original: { assertCurrent(): number },
    captured?: CapturedLearningStorage,
  ) {
    if (context.kind === 'owned_learner_profile' && this.deps.profiles && !captured)
      throw new LearningIdentityUnavailableError()
    const profile =
      context.kind === 'owned_learner_profile' && captured && this.deps.profiles
        ? await this.deps.profiles.capture(captured)
        : null
    const current = await this.current(actor, context, original)
    if (!current) return null
    const snapshot = await this.deps.licenses.capture(current.membership, current.at)
    const at = () => {
      original.assertCurrent()
      profile?.assertCurrent()
      return current.at()
    }
    at()
    return {
      directCourseIds: [
        ...new Set([...snapshot.directCourseIds, ...(profile?.snapshot.directCourseIds ?? [])]),
      ],
      hasCatalogResource:
        snapshot.hasCatalogResource || !!profile?.snapshot.includesPublishedCourses,
      assertCurrent: at,
      project: (courses: readonly Course[]) => {
        const eligible = courses.filter(
            (course) =>
              course.modality === 'recorded' &&
              isCourseAccessible(course.status) &&
              !isSchoolCourse(course) &&
              (!actor.session || courseServesSession(course, actor.session)),
          ),
          instant = new Date(at()),
          owned = profile?.snapshot.projectCourses(eligible, instant),
          projection = snapshot.projectCourses(
            current.accountId,
            eligible.filter((course) => owned?.get(course.id)?.state !== 'covered'),
            instant,
          )
        if (projection.state === 'unavailable') throw new LearningIdentityUnavailableError()
        const result = new Map<
          string,
          Extract<LearningCourseLicenseCoverage, { state: 'covered' }>
        >(projection.courses)
        for (const [id, coverage] of owned ?? []) {
          if (coverage.state === 'covered') result.set(id, coverage)
          else if (coverage.state === 'unavailable' && !result.has(id))
            throw new LearningIdentityUnavailableError()
        }
        let end = Math.min(
          Date.parse(current.membership.window.validUntil),
          profile?.validUntil ?? Infinity,
        )
        for (const coverage of result.values())
          if (coverage.validUntil !== null) end = Math.min(end, coverage.validUntil)
        if (at() >= end) throw new LearningIdentityUnavailableError()
        return { courses: result, validUntil: end }
      },
    }
  }
}
