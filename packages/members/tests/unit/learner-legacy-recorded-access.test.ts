import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { LearnerLegacyRecordedAccessService } from '../../src/application/learning/learner-legacy-recorded-access.service'
import type { Course } from '../../src/domain/course/course'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'

function fixture() {
  const base = Date.parse('2027-01-10T15:00:00Z'),
    creator = randomUUID(),
    authorizer = randomUUID(),
    financialOwner = randomUUID(),
    profileId = randomUUID(),
    familyId = randomUUID(),
    sessionId = randomUUID()
  let now = base
  const clock = () => new Date(now),
    owners: string[] = [],
    factOwners: string[] = [],
    observed: boolean[] = [],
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
    },
    context: Extract<LearningStorageContext, { kind: 'learner_profile' }> = {
      kind: 'learner_profile',
      scope: {
        state: 'resolved',
        actor: { userId: authorizer, profileId, sessionId },
        identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
        authorizationVersion: 3,
        verifiedActor: {
          kind: 'learner',
          actorId: authorizer,
          sessionId,
          effectiveProfileId: profileId,
          familyId,
          supportCaseId: null,
          authorizationVersion: 3,
        },
        checkedAt: clock().toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      },
    },
    snapshot = {
      offerId: randomUUID(),
      offerSlug: 'curso',
      productId: randomUUID(),
      sku: 'curso',
      name: 'Curso',
      kind: 'course',
      accessType: 'course' as const,
      courseRef: course.slug,
      fulfillment: null,
      resolvedAt: clock().toISOString(),
      accessPolicy: { mode: 'fixed' as const, durationValue: 12, durationUnit: 'months' as const },
    },
    entitlement = EntitlementAggregate.grant({
      id: randomUUID(),
      userId: financialOwner,
      productId: snapshot.productId,
      productKind: 'course',
      accessType: 'course',
      courseRef: course.slug,
      snapshot,
      offerId: snapshot.offerId,
      sourceKind: 'payment',
      sourceId: randomUUID(),
      grantedAt: new Date(base - 1000),
      expiresAt: new Date(base + 86400000),
      idempotencyKey: randomUUID(),
    }),
    deps: ConstructorParameters<typeof LearnerLegacyRecordedAccessService>[0] = {
      clock,
      courses: { findCourseById: async () => course },
      origin: {
        read: async (request) => ({
          state: 'resolved',
          request,
          identity: context.scope.identity,
          authorizationVersion: 3,
          family: { familyId, legacyAccountId: financialOwner },
          financialOrigin: { kind: 'family_legacy', familyId, accountId: financialOwner },
          checkedAt: new Date(base).toISOString(),
          validUntil: new Date(base + 1000).toISOString(),
        }),
      },
      entitlements: {
        findActiveForCourse: async (owner) => {
          owners.push(owner)
          return entitlement
        },
        listActiveByUser: async (owner) => {
          owners.push(owner)
          return [entitlement]
        },
        findById: async () => entitlement,
      },
      journey: {
        courseState: async (owner) => {
          factOwners.push(owner.accountId)
          return {
            locks: new Map(),
            courseContexts: new Map(),
            curriculum: undefined,
            milestones: new Map(),
          }
        },
      },
      shadow: {
        observeRecordedCourse: (_profile, _course, allowed) => {
          observed.push(allowed)
        },
      },
    }
  return {
    base,
    creator,
    authorizer,
    financialOwner,
    familyId,
    profileId,
    course,
    context,
    entitlement,
    deps,
    owners,
    factOwners,
    observed,
    advance: (ms: number) => {
      now = base + ms
    },
    service: () => new LearnerLegacyRecordedAccessService(deps),
  }
}
test('admin factual na Study acessa curso e coleção sem matrícula, conservando o perfil e a janela', async () => {
  const f = fixture()
  const read = f.deps.origin.read
  f.deps.origin.read = async (request) => {
    const proof = await read(request)
    return proof.state === 'resolved'
      ? { ...proof, teamAccess: { accountId: f.authorizer, role: 'admin', userVersion: 2 } }
      : proof
  }
  f.deps.entitlements.findActiveForCourse = async () => null
  f.deps.entitlements.listActiveByUser = async () => []
  f.deps.entitlements.findById = async () => null
  const result = await f.service().read(f.context, f.course)
  expect(result.context).toMatchObject({
    kind: 'learner_profile',
    scope: { identity: { profileId: f.profileId } },
  })
  expect(result.entitlement.expiresAt).toBeNull()
  expect(result.context.executionWindow?.validUntil).toBe(new Date(f.base + 1000).toISOString())
  const collection = await f.service().collection(f.context)
  expect(collection.active.some((item) => item.accessType === 'all_kids_courses')).toBe(true)
  await collection.verify(collection.active)
  expect(f.owners).toHaveLength(0)
})

