import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { UserRole } from '@sistemazero/core/identity'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { AdultJourneyService } from '../../src/application/adult-journey/adult-journey.service'
import type { KidsJourneyQueryService } from '../../src/application/kids-journey/kids-journey-query.service'
import { LearnerCoursesService } from '../../src/application/learning/learner-courses.service'
import { LearnerLegacyRecordedAccessService } from '../../src/application/learning/learner-legacy-recorded-access.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import type { Course } from '../../src/domain/course/course'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { EntitlementReadModel } from '../../src/domain/entitlement/entitlement-read-model'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'

function setup() {
  const base = Date.parse('2027-01-10T12:00:00Z'),
    creator = randomUUID(),
    authorizer = randomUUID(),
    owner = randomUUID(),
    profileId = randomUUID(),
    sessionId = randomUUID(),
    familyId = randomUUID()
  const state: {
    now: number
    originCalls: number
    regularCalls: number
    parentCalls: number
    entitlementCalls: string[]
    factsCalls: number
    journeyCalls: number
    role: UserRole
    expireInFacts: boolean
    provedUntil?: number
    narrowProofInFacts?: boolean
  } = {
    now: base,
    originCalls: 0,
    regularCalls: 0,
    parentCalls: 0,
    entitlementCalls: [],
    factsCalls: 0,
    journeyCalls: 0,
    role: 'customer',
    expireInFacts: false,
  }
  const clock = () => new Date(state.now)
  const course = (slug: string): Course => ({
    id: randomUUID(),
    version: 1,
    slug,
    title: slug,
    subtitle: null,
    description: null,
    coverImageUrl: null,
    status: 'published',
    audience: 'kids',
    level: 'iniciante',
    track: '2d',
    careerSlot: null,
    journeyRole: 'reward',
    sequentialLock: true,
    videoBeforeActivity: false,
    workloadHours: 1,
    modality: 'recorded',
    learner: 'child',
    metadata: null,
    createdAt: clock(),
    updatedAt: clock(),
  })
  const courses = [course('desafio-primeiro-jogo'), course('cade-todo-mundo')]
  const grant = (userId: string, item: Course) => {
    const snapshot = {
      offerId: randomUUID(),
      offerSlug: item.slug,
      productId: randomUUID(),
      sku: item.slug,
      name: item.title,
      kind: 'course',
      accessType: 'course' as const,
      courseRef: item.slug,
      fulfillment: null,
      resolvedAt: clock().toISOString(),
      accessPolicy: { mode: 'fixed' as const, durationValue: 12, durationUnit: 'months' as const },
    }
    return EntitlementAggregate.grant({
      id: randomUUID(),
      userId,
      productId: snapshot.productId,
      productKind: 'course',
      accessType: 'course',
      courseRef: item.slug,
      snapshot,
      offerId: snapshot.offerId,
      sourceKind: 'payment',
      sourceId: randomUUID(),
      grantedAt: new Date(base - 1000),
      expiresAt: new Date(base + 86400000),
      idempotencyKey: randomUUID(),
    })
  }
  function model(item: EntitlementAggregate) {
    const original = item.toSnapshot(),
      evaluatedAt = clock().toISOString()
    return EntitlementReadModel.capture(
      original,
      item.isActiveAt(clock()) || state.provedUntil !== undefined
        ? {
            status: 'active',
            authority: 'manual',
            evaluatedAt,
            window: {
              startsAt: original.grantedAt.toISOString(),
              endsAt:
                state.provedUntil === undefined
                  ? (original.expiresAt?.toISOString() ?? null)
                  : new Date(state.provedUntil).toISOString(),
            },
          }
        : { status: 'inactive', reason: 'fixture-inactive', evaluatedAt },
    )
  }
  const grants = courses.map((item) => grant(owner, item)),
    entitlements = {
      listActiveByUser: async (userId: string) => {
        state.entitlementCalls.push(userId)
        return grants
          .filter((item) => item.userId === userId)
          .map(model)
          .filter((item) => item.isActiveAt(clock()))
      },
    },
    context: LearningStorageContext = {
      kind: 'learner_profile',
      scope: {
        state: 'resolved',
        actor: { userId: authorizer, profileId, sessionId },
        identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
        verifiedActor: {
          kind: 'learner',
          actorId: authorizer,
          effectiveProfileId: profileId,
          sessionId,
          familyId,
          authorizationVersion: 3,
          supportCaseId: null,
        },
        authorizationVersion: 3,
        checkedAt: new Date(base).toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      },
    },
    request: LearningCourseRequest = {
      actor: {
        userId: profileId,
        accountId: authorizer,
        privileged: false,
        sessionExpiresAt: new Date(base + 3600000).toISOString(),
      },
      storage: { resolve: async () => context },
    },
    catalogue = {
      findCourseById: async (id: string) => courses.find((item) => item.id === id) ?? null,
      findCoursesByIds: async (ids: string[]) => courses.filter((item) => ids.includes(item.id)),
      listPublishedCourses: async (
        audience: 'kids' | 'adult',
        learner: 'child' | 'parents' = 'child',
      ) => courses.filter((item) => item.audience === audience && item.learner === learner),
      findAccessibleCoursesBySlugs: async (
        slugs: string[],
        learner: 'child' | 'parents' = 'child',
      ) => courses.filter((item) => slugs.includes(item.slug) && item.learner === learner),
      // Jornada única (J7): sem conversão do histórico, nenhuma cópia muda de endereço.
      adultJourneyReading: async () => ({ converted: false, aliases: new Map<string, string>() }),
    },
    journey: Pick<KidsJourneyQueryService, 'courseState'> = {
      courseState: async (_input, ids) => {
        state.journeyCalls++
        return {
          curriculum: undefined,
          courseContexts: new Map(),
          locks: new Map(ids.map((id) => [id, { locked: false }])),
          milestones: new Map(),
        }
      },
    },
    adultJourney: Pick<AdultJourneyService, 'courseState'> = {
      courseState: async (_id, ids) => ({
        curriculum: undefined,
        courseContexts: new Map(),
        locks: new Map(ids.map((id) => [id, { locked: false }])),
        milestones: new Map(),
      }),
    },
    recorded = new LearnerLegacyRecordedAccessService({
      clock,
      courses: catalogue,
      entitlements: {
        ...entitlements,
        resolveCourseAccess: async (user, slug) => {
          const selected = grants.find((item) => item.userId === user && item.courseRef === slug)
          if (!selected) return { status: 'inactive', reason: 'fixture-absent' }
          const view = model(selected)
          return view.resolution.status === 'active'
            ? { status: 'active', entitlement: view, window: view.resolution.window }
            : { status: 'inactive', reason: 'fixture-inactive' }
        },
      },
      origin: {
        read: async (body) => {
          state.originCalls++
          return {
            state: 'resolved',
            request: body,
            identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
            authorizationVersion: 3,
            family: { familyId, legacyAccountId: owner },
            financialOrigin: { kind: 'family_legacy', familyId, accountId: owner },
            checkedAt: clock().toISOString(),
            validUntil: new Date(base + 2000).toISOString(),
          }
        },
      },
      journey,
      shadow: { observeRecordedCourse: () => {} },
    }),
    own = new LearningOwnIdentityService({
      clock,
      regular: {
        read: async (body) => {
          state.regularCalls++
          return {
            state: 'resolved',
            request: body,
            accountId: body.actor.userId,
            role: state.role,
            userVersion: 1,
            checkedAt: clock().toISOString(),
            validUntil: new Date(base + 2000).toISOString(),
          }
        },
      },
      parent: {
        read: async (body) => {
          state.parentCalls++
          return {
            state: 'resolved',
            request: body,
            accountId: body.actor.userId,
            authorizationVersion: 1,
            checkedAt: clock().toISOString(),
            validUntil: new Date(base + 2000).toISOString(),
          }
        },
      },
    })
  let factsContext: LearningStorageContext | null = null
  const service = new LearnerCoursesService({
    clock,
    own,
    recorded,
    entitlements,
    courses: catalogue,
    journey,
    adultJourney,
    facts: {
      read: async (scope, ids) => {
        state.factsCalls++
        factsContext = scope
        if (state.expireInFacts) state.now = base + 2000
        if (state.narrowProofInFacts) state.provedUntil = base + 100
        return {
          courses: new Map(
            courses
              .filter((item) => ids.includes(item.id))
              .map((item) => [
                item.id,
                {
                  course: item,
                  modules: [],
                  completedLessonIds: [],
                  completedLessons: 0,
                  totalLessons: 0,
                  lastCompletedAt: null,
                  lastAccess: null,
                },
              ]),
          ),
          milestones: new Map(),
        }
      },
    },
  })
  return {
    base,
    state,
    creator,
    authorizer,
    owner,
    profileId,
    sessionId,
    grants,
    courses,
    grant,
    request,
    service,
    factsContext: () => factsContext,
  }
}

