import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { AccessDecisionService } from '../../src/application/access-rights/access-decision.service'
import { LearnerLegacyRecordedAccessService } from '../../src/application/learning/learner-legacy-recorded-access.service'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'
import type { Course } from '../../src/domain/course/course'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { EntitlementAccessUnavailableError } from '../../src/domain/entitlement/entitlement-access-definition'
import { EntitlementReadModel } from '../../src/domain/entitlement/entitlement-read-model'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { silentLogger } from '../fakes/in-memory'

function fixture() {
  const base = Date.parse('2027-01-10T15:00:00Z'),
    creator = randomUUID(),
    authorizer = randomUUID(),
    financialOwner = randomUUID(),
    profileId = randomUUID(),
    familyId = randomUUID(),
    sessionId = randomUUID()
  let now = base
  let provedEnd: string | null | undefined
  const clock = () => new Date(now),
    owners: string[] = [],
    factOwners: (string | null)[] = [],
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
        resolveCourseAccess: async (owner) => {
          owners.push(owner)
          const view = model()
          return view.resolution.status === 'active'
            ? { status: 'active', entitlement: view, window: view.resolution.window }
            : { status: 'inactive', reason: 'fixture-inactive' }
        },
        listActiveByUser: async (owner) => {
          owners.push(owner)
          const view = model()
          return view.isActiveAt(clock()) ? [view] : []
        },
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
  function model() {
    const original = entitlement.toSnapshot(),
      evaluatedAt = clock().toISOString()
    return EntitlementReadModel.capture(
      original,
      entitlement.isActiveAt(clock()) || (provedEnd !== undefined && original.revokedAt === null)
        ? {
            status: 'active',
            authority: 'manual',
            evaluatedAt,
            window: {
              startsAt: original.grantedAt.toISOString(),
              endsAt:
                provedEnd === undefined ? (original.expiresAt?.toISOString() ?? null) : provedEnd,
            },
          }
        : { status: 'inactive', reason: 'fixture-inactive', evaluatedAt },
    )
  }
  return {
    model,
    proveUntil: (end: string | null) => {
      provedEnd = end
    },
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

test('perfil assumido usa a vaga efetiva, sem herdar matrícula da conta mesmo com o plano cheio', async () => {
  for (const allocated of [true, false]) {
    const f = fixture(),
      read = f.deps.origin.read
    f.deps.origin.read = async (request) => {
      const proof = await read(request)
      return proof.state === 'resolved'
        ? {
            ...proof,
            financialOrigin: { kind: 'profile_allocation', accountId: null, familyId: f.familyId },
          }
        : proof
    }
    const sourceId = randomUUID(),
      institutionId = randomUUID(),
      grantId = randomUUID()
    const evidence: GrantEvidence = {
      grant: {
        id: grantId,
        beneficiary: { kind: 'institution', institutionId },
        source: { kind: 'institution_contract', id: sourceId, version: 1 },
        resource: { kind: 'journey', audience: 'kids' },
        actions: ['read'],
        startsAt: new Date(f.base - 1000).toISOString(),
        endsAt: null,
        policyVersion: 'school-v1',
        status: 'active',
      },
      source: { kind: 'institution_contract', id: sourceId, version: 1, state: 'confirmed' },
      allocation: {
        grantId,
        profileId: allocated ? f.profileId : randomUUID(),
        owner: { kind: 'institution', institutionId },
        state: 'active',
        version: 1,
        startsAt: new Date(f.base - 1000).toISOString(),
        endsAt: null,
      },
    }
    const rights = { evidence: async () => [evidence], recordDecision: async () => {} }
    f.deps.positive = {
      rights,
      inventory: { profileEvidence: async () => [evidence] },
      decisions: new AccessDecisionService({
        rights,
        identity: {
          scope: async () => ({
            profileId: f.profileId,
            admission: 'ready',
            actorAllowed: true,
            authorizationVersion: 3,
            validUntil: new Date(f.base + 1000).toISOString(),
          }),
        },
        policy: {
          policy: async () => ({
            state: 'available',
            actions: ['read'],
            validUntil: new Date(f.base + 1000).toISOString(),
          }),
        },
        clock: f.deps.clock,
        id: randomUUID,
        logger: silentLogger,
      }),
    }
    f.course.origin = 'shared_journey'
    if (allocated) {
      const result = await f.service().read(f.context, f.course)
      expect(result.entitlement).toBeNull()
      expect(result.license?.resource.kind).toBe('journey')
      expect(result.license?.decision.sourceGrantIds).toEqual([grantId])
    } else
      await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(AccessDeniedError)
    const collection = await f.service().collection(f.context)
    expect(Boolean(collection.profileLicense?.(f.course))).toBe(allocated)
    await collection.verify([])
    expect(f.owners).toEqual([])
  }
})
test('criador A, Study B e titular V1 C distintos preservam matrícula verdadeira e fatos do perfil, sem novo direito', async () => {
  const f = fixture(),
    result = await f.service().read(f.context, f.course)
  expect(f.owners).toEqual([f.financialOwner, f.financialOwner, f.financialOwner])
  expect(f.factOwners).toEqual([f.creator])
  expect(result.entitlement.toSnapshot()).toEqual(f.entitlement.toSnapshot())
  expect(result.context.executionWindow?.validUntil).toBe(new Date(f.base + 1000).toISOString())
  expect(f.observed).toEqual([true])
  expect(
    f.creator === f.authorizer ||
      f.creator === f.financialOwner ||
      f.authorizer === f.financialOwner,
  ).toBe(false)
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

test('proved manual window permits an expired historical receipt without rewriting its original deadline', async () => {
  const f = fixture(),
    until = new Date(f.base + 500).toISOString()
  f.entitlement.expire(new Date(f.base))
  f.proveUntil(until)
  const original = f.entitlement.toSnapshot()
  const result = await f.service().read(f.context, f.course)
  expect(result.validUntil).toBe(until)
  expect(result.entitlement.toSnapshot()).toEqual(original)
})

test('unavailable access proof remains unavailable instead of known absence', async () => {
  const f = fixture()
  f.deps.entitlements.resolveCourseAccess = async () => ({
    status: 'review',
    reason: 'fixture-review',
  })
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
    EntitlementAccessUnavailableError,
  )
})
