import type { AccessAction } from '@sistemazero/core/access-rights'
import { isParentsCourse } from '@sistemazero/core/course/learner'
import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import {
  familyCourseSupplements,
  type GrantEvidence,
} from '../../domain/access-rights/access-facts'
import { archivedCreatorJourney, type Course, isCourseAccessible } from '../../domain/course/course'
import { courseServesSession } from '../../domain/course/course-distribution'
import { EntitlementAggregate } from '../../domain/entitlement/entitlement.aggregate'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import {
  activeCoursePurchase,
  independentCourseAccessReason,
} from '../../domain/entitlement/independent-course-access'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type { LearnerLegacyAccessOriginAuthority } from '../../domain/ports/learner-legacy-access-origin-authority.port'
import { assertKidsProfileOfAccount } from '../access/kids-profile-ownership'
import type { AccessShadowService } from '../access-rights/access-shadow.service'
import type { KidsProfileRegistry } from '../gamification/get-gamification.service'
import { profileCourseCoverage } from './profile-course-coverage'
import {
  type ProfileRecordedLicenseAuthority,
  readProfileRecordedLicense,
} from './profile-recorded-license'
import { resolveRecordedLearningOrigin } from './recorded-learning-origin'

function isKidsCourse(course: Course) {
  return (
    course.audience === 'kids' &&
    !isParentsCourse(course) &&
    courseServesSession(course, {
      subjectKind: 'learner_profile',
      app: 'kids',
      schoolStaff: false,
    })
  )
}