test('coleção resolve origem C uma vez, conserva criador A e Study B e lê fatos nativos uma vez para dois cursos', async () => {
  const f = setup(),
    view = await f.service.list(f.request, 'kids')
  expect(view.viewMode).toBe('study')
  expect(view.courses).toHaveLength(2)
  expect(f.state.originCalls).toBe(1)
  expect(f.state.journeyCalls).toBe(1)
  expect(f.state.factsCalls).toBe(1)
  expect(f.state.regularCalls).toBe(0)
  expect(f.state.parentCalls).toBe(0)
  expect(f.state.entitlementCalls).toEqual([f.owner, f.owner])
  expect(f.factsContext()).toMatchObject({
    kind: 'learner_profile',
    scope: {
      identity: { profileId: f.profileId, creatorAccountSnapshotId: f.creator },
      actor: { userId: f.authorizer },
    },
  })
})
test('janela da coleção não renasce por curso nem depois da leitura dos fatos', async () => {
  const f = setup()
  f.state.expireInFacts = true
  expect(await f.service.list(f.request, 'kids').catch((error: unknown) => error)).toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  expect(f.state.originCalls).toBe(1)
  expect(f.state.factsCalls).toBe(1)
})
test('equipe atual recebe só metadados, sem consultar matrícula, Jornada ou fatos; papel JWT sozinho não cria prévia', async () => {
  const f = setup(),
    accountId = randomUUID(),
    request: LearningCourseRequest = {
      actor: {
        userId: accountId,
        accountId,
        regularSessionId: f.sessionId,
        sessionExpiresAt: new Date(f.base + 3600000).toISOString(),
        privileged: false,
      },
      storage: { resolve: async () => ({ kind: 'adult_account', accountId }) },
    }
  f.state.role = 'staff'
  const preview = await f.service.list(request, 'kids')
  expect(preview.viewMode).toBe('content_preview')
  expect(preview.courses).toHaveLength(2)
  expect(Object.keys(preview.courses[0] ?? {})).not.toContain('progress')
  expect(Object.keys(preview.courses[0] ?? {})).not.toContain('milestones')
  expect(Object.keys(preview.courses[0] ?? {})).not.toContain('access')
  expect(f.state.regularCalls).toBe(1)
  expect(f.state.entitlementCalls).toHaveLength(0)
  expect(f.state.factsCalls).toBe(0)
  expect(f.state.journeyCalls).toBe(0)
  f.state.role = 'customer'
  const ordinary = await f.service.list(
    { ...request, actor: { ...request.actor, privileged: true } },
    'adult',
  )
  expect(ordinary).toEqual({ viewMode: 'study', courses: [] })
})
test('responsável sem perfil consulta seus cursos parentais por OwnParent, sem promover sessão a Study ou cobrar em C', async () => {
  const f = setup(),
    accountId = randomUUID(),
    parent = f.courses[0]
  if (!parent) throw Error('Curso ausente na fixture.')
  parent.learner = 'parents'
  f.grants.push(f.grant(accountId, parent))
  const request: LearningCourseRequest = {
      actor: {
        userId: accountId,
        accountId,
        parentSessionId: f.sessionId,
        sessionExpiresAt: new Date(f.base + 3600000).toISOString(),
        privileged: false,
      },
      storage: { resolve: async () => ({ kind: 'adult_account', accountId }) },
    },
    view = await f.service.list(request, 'kids', 'parents')
  expect(view.viewMode).toBe('study')
  expect(view.courses).toHaveLength(1)
  expect(f.state.parentCalls).toBe(1)
  expect(f.state.regularCalls).toBe(0)
  expect(f.state.originCalls).toBe(0)
  expect(f.state.entitlementCalls).toEqual([accountId, accountId])
  expect(f.factsContext()).toMatchObject({ kind: 'adult_account', accountId })
})

