import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { UserRole } from '@sistemazero/core/identity'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { KidsProfileRegistry } from '../../src/application/gamification/get-gamification.service'
import { LearnerCoursesService } from '../../src/application/learning/learner-courses.service'
import { LearnerLegacyRecordedAccessService } from '../../src/application/learning/learner-legacy-recorded-access.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'
import type { Course } from '../../src/domain/course/course'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { KidsJourneyUnavailableError } from '../../src/domain/kids-journey/kids-journey.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'

function setup(
  familyCourseAccess?: import('../../src/application/access/family-course-access').FamilyCourseAccess,
) {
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
    entitlementCalls: string[]
    factsCalls: number
    registryCalls: number
    registered: boolean
    role: UserRole
    expireInFacts: boolean
    teamAccess: boolean
  } = {
    now: base,
    originCalls: 0,
    regularCalls: 0,
    entitlementCalls: [],
    factsCalls: 0,
    registryCalls: 0,
    registered: true,
    role: 'customer',
    expireInFacts: false,
    teamAccess: false,
  }
  const manual: GrantEvidence[] = []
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
  const grants = courses.map((item) => grant(owner, item)),
    entitlements = {
      listActiveByUser: async (userId: string) => {
        state.entitlementCalls.push(userId)
        return grants.filter(
          (item) => item.toSnapshot().userId === userId && item.isActiveAt(clock()),
        )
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
    // Lote FC1: o registro dos perfis Kids (a linha da admissão) no lugar do currículo da Jornada.
    kidsRegistry: KidsProfileRegistry = {
      owners: async (ids) => {
        state.registryCalls++
        return state.registered && ids.includes(profileId)
          ? [{ userId: profileId, accountId: creator }]
          : []
      },
    },
    recorded = new LearnerLegacyRecordedAccessService({
      positive: {
        inventory: { profileEvidence: async () => manual },
        rights: { evidence: async () => manual },
        decisions: {
          decide: async () => {
            throw Error('Decisão de aula fora da coleção')
          },
        },
      },
      clock,
      courses: catalogue,
      entitlements: {
        ...entitlements,
        findById: async (id) => grants.find((item) => item.id === id) ?? null,
        findActiveForCourse: async (user, slug) =>
          grants.find((item) => item.toSnapshot().userId === user && item.courseRef === slug) ??
          null,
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
            ...(state.teamAccess
              ? { teamAccess: { accountId: authorizer, role: 'admin' as const, userVersion: 2 } }
              : {}),
            checkedAt: clock().toISOString(),
            validUntil: new Date(base + 2000).toISOString(),
          }
        },
      },
      kidsRegistry,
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
    })
  let factsContext: LearningStorageContext | null = null
  const service = new LearnerCoursesService({
    familyCourseAccess,
    clock,
    own,
    recorded,
    entitlements,
    courses: catalogue,
    kidsRegistry,
    facts: {
      read: async (scope, ids) => {
        state.factsCalls++
        factsContext = scope
        if (state.expireInFacts) state.now = base + 2000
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
    manual,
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
  expect(f.state.registryCalls).toBe(1)
  expect(f.state.factsCalls).toBe(1)
  expect(f.state.regularCalls).toBe(0)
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

test('coleção administrativa na Study lista cursos reais com fatos do perfil e sem compra persistida', async () => {
  const f = setup()
  f.state.teamAccess = true
  f.grants.splice(0)
  const view = await f.service.list(f.request, 'kids')
  expect(view.viewMode).toBe('study')
  expect(view.courses).toHaveLength(2)
  expect(view.courses.map((course) => course.courseSlug)).toEqual(
    f.courses.map((course) => course.slug),
  )
  expect(
    view.courses.every((course) => 'accessReason' in course && course.accessReason === 'staff'),
  ).toBe(true)
  expect(f.state.entitlementCalls).toHaveLength(0)
  expect(f.state.registryCalls).toBe(0)
  expect(f.state.factsCalls).toBe(1)
  expect(f.factsContext()).toMatchObject({
    kind: 'learner_profile',
    scope: { identity: { profileId: f.profileId } },
  })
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
        contentPreview: true,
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
  expect(f.state.registryCalls).toBe(0)
  f.state.role = 'customer'
  const ordinary = await f.service.list(
    { ...request, actor: { ...request.actor, privileged: true } },
    'adult',
  )
  expect(ordinary).toEqual({ viewMode: 'study', courses: [] })
})

test('Família da equipe usa coleção de estudo com fatos reais e todos os cursos do público, sem matrícula fictícia', async () => {
  const f = setup(),
    accountId = randomUUID()
  f.state.role = 'admin'
  for (const course of f.courses) course.audience = 'adult'
  const view = await f.service.list(
    {
      actor: {
        userId: accountId,
        accountId,
        regularSessionId: f.sessionId,
        sessionExpiresAt: new Date(f.state.now + 60_000).toISOString(),
        privileged: true,
        session: { app: 'familia', subjectKind: 'adult_account', schoolStaff: false },
      },
      storage: { resolve: async () => ({ kind: 'adult_account', accountId }) },
    },
    'adult',
  )
  expect(view.viewMode).toBe('study')
  expect(view.courses).toHaveLength(2)
  expect(view.courses.every((item) => 'progress' in item)).toBe(true)
  expect(f.state.factsCalls).toBe(1)
  expect(f.factsContext()).toMatchObject({ kind: 'adult_account', accountId })
  expect(f.grants.filter((item) => item.toSnapshot().userId === accountId)).toHaveLength(0)
})
test('responsável sem perfil consulta seus cursos parentais pela sessão regular, sem promover sessão a Study ou cobrar em C', async () => {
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
        regularSessionId: f.sessionId,
        sessionExpiresAt: new Date(f.base + 3600000).toISOString(),
        privileged: false,
      },
      storage: { resolve: async () => ({ kind: 'adult_account', accountId }) },
    },
    view = await f.service.list(request, 'kids', 'parents')
  expect(view.viewMode).toBe('study')
  expect(view.courses).toHaveLength(1)
  expect(f.state.regularCalls).toBe(1)
  expect(f.state.originCalls).toBe(0)
  expect(f.state.entitlementCalls).toEqual([accountId, accountId])
  expect(f.factsContext()).toMatchObject({ kind: 'adult_account', accountId })
})
test('lote FC1: a coleção da criança confere o registro do perfil na conta criadora, sem a Jornada', async () => {
  const f = setup()
  f.state.registered = false
  expect(await f.service.list(f.request, 'kids').catch((error: unknown) => error)).toBeInstanceOf(
    KidsJourneyUnavailableError,
  )
  expect(f.state.registryCalls).toBe(1)
  expect(f.state.factsCalls).toBe(0)
  f.state.registered = true
  const view = await f.service.list(f.request, 'kids')
  expect(view.viewMode).toBe('study')
  for (const course of view.courses) expect('curriculum' in course).toBe(false)
})

test('coleção antiga soma licença pessoal e matrícula paga sem expor o curso dos pais ou duplicar a compra', async () => {
  const f = setup()
  const [paid, extra] = f.courses
  if (!paid || !extra) throw Error()
  const parents = { ...extra, id: randomUUID(), slug: 'adultos', learner: 'parents' as const }
  f.courses.push(parents)
  f.grants.pop()
  for (const course of [extra, parents, paid]) {
    const source = { kind: 'manual' as const, id: randomUUID(), version: 1 }
    f.manual.push({
      grant: {
        id: randomUUID(),
        source,
        resource: { kind: 'course', courseId: course.id },
        beneficiary: { kind: 'profile', profileId: f.profileId },
        actions: ['read'],
        startsAt: new Date(f.base - 5000).toISOString(),
        endsAt: new Date(f.base + 10_000).toISOString(),
        status: 'active',
        policyVersion: 'manual-v1',
      },
      source: { ...source, state: 'confirmed' },
      allocation: null,
    })
  }
  const list = () => f.service.list(f.request, 'kids')
  const { courses } = await list()
  expect(courses.map((c) => c.courseSlug)).toEqual([paid.slug, extra.slug])
  expect(courses[0]).not.toMatchObject({ accessReason: 'profile-license' })
  expect(courses[1]).toMatchObject({ accessReason: 'profile-license' })
  expect(f.state.entitlementCalls).toEqual([f.owner, f.owner])
  f.manual.splice(0)
  expect((await list()).courses.map((c) => c.courseSlug)).toEqual([paid.slug])
})

test('Escola de Pais soma cursos publicados durante o plano e mantém a compra avulsa quando acaba', async () => {
  let signed = true
  const f = setup(async () =>
    signed ? { endsAt: f.base + 86400000, validUntil: f.base + 1000 } : null,
  )
  const accountId = randomUUID()
  for (const course of f.courses) course.learner = 'parents'
  const first = f.courses[0]
  if (!first) throw Error('Curso ausente.')
  f.grants.push(f.grant(accountId, first))
  const request: LearningCourseRequest = {
    actor: {
      accountId,
      userId: accountId,
      regularSessionId: f.sessionId,
      sessionExpiresAt: new Date(f.base + 3600000).toISOString(),
      privileged: false,
    },
    storage: { resolve: async () => ({ kind: 'adult_account', accountId }) },
  }
  const list = async () =>
    (await f.service.list(request, 'kids', 'parents')).courses.map((c) => c.courseSlug)
  expect(await list()).toHaveLength(2)
  f.courses.push({ ...first, id: randomUUID(), slug: 'curso-publicado-depois' })
  expect(await list()).toHaveLength(3)
  signed = false
  expect(await list()).toEqual([first.slug])
})

test('o pacote do adulto lista o catálogo do Família sem liberar a formação do Escola', async () => {
  const accountId = randomUUID()
  const f = setup(async (id) => {
    expect(id).toBe(accountId)
    return { endsAt: f.base + 3600000, validUntil: f.base + 1200 }
  })
  for (const course of f.courses) {
    course.audience = 'adult'
    course.origin = 'app_specific'
    course.destination = course === f.courses[0] ? 'familia' : 'escola'
  }
  const view = await f.service.list(
    {
      actor: {
        userId: accountId,
        accountId,
        regularSessionId: f.sessionId,
        sessionExpiresAt: new Date(f.base + 3600000).toISOString(),
        privileged: false,
        session: { app: 'familia', subjectKind: 'adult_account', schoolStaff: false },
      },
      storage: { resolve: async () => ({ kind: 'adult_account', accountId }) },
    },
    'adult',
  )
  expect(view.courses.map((item) => item.courseId)).toEqual([f.courses[0]!.id])
  expect(f.factsContext()).toMatchObject({ kind: 'adult_account', accountId })
})

test('a Jornada comprada sai de Meus cursos e da continuação, até para a conta com progresso', async () => {
  const f = setup()
  for (const row of f.courses) {
    row.status = 'archived'
    row.metadata = { archivedJourneyTrackId: '2026' }
    row.origin = 'shared_journey'
    row.destination = null
  }
  expect(await f.service.list(f.request, 'kids')).toEqual({ viewMode: 'study', courses: [] })
  await expect(f.service.previousPurchases(f.request)).rejects.toThrow()
})
test('somente o pagador na Família pode montar os itens do histórico', async () => {
  const f = setup()
  for (const row of f.courses) {
    row.status = 'archived'
    row.metadata = { archivedJourneyTrackId: '2026' }
    row.origin = 'shared_journey'
    row.destination = null
  }
  const req: LearningCourseRequest = {
    actor: {
      userId: f.owner,
      accountId: f.owner,
      regularSessionId: f.sessionId,
      sessionExpiresAt: new Date(f.base + 360000).toISOString(),
      privileged: false,
      session: { app: 'familia', subjectKind: 'adult_account', schoolStaff: false },
    },
    storage: { resolve: async () => ({ kind: 'adult_account', accountId: f.owner }) },
  }
  const result = await f.service.previousPurchases(req)
  expect(result.items.map((x) => x.slug).sort()).toEqual(f.courses.map((x) => x.slug).sort())
  expect(f.state.factsCalls).toBe(0)
  expect(f.state.entitlementCalls).toEqual([f.owner])
  await expect(
    f.service.previousPurchases({
      ...req,
      actor: {
        ...req.actor,
        session: { app: 'kids', subjectKind: 'adult_account', schoolStaff: false },
      },
    }),
  ).rejects.toThrow()
  expect(f.state.entitlementCalls).toEqual([f.owner])
})
