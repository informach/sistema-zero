import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccountSessionLearningStorageContext as LearningStorageContext } from '@sistemazero/core/learning-identity'
import { LearningJourneyCourseAuthority } from '../../src/application/journey-executions/journey-course-authority'
import {
  LearningCourseAuthorization,
  type LearningCourseRequest,
} from '../../src/application/learning/learning-course-authorization'
import { LearningLessonAuthorization } from '../../src/application/learning/learning-lesson-authorization'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import { decideCurrentAccess } from '../../src/domain/access-rights/access-decision'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'
import type { Course } from '../../src/domain/course/course'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { InMemoryCourseRepository } from '../fakes/in-memory'

function setup() {
  const base = Date.parse('2026-12-02T12:00:00Z'),
    profileId = randomUUID(),
    accountId = randomUUID(),
    sessionId = randomUUID(),
    creator = randomUUID()
  let now = base,
    legacyCalls = 0,
    grants: GrantEvidence[] = []
  const clock = () => new Date(now),
    course: Course = {
      id: randomUUID(),
      version: 1,
      slug: 'curso',
      title: 'Curso',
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
    }
  const context: Extract<LearningStorageContext, { kind: 'learner_profile' }> = {
    kind: 'learner_profile',
    scope: {
      state: 'resolved',
      actor: { userId: accountId, profileId, sessionId },
      identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
      verifiedActor: {
        kind: 'learner',
        actorId: accountId,
        sessionId,
        effectiveProfileId: profileId,
        familyId: randomUUID(),
        authorizationVersion: 3,
        supportCaseId: null,
      },
      authorizationVersion: 3,
      checkedAt: clock().toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    },
  }
  const request: LearningCourseRequest = {
    actor: { userId: profileId, accountId, privileged: false },
    storage: { resolve: async () => context },
  }
  const deps: ConstructorParameters<typeof LearningCourseAuthorization>[0] = {
    clock,
    recorded: {
      read: async () => {
        throw new AccessDeniedError()
      },
    },
    courses: { findCourseById: async () => course, findCourseBySlug: async () => course },
    legacy: {
      requireById: async (owner, _course, privileged) => {
        legacyCalls++
        if (privileged) throw new Error('Matrícula virtual proibida nesta prova.')
        const snapshot = {
          offerId: randomUUID(),
          offerSlug: 'curso',
          productId: randomUUID(),
          sku: 'course',
          name: 'Curso',
          kind: 'course',
          accessType: 'course' as const,
          courseRef: course.slug,
          fulfillment: null,
          resolvedAt: clock().toISOString(),
          accessPolicy: {
            mode: 'fixed' as const,
            durationValue: 12,
            durationUnit: 'months' as const,
          },
        }
        return {
          course,
          entitlement: EntitlementAggregate.grant({
            id: randomUUID(),
            userId: owner,
            productId: snapshot.productId,
            productKind: 'course',
            accessType: 'course',
            courseRef: course.slug,
            snapshot,
            offerId: snapshot.offerId,
            sourceKind: 'payment',
            sourceId: randomUUID(),
            grantedAt: new Date(base - 1000),
            expiresAt: new Date('2027-12-02T00:00:00Z'),
            idempotencyKey: randomUUID(),
          }),
        }
      },
    },
    rights: { evidence: async () => grants },
    decisions: {
      decide: async (_actor, selection) =>
        decideCurrentAccess(
          selection,
          {
            identity: {
              profileId,
              actorAllowed: true,
              admission: 'ready',
              authorizationVersion: 3,
              validUntil: new Date(base + 2000).toISOString(),
            },
            policy: {
              state: 'available',
              actions: ['read'],
              validUntil: new Date(base + 2000).toISOString(),
            },
            grants,
          },
          clock(),
        ),
    },
    live: { open: async () => [] },
    regular: {
      read: async (request) => ({
        state: 'resolved',
        request,
        accountId: request.actor.userId,
        role: 'customer',
        userVersion: 1,
        checkedAt: clock().toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      }),
    },
    preview: {
      read: async (request) => ({
        state: 'resolved',
        request,
        role: 'staff',
        userVersion: 1,
        checkedAt: clock().toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      }),
    },
  }
  function license(kind: 'course' | 'journey' = 'course') {
    const source = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
    grants = [
      {
        grant: {
          id: randomUUID(),
          beneficiary: { kind: 'profile', profileId },
          source,
          resource: kind === 'course' ? { kind, courseId: course.id } : { kind, audience: 'kids' },
          actions: ['read'],
          startsAt: '2026-11-29T00:00:00Z',
          endsAt: '2027-11-29T00:00:00Z',
          status: 'active',
          policyVersion: 'v1',
        },
        allocation: null,
        familyDependency: null,
        source: { ...source, state: 'confirmed' },
      },
    ]
  }
  return {
    base,
    profileId,
    accountId,
    course,
    request,
    deps,
    context,
    license,
    service: () => new LearningCourseAuthorization(deps),
    advance: (ms: number) => {
      now = base + ms
    },
    legacyCalls: () => legacyCalls,
  }
}