test('course cards and the collection lease keep the proved finite access window', async () => {
  const f = setup()
  f.state.provedUntil = f.base + 500
  const result = await f.service.list(f.request, 'kids')
  expect(result.viewMode).toBe('study')
  if (result.viewMode !== 'study') throw new Error('Expected study view')
  expect(result.courses.map((course) => course.access.expiresAt)).toEqual([
    new Date(f.base + 500).toISOString(),
    new Date(f.base + 500).toISOString(),
  ])
  expect(f.factsContext()?.executionWindow?.validUntil).toBe(new Date(f.base + 500).toISOString())
})

test('a shorter proved window during facts prevents returning stale course cards for child and adult', async () => {
  for (const child of [true, false]) {
    const f = setup()
    f.state.narrowProofInFacts = true
    const accountId = f.owner
    for (const course of f.courses) course.audience = child ? 'kids' : 'adult'
    const request: LearningCourseRequest = child
      ? f.request
      : {
          actor: {
            userId: accountId,
            accountId,
            regularSessionId: f.sessionId,
            sessionExpiresAt: new Date(f.base + 3600000).toISOString(),
            privileged: false,
          },
          storage: { resolve: async () => ({ kind: 'adult_account', accountId }) },
        }
    await expect(f.service.list(request, child ? 'kids' : 'adult')).rejects.toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
    expect(f.state.factsCalls).toBe(1)
  }
})