/** Guarda V1 preservada durante a sombra. Origem comercial factual e sujeito de estudo têm funções distintas. */
export class LearnerLegacyRecordedAccessService {
  constructor(
    private readonly deps: {
      origin: LearnerLegacyAccessOriginAuthority
      entitlements: Pick<
        EntitlementRepository,
        'findActiveForCourse' | 'listActiveByUser' | 'findById'
      >
      courses: Pick<CourseRepository, 'findCourseById'>
      /** Lote FC1: o perfil precisa estar admitido na conta (no lugar do currículo da Jornada). */
      kidsRegistry: KidsProfileRegistry
      shadow: Pick<AccessShadowService, 'observeRecordedCourse'>
      clock: () => Date
      positive?: ProfileRecordedLicenseAuthority
    },
  ) {}
  /** Uma prova Auth para toda a coleção; matrícula e dados do aprendiz mantêm origens distintas. */
  async collection(input: LearningStorageContext) {
    const captured = captureLearningStorageWindow(input, this.deps.clock),
      origin = await resolveRecordedLearningOrigin(captured, this.deps.origin),
      accountId = origin.accountId,
      active = origin.teamAccess
        ? [
            EntitlementAggregate.virtualAllCourses(
              origin.teamAccess.accountId,
              new Date(origin.assertCurrent()),
              'kids',
            ),
          ]
        : accountId
          ? await this.deps.entitlements.listActiveByUser(
              accountId,
              new Date(origin.assertCurrent()),
            )
          : []
    origin.assertCurrent()
    const expected = new Map(active.map((item) => [item.id, item.toSnapshot()]))
    const profileId = origin.context.scope.identity.profileId
    const supplemental = origin.familyLegacy && !origin.teamAccess
    const inventory =
      (origin.allocationRequired || supplemental) && !origin.teamAccess
        ? this.deps.positive?.inventory
        : undefined
    if (origin.allocationRequired && !origin.teamAccess && !inventory)
      throw new LearningIdentityUnavailableError()
    const readEvidence = async (store: NonNullable<typeof inventory>) => {
      const all = await store.profileEvidence(profileId)
      return supplemental
        ? familyCourseSupplements(all, profileId, origin.context.scope.verifiedActor.familyId)
        : all
    }
    const evidence = inventory ? await readEvidence(inventory) : null
    origin.assertCurrent()
    const selectedLicenses = new Map<
      string,
      { course: Course; ids: readonly string[]; seal: string }
    >()
    const seal = (items: readonly GrantEvidence[], ids: readonly string[]) =>
      JSON.stringify(
        items
          .filter((item) => ids.includes(item.grant.id))
          .sort((a, b) => a.grant.id.localeCompare(b.grant.id)),
      )
    for (const item of active) {
      const state = item.toSnapshot()
      if (
        state.userId !== (origin.teamAccess?.accountId ?? accountId) ||
        state.status !== 'active' ||
        state.revokedAt ||
        !item.isActiveAt(new Date(origin.assertCurrent()))
      )
        throw new LearningIdentityUnavailableError()
    }
    return {
      active,
      accountId,
      teamAccess: origin.teamAccess,
      context: origin.context,
      assertCurrent: origin.assertCurrent,
      observe: (courseId: string, allowed: boolean) =>
        this.deps.shadow.observeRecordedCourse(
          origin.context.scope.identity.profileId,
          courseId,
          allowed,
          'read',
        ),
      ...(evidence !== null && (!supplemental || evidence.length > 0)
        ? {
            supplemental,
            includesCourseCatalog: evidence.some(
              ({ grant }) =>
                grant.resource.kind === 'journey' || grant.resource.kind === 'digital_catalog',
            ),
            profileCourseIds: [
              ...new Set(
                evidence.flatMap((item) =>
                  item.grant.resource.kind === 'course' ? [item.grant.resource.courseId] : [],
                ),
              ),
            ],
            profileLicense: (course: Course) => {
              if (supplemental && !isKidsCourse(course)) return null
              const covered = profileCourseCoverage(
                profileId,
                course,
                evidence,
                new Date(origin.assertCurrent()),
              )
              if (covered)
                selectedLicenses.set(course.id, {
                  course,
                  ids: covered.coverage.sourceGrantIds,
                  seal: seal(evidence, covered.coverage.sourceGrantIds),
                })
              return supplemental && covered?.directCourse
                ? { ...covered, independent: true }
                : covered
            },
          }
        : {}),
      verify: async (selected: readonly EntitlementAggregate[]) => {
        origin.assertCurrent()
        if (origin.teamAccess) {
          if (selected.some((item) => item !== active[0]))
            throw new LearningIdentityUnavailableError()
          return
        }
        if (inventory && (origin.allocationRequired || selectedLicenses.size > 0)) {
          const latest = await readEvidence(inventory)
          origin.assertCurrent()
          for (const { course, ids, seal: previous } of selectedLicenses.values()) {
            const fresh = profileCourseCoverage(
              profileId,
              course,
              latest,
              new Date(origin.assertCurrent()),
            )
            if (
              !fresh ||
              fresh.coverage.sourceGrantIds.length !== ids.length ||
              fresh.coverage.sourceGrantIds.some((id) => !ids.includes(id)) ||
              seal(latest, ids) !== previous
            )
              throw new LearningIdentityUnavailableError()
          }
          if (origin.allocationRequired) {
            if (selected.length) throw new LearningIdentityUnavailableError()
            return
          }
        }
        if (!accountId) {
          if (selected.length) throw new LearningIdentityUnavailableError()
          return
        }
        const fresh = await this.deps.entitlements.listActiveByUser(
            accountId,
            new Date(origin.assertCurrent()),
          ),
          byId = new Map(fresh.map((item) => [item.id, item]))
        origin.assertCurrent()
        for (const selectedItem of selected) {
          const old = expected.get(selectedItem.id),
            next = byId.get(selectedItem.id),
            state = next?.toSnapshot()
          if (
            !old ||
            !next ||
            !state ||
            state.userId !== accountId ||
            state.version !== old.version ||
            state.status !== 'active' ||
            state.revokedAt ||
            !next.isActiveAt(new Date(origin.assertCurrent()))
          )
            throw new LearningIdentityUnavailableError()
        }
      },
    }
  }
  async read(input: LearningStorageContext, courseInput: Course, action: AccessAction = 'read') {
    const current = captureLearningStorageWindow(input, this.deps.clock),
      context = current.context,
      course = structuredClone(courseInput)
    if (
      context.kind !== 'learner_profile' ||
      !isKidsCourse(course) ||
      course.modality !== 'recorded' ||
      !isCourseAccessible(course.status)
    )
      throw new AccessDeniedError()
    const origin = await resolveRecordedLearningOrigin(current, this.deps.origin),
      expected = origin.context.scope,
      accountId = origin.accountId,
      profileId = expected.identity.profileId
    let deadline = origin.deadline
    const assertCurrent = () => {
      const at = origin.assertCurrent()
      if (at >= deadline) throw new LearningIdentityUnavailableError()
      return at
    }
    const denied = (): never => {
      this.deps.shadow.observeRecordedCourse(profileId, course.id, false, action)
      throw new AccessDeniedError()
    }
    const fromPurchase = archivedCreatorJourney(course)
    if (fromPurchase && origin.teamAccess) return denied()
    if (origin.teamAccess) {
      const catalogue = await this.deps.courses.findCourseById(course.id)
      assertCurrent()
      if (!catalogue || catalogue.version !== course.version)
        throw new LearningIdentityUnavailableError()
      this.deps.shadow.observeRecordedCourse(profileId, course.id, true, action)
      return {
        course,
        entitlement: EntitlementAggregate.virtualAllCourses(
          origin.teamAccess.accountId,
          new Date(assertCurrent()),
          'kids',
        ),
        license: null,
        accessReason: 'staff' as const,
        teamAccess: origin.teamAccess,
        checkedAt: current.started.toISOString(),
        validUntil: new Date(deadline).toISOString(),
        assertCurrent,
        context: LearningStorageContextSchema.parse({
          ...context,
          executionWindow: {
            checkedAt: current.started.toISOString(),
            validUntil: new Date(deadline).toISOString(),
          },
        }),
      }
    }
    const entitlement =
      !origin.allocationRequired && accountId
        ? await this.deps.entitlements.findActiveForCourse(
            accountId,
            course.slug,
            new Date(assertCurrent()),
            fromPurchase
              ? { paymentOnly: true, masterType: null }
              : { masterType: 'all_kids_courses' },
          )
        : null
    assertCurrent()
    if (fromPurchase && !entitlement && !origin.allocationRequired) return denied()
    const supplemental = origin.familyLegacy && !entitlement && !!this.deps.positive
    if (origin.allocationRequired || supplemental) {
      const license = await readProfileRecordedLicense(
        this.deps.positive,
        origin.context,
        course,
        action,
        assertCurrent,
        supplemental ? 'family_supplement' : undefined,
      )
      deadline = Math.min(deadline, Date.parse(license.decision.validUntil))
      await assertKidsProfileOfAccount(
        this.deps.kidsRegistry,
        profileId,
        expected.identity.creatorAccountSnapshotId,
      )
      assertCurrent()
      // Trilhas por faixa (T7): a posição na Jornada não trava mais o curso.
      if (
        fromPurchase &&
        (!license.independent || license.resource.kind !== 'course' || !accountId)
      )
        return denied()
      const direct = license.independent
      const latest = await this.deps.courses.findCourseById(course.id)
      assertCurrent()
      if (!latest || latest.version !== course.version) throw new LearningIdentityUnavailableError()
      const checkedAt = current.started.toISOString(),
        validUntil = new Date(deadline).toISOString()
      return {
        course,
        entitlement: null,
        license,
        teamAccess: null,
        accessReason: direct ? ('profile-license' as const) : ('journey' as const),
        checkedAt,
        validUntil,
        assertCurrent,
        context: LearningStorageContextSchema.parse({
          ...context,
          executionWindow: { checkedAt, validUntil },
        }),
      }
    }
    if (!accountId || !entitlement) return denied()
    if (fromPurchase && !activeCoursePurchase(entitlement, accountId, new Date(assertCurrent())))
      return denied()
    const source = entitlement.toSnapshot()
    if (
      source.userId !== accountId ||
      source.status !== 'active' ||
      source.revokedAt ||
      !entitlement.isActiveAt(new Date(assertCurrent()))
    )
      return denied()
    if (source.expiresAt) deadline = Math.min(deadline, source.expiresAt.getTime())
    assertCurrent()
    const active = await this.deps.entitlements.listActiveByUser(
        accountId,
        new Date(assertCurrent()),
      ),
      direct = independentCourseAccessReason(course.slug, active, new Date(assertCurrent()))
    await assertKidsProfileOfAccount(
      this.deps.kidsRegistry,
      profileId,
      expected.identity.creatorAccountSnapshotId,
    )
    assertCurrent()
    const latest = await this.deps.entitlements.findById(source.id),
      catalogue = await this.deps.courses.findCourseById(course.id)
    assertCurrent()
    if (
      !latest ||
      latest.toSnapshot().version !== source.version ||
      !catalogue ||
      catalogue.version !== course.version
    )
      throw new LearningIdentityUnavailableError()
    const fresh = latest.toSnapshot()
    if (
      fresh.userId !== accountId ||
      fresh.status !== 'active' ||
      fresh.revokedAt ||
      !latest.isActiveAt(new Date(assertCurrent()))
    )
      return denied()
    const checkedAt = current.started.toISOString(),
      validUntil = new Date(deadline).toISOString()
    this.deps.shadow.observeRecordedCourse(profileId, course.id, true, action)
    assertCurrent()
    return {
      course,
      entitlement: latest,
      license: null,
      teamAccess: null,
      accessReason: direct ?? ('journey' as const),
      checkedAt,
      validUntil,
      assertCurrent,
      context: LearningStorageContextSchema.parse({
        ...context,
        executionWindow: { checkedAt, validUntil },
      }),
    }
  }
}