function allowCurrentTeamStudy(h: ReturnType<typeof setup>) {
  h.deps.recorded.read = async (context, course) => ({
    course,
    license: null,
    entitlement: EntitlementAggregate.virtualAllCourses(h.accountId, new Date(h.base), 'kids'),
    teamAccess: { accountId: h.accountId, role: 'admin', userVersion: 1 },
    accessReason: 'staff',
    context,
    checkedAt: new Date(h.base).toISOString(),
    validUntil: new Date(h.base + 1000).toISOString(),
    assertCurrent: () => h.base,
  })
}

test('curso gravado conserva a guarda V1 em sombra; positivo preparado não abre curso e matrícula factual conserva prazo', async () => {
  const h = setup()
  await expect(
    h.service().course(h.request, { kind: 'slug', slug: 'curso' }),
  ).rejects.toBeInstanceOf(AccessDeniedError)
  expect(h.legacyCalls()).toBe(0)
  h.license()
  await expect(
    h.service().course(h.request, { kind: 'slug', slug: 'curso' }),
  ).rejects.toBeInstanceOf(AccessDeniedError)
  h.deps.recorded.read = async (context, course) => {
    const source = await h.deps.legacy.requireById(
      h.accountId,
      course.id,
      false,
      h.profileId,
      'course',
    )
    return {
      ...source,
      license: null,
      accessReason: 'journey',
      teamAccess: null,
      context,
      checkedAt: new Date(h.base).toISOString(),
      validUntil: new Date(h.base + 2000).toISOString(),
      assertCurrent: () => h.base,
    }
  }
  const result = await h.service().course(h.request, { kind: 'slug', slug: 'curso' })
  expect(result.mode).toBe('study')
  expect(result.access.expiresAt).toBe('2027-12-02T00:00:00.000Z')
  expect(result.context?.executionWindow?.validUntil).toBe('2026-12-02T12:00:02.000Z')
})
test('papel da equipe na Study não transforma o perfil em prévia nem substitui a prova atual', async () => {
  const h = setup()
  h.request.actor.privileged = true
  // The real issuer preserves the admin role in a Study token. It has no regular SID.
  h.deps.preview.read = async () => {
    throw new Error('Study não é prévia da equipe.')
  }
  await expect(
    h.service().course(h.request, { kind: 'slug', slug: 'curso' }),
  ).rejects.toBeInstanceOf(AccessDeniedError)
  allowCurrentTeamStudy(h)
  const result = await h.service().course(h.request, { kind: 'slug', slug: 'curso' })
  expect(result.mode).toBe('study')
  expect(result.context).toMatchObject({
    kind: 'learner_profile',
    scope: { identity: { profileId: h.profileId } },
  })
  expect(result.commerceAccessSource).toBeNull()
  expect(result.access.expiresAt).toBeNull()
  expect(result.window.validUntil).toBe(new Date(h.base + 1000).toISOString())
  expect(h.legacyCalls()).toBe(0)
})