test('criador A, Study B e titular V1 C distintos preservam matrícula verdadeira e fatos do perfil, sem novo direito', async () => {
  const f = fixture(),
    result = await f.service().read(f.context, f.course)
  expect(f.owners).toEqual([f.financialOwner, f.financialOwner])
  expect(f.factOwners).toEqual([f.creator])
  expect(result.entitlement).toBe(f.entitlement)
  expect(result.context.executionWindow?.validUntil).toBe(new Date(f.base + 1000).toISOString())
  expect(f.observed).toEqual([true])
  expect(
    f.creator === f.authorizer ||
      f.creator === f.financialOwner ||
      f.authorizer === f.financialOwner,
  ).toBe(false)
})

test('papel do pagador, ator trocado e prova vencida não concedem acesso de equipe', async () => {
  for (const invalid of ['payer', 'expired'] as const) {
    const f = fixture()
    const read = f.deps.origin.read
    f.deps.origin.read = async (request) => {
      const proof = await read(request)
      if (invalid === 'expired') f.advance(2001)
      return proof.state === 'resolved'
        ? {
            ...proof,
            teamAccess: {
              accountId: invalid === 'payer' ? f.financialOwner : f.authorizer,
              role: 'admin',
              userVersion: 2,
            },
          }
        : proof
    }
    await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
  }
})
test('família/origem nula conhecida não assume criador nem autorizador como matrícula', async () => {
  for (const field of ['family', 'owner'] as const) {
    const f = fixture(),
      read = f.deps.origin.read
    f.deps.origin.read = async (request) => {
      const proof = await read(request)
      if (field === 'family') return { state: 'denied', request }
      return proof.state === 'resolved'
        ? {
            ...proof,
            family: { familyId: f.familyId, legacyAccountId: null },
            financialOrigin: { kind: 'family_legacy', familyId: f.familyId, accountId: null },
          }
        : proof
    }
    // A família nula só é coerente quando a Study também não atesta uma família.
    const context =
      field === 'family'
        ? {
            ...f.context,
            scope: {
              ...f.context.scope,
              verifiedActor: { ...f.context.scope.verifiedActor, familyId: null },
            },
          }
        : f.context
    await expect(f.service().read(context, f.course)).rejects.toBeInstanceOf(AccessDeniedError)
    expect(f.owners).toHaveLength(0)
  }
})
test('mudança de custódia, identidade ou versão entre provas não readota fonte financeira', async () => {
  for (const field of ['family', 'creator', 'version'] as const) {
    const f = fixture(),
      read = f.deps.origin.read
    f.deps.origin.read = async (request) => {
      const proof = await read(request),
        movedFamilyId = randomUUID()
      return proof.state === 'resolved'
        ? {
            ...proof,
            ...(field === 'family'
              ? {
                  family: { familyId: movedFamilyId, legacyAccountId: f.financialOwner },
                  financialOrigin: {
                    kind: 'family_legacy' as const,
                    familyId: movedFamilyId,
                    accountId: f.financialOwner,
                  },
                }
              : {}),
            ...(field === 'creator'
              ? { identity: { ...proof.identity, creatorAccountSnapshotId: randomUUID() } }
              : {}),
            ...(field === 'version' ? { authorizationVersion: 4 } : {}),
          }
        : proof
    }
    await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
    expect(f.owners).toHaveLength(0)
  }
})
test('indisponibilidade e transporte que consome a janela não viram ausência de matrícula ou lease nova', async () => {
  const f = fixture(),
    read = f.deps.origin.read
  f.deps.origin.read = async (request) => {
    const proof = await read(request)
    f.advance(1000)
    return proof
  }
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  expect(f.owners).toHaveLength(0)
  f.advance(0)
  f.deps.origin.read = async () => {
    throw new LearningIdentityUnavailableError()
  }
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
})
test('revogação durante leitura da Jornada não devolve matrícula ativa antiga', async () => {
  const f = fixture(),
    read = f.deps.journey.courseState
  f.deps.journey.courseState = async (...args) => {
    const result = await read(...args)
    f.entitlement.revoke(new Date(f.base))
    return result
  }
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(AccessDeniedError)
  expect(f.observed).toEqual([false])
})
test('espera que ultrapassa a prova de origem ou altera o catálogo não autoriza o curso', async () => {
  const f = fixture(),
    read = f.deps.journey.courseState
  f.deps.journey.courseState = async (...args) => {
    const result = await read(...args)
    f.advance(1000)
    return result
  }
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  f.advance(0)
  f.deps.journey.courseState = read
  f.deps.courses.findCourseById = async () => ({ ...f.course, version: 2 })
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
})