test('aula na Study da equipe mantém o aprendiz sem inventar uma origem comercial', async () => {
  const h = setup(),
    courses = new InMemoryCourseRepository(),
    lessonId = randomUUID()
  courses.courses.push(h.course)
  courses.lessons.push({
    id: lessonId,
    courseId: h.course.id,
    moduleId: randomUUID(),
    slug: 'aula',
    title: 'Aula',
    sortOrder: 0,
    estimatedMinutes: null,
    isPublished: true,
  })
  allowCurrentTeamStudy(h)
  const authorization = new LearningLessonAuthorization({
    ...h.deps,
    courses,
    own: new LearningOwnIdentityService({
      regular: h.deps.regular,
      clock: h.deps.clock,
    }),
    legacy: h.deps.legacy,
  })
  const result = await authorization.lesson(
    { ...h.request.actor, privileged: true },
    h.request.storage,
    lessonId,
  )
  expect(result.privileged).toBe(false)
  expect(result.context).toMatchObject({
    kind: 'learner_profile',
    scope: { identity: { profileId: h.profileId } },
  })
  expect(result.commerceAccessSource).toBeNull()
  expect(h.legacyCalls()).toBe(0)
})

test('Journey não abre oficina ao vivo e assento não substitui grant positivo', async () => {
  const h = setup()
  h.course.modality = 'live'
  h.license('journey')
  h.deps.live.open = async () => [{ lessonId: randomUUID(), endsAt: new Date(h.base + 1000) }]
  await expect(
    h.service().course(h.request, { kind: 'slug', slug: 'curso' }),
  ).rejects.toBeInstanceOf(AccessDeniedError)
  h.license()
  expect(
    (await h.service().course(h.request, { kind: 'slug', slug: 'curso' })).liveLessonIds?.size,
  ).toBe(1)
})
test('fonte ou relógio que muda durante a projeção mantém falha fechada', async () => {
  const h = setup()
  h.course.modality = 'live'
  h.license()
  h.deps.rights.evidence = async () => {
    h.advance(2000)
    return []
  }
  await expect(
    h.service().course(h.request, { kind: 'slug', slug: 'curso' }),
  ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
})
test('prévia atual da equipe não tem contexto de estudo nem matrícula virtual', async () => {
  const h = setup(),
    request: LearningCourseRequest = {
      actor: {
        userId: h.accountId,
        accountId: h.accountId,
        privileged: true,
        contentPreview: true,
        regularSessionId: randomUUID(),
      },
      storage: {
        resolve: async () => {
          throw new Error('Prévia não deve consultar progresso próprio.')
        },
      },
    }
  const result = await h.service().course(request, { kind: 'id', courseId: h.course.id })
  expect(result.mode).toBe('content_preview')
  expect(result.context).toBeNull()
  expect(result.commerceAccessSource).toBeNull()
  expect(h.legacyCalls()).toBe(0)
})
test('adulto usa sessão própria atual e matrícula real, sem assumir namespace infantil pelo UUID', async () => {
  const h = setup()
  h.course.audience = 'adult'
  const request: LearningCourseRequest = {
    actor: {
      userId: h.profileId,
      accountId: h.profileId,
      privileged: false,
      regularSessionId: randomUUID(),
    },
    storage: { resolve: async () => ({ kind: 'adult_account', accountId: h.profileId }) },
  }
  const result = await h.service().course(request, { kind: 'slug', slug: 'curso' })
  expect(result.mode).toBe('study')
  expect(result.context?.kind).toBe('adult_account')
  expect(result.commerceAccessSource?.entitlementId.length).toBe(36)
  h.deps.regular.read = async (request) => ({ state: 'denied', request })
  await expect(h.service().course(request, { kind: 'slug', slug: 'curso' })).rejects.toBeInstanceOf(
    AccessDeniedError,
  )
})

test('adulto abre curso pela licença familiar sem matrícula e preserva as barreiras institucionais', async () => {
  const h = setup()
  h.course.audience = 'adult'
  h.deps.legacy.requireById = async () => {
    throw new AccessDeniedError()
  }
  let familyReads = 0
  h.deps.adultFamily = {
    read: async (_actor, _context, selection) => {
      familyReads++
      expect(selection).toEqual({
        resource: { kind: 'course', courseId: h.course.id },
        action: 'read',
        catalogPublished: true,
      })
      return {
        period: { startsAt: '2026-12-01T00:00:00.000Z', endsAt: '2027-01-08T00:00:00.000Z' },
        validUntil: h.base + 2000,
      }
    },
  }
  const request: LearningCourseRequest = {
    actor: {
      userId: h.profileId,
      accountId: h.profileId,
      privileged: false,
      regularSessionId: randomUUID(),
    },
    storage: { resolve: async () => ({ kind: 'adult_account', accountId: h.profileId }) },
  }
  const result = await h.service().course(request, { kind: 'id', courseId: h.course.id })
  expect(result.access.expiresAt).toBe('2027-01-08T00:00:00.000Z')
  expect(result.commerceAccessSource).toBeNull()
  expect(familyReads).toBe(1)
  h.course.origin = 'app_specific'
  h.course.destination = 'escola'
  await expect(
    h.service().course(request, { kind: 'id', courseId: h.course.id }),
  ).rejects.toBeInstanceOf(AccessDeniedError)
  expect(familyReads).toBe(1)
})

test('equipe no Família estuda curso e aula em sua conta, sem prévia nem matrícula fictícia', async () => {
  const h = setup(),
    courses = new InMemoryCourseRepository(),
    lessonId = randomUUID()
  h.course.audience = 'adult'
  courses.courses.push(h.course)
  courses.lessons.push({
    id: lessonId,
    courseId: h.course.id,
    moduleId: randomUUID(),
    slug: 'aula',
    title: 'Aula',
    sortOrder: 0,
    estimatedMinutes: null,
    isPublished: true,
  })
  h.deps.regular.read = async (request) => ({
    state: 'resolved',
    request,
    accountId: request.actor.userId,
    role: 'admin',
    userVersion: 1,
    checkedAt: new Date(h.base).toISOString(),
    validUntil: new Date(h.base + 2000).toISOString(),
  })
  const request: LearningCourseRequest = {
    actor: {
      userId: h.profileId,
      accountId: h.profileId,
      privileged: true,
      regularSessionId: randomUUID(),
      session: { app: 'familia', subjectKind: 'adult_account', schoolStaff: false },
    },
    storage: { resolve: async () => ({ kind: 'adult_account', accountId: h.profileId }) },
  }
  const result = await h.service().course(request, { kind: 'id', courseId: h.course.id }, 'adult')
  expect(result.mode).toBe('study')
  expect(result.context).toMatchObject({ kind: 'adult_account', accountId: h.profileId })
  expect(result.commerceAccessSource).toBeNull()
  expect(h.legacyCalls()).toBe(0)
  const authorization = new LearningLessonAuthorization({
    ...h.deps,
    courses,
    own: new LearningOwnIdentityService({ regular: h.deps.regular, clock: h.deps.clock }),
  })
  const lesson = await authorization.lesson(request.actor, request.storage, lessonId)
  expect(lesson.privileged).toBe(false)
  expect(lesson.context).toMatchObject({ kind: 'adult_account', accountId: h.profileId })
  expect(lesson.commerceAccessSource).toBeNull()
})

test('execução da Jornada usa a decisão da aula e conserva a origem institucional após o resgate', async () => {
  const h = setup()
  const context: Extract<LearningStorageContext, { kind: 'learner_profile' }> = {
    ...h.context,
    scope: {
      ...h.context.scope,
      identity: {
        kind: 'learner_profile',
        profileId: h.profileId,
        creatorAccountSnapshotId: null,
        provenance: {
          kind: 'institution',
          institutionId: randomUUID(),
          registrationId: randomUUID(),
        },
      },
      authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
    },
  }
  h.request.storage.resolve = async () => context
  h.deps.recorded.read = async (context, course) => {
    expect(context.kind).toBe('learner_profile')
    if (context.kind !== 'learner_profile' || !('actor' in context.scope))
      throw new Error('Sessão de estudo esperada.')
    expect(context.scope.identity.creatorAccountSnapshotId).toBeNull()
    expect(context.scope.actor.userId).toBe(h.accountId)
    const source = await h.deps.legacy.requireById(
      h.accountId,
      course.id,
      false,
      h.profileId,
      'course',
    )
    return {
      ...source,
      license: null,
      accessReason: 'journey',
      teamAccess: null,
      context,
      checkedAt: new Date(h.base).toISOString(),
      validUntil: new Date(h.base + 2000).toISOString(),
      assertCurrent: () => h.base,
    }
  }
  const authority = new LearningJourneyCourseAuthority(h.service())
  const input = {
    actor: { userId: h.profileId },
    subject: { preview: false, storage: h.request.storage },
  }
  const lease = await authority.authorize(input, h.course.id, 'create')
  expect(lease.context.scope.identity.creatorAccountSnapshotId).toBeNull()
  expect(lease.context.scope.identity).toEqual(context.scope.identity)
  h.advance(2000)
  expect(() => lease.assertCurrent()).toThrow(LearningIdentityUnavailableError)
})

test('Jornada não cria autorização por conta histórica, prévia ou suporte', async () => {
  const h = setup(),
    authority = new LearningJourneyCourseAuthority(h.service())
  const input = {
    actor: { userId: h.profileId },
    subject: { preview: false, storage: h.request.storage },
  }
  await expect(authority.authorize(input, h.course.id, 'create')).rejects.toBeInstanceOf(
    AccessDeniedError,
  )
  await expect(
    authority.authorize(
      { ...input, subject: { ...input.subject, preview: true } },
      h.course.id,
      'create',
    ),
  ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  h.request.storage.resolve = async () => ({
    ...h.context,
    scope: {
      ...h.context.scope,
      verifiedActor: { ...h.context.scope.verifiedActor, supportCaseId: randomUUID() },
    },
  })
  await expect(authority.authorize(input, h.course.id, 'create')).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
})

test('curso gravado marcado: sem matrícula, licença e vaga abrem só as aulas dos encontros', async () => {
  const h = setup()
  const seatLesson = randomUUID()
  h.deps.live.open = async () => [{ lessonId: seatLesson, endsAt: new Date(h.base + 1000) }]
  h.license()
  // Sem a marcação, a vaga não abre o curso gravado.
  await expect(
    h.service().course(h.request, { kind: 'slug', slug: 'curso' }),
  ).rejects.toBeInstanceOf(AccessDeniedError)
  h.course.metadata = { liveCohortEligible: true }
  const opened = await h.service().course(h.request, { kind: 'slug', slug: 'curso' })
  expect([...(opened.liveLessonIds ?? [])]).toEqual([seatLesson])
  // As aulas da turma abrem pela data do encontro, não pela ordem do curso.
  expect(opened.course.sequentialLock).toBe(false)
  expect(opened.course.version).toBe(h.course.version)
  // A vaga sozinha não substitui a licença positiva (régua do ao vivo).
  h.license('journey')
  await expect(
    h.service().course(h.request, { kind: 'slug', slug: 'curso' }),
  ).rejects.toBeInstanceOf(AccessDeniedError)
  // Sem vaga, recusado.
  h.license()
  h.deps.live.open = async () => []
  await expect(
    h.service().course(h.request, { kind: 'slug', slug: 'curso' }),
  ).rejects.toBeInstanceOf(AccessDeniedError)
})
