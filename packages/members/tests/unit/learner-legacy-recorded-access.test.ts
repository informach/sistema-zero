import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { AccessDecisionService } from '../../src/application/access-rights/access-decision.service'
import { LearnerLegacyRecordedAccessService } from '../../src/application/learning/learner-legacy-recorded-access.service'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'
import type { Course } from '../../src/domain/course/course'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { KidsJourneyUnavailableError } from '../../src/domain/kids-journey/kids-journey.errors'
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
      // Lote FC1: o registro do perfil (a linha da admissão) no lugar do currículo da Jornada.
      kidsRegistry: {
        owners: async (ids) => {
          factOwners.push(creator)
          return ids.includes(profileId) ? [{ userId: profileId, accountId: creator }] : []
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
  expect(result.entitlement?.expiresAt).toBeNull()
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
test('revogação durante a leitura do registro não devolve matrícula ativa antiga', async () => {
  const f = fixture(),
    read = f.deps.kidsRegistry.owners
  f.deps.kidsRegistry.owners = async (...args) => {
    const result = await read(...args)
    f.entitlement.revoke(new Date(f.base))
    return result
  }
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(AccessDeniedError)
  expect(f.observed).toEqual([false])
})
test('espera que ultrapassa a prova de origem ou altera o catálogo não autoriza o curso', async () => {
  const f = fixture(),
    read = f.deps.kidsRegistry.owners
  f.deps.kidsRegistry.owners = async (...args) => {
    const result = await read(...args)
    f.advance(1000)
    return result
  }
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  f.advance(0)
  f.deps.kidsRegistry.owners = read
  f.deps.courses.findCourseById = async () => ({ ...f.course, version: 2 })
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
})
test('lote FC1: o perfil precisa estar admitido na conta criadora atestada (sem a Jornada)', async () => {
  const f = fixture()
  f.deps.kidsRegistry.owners = async (ids) =>
    ids.map((userId) => ({ userId, accountId: randomUUID() }))
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
    KidsJourneyUnavailableError,
  )
  f.deps.kidsRegistry.owners = async () => []
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
    KidsJourneyUnavailableError,
  )
})

function manualFixture() {
  const f = fixture()
  f.deps.entitlements.findActiveForCourse = async () => null
  f.deps.entitlements.listActiveByUser = async () => []
  const source = { kind: 'manual' as const, id: randomUUID(), version: 1 }
  const evidence: GrantEvidence = {
    grant: {
      id: randomUUID(),
      beneficiary: { kind: 'profile', profileId: f.profileId },
      source,
      resource: { kind: 'course', courseId: f.course.id },
      actions: ['read', 'execute'],
      startsAt: new Date(f.base - 1000).toISOString(),
      endsAt: new Date(f.base + 60_000).toISOString(),
      status: 'active',
      policyVersion: 'manual-v1',
    },
    allocation: null,
    source: { ...source, state: 'confirmed' },
  }
  let rows = [evidence]
  const rights = { evidence: async () => rows, recordDecision: async () => {} }
  f.deps.positive = {
    rights,
    inventory: { profileEvidence: async () => rows },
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
          actions: ['read', 'edit'],
          validUntil: new Date(f.base + 1000).toISOString(),
        }),
      },
      clock: f.deps.clock,
      id: randomUUID,
      logger: silentLogger,
    }),
  }
  return {
    ...f,
    evidence,
    replace: (next: GrantEvidence[]) => {
      rows = next
    },
  }
}

test('família antiga: a cortesia individual abre só o curso concedido, sem criar matrícula na conta', async () => {
  const f = manualFixture()
  const access = await f.service().read(f.context, f.course)
  expect(access.entitlement).toBeNull()
  expect(access.license?.period.endsAt).toBe(f.evidence.grant.endsAt)
  expect(access.license?.decision.sourceGrantIds).toEqual([f.evidence.grant.id])
  const collection = await f.service().collection(f.context)
  expect(collection.profileLicense?.(f.course)).toBeTruthy()
  expect(collection.active).toHaveLength(0)
  await collection.verify([])
  f.replace([])
  await expect(collection.verify([])).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(AccessDeniedError)
})

test('família antiga: nem o catálogo ou a Jornada, nem outro beneficiário ou uma licença vencida liberam o curso', async () => {
  const f = manualFixture()
  f.course.origin = 'shared_journey'
  const { grant } = f.evidence
  for (const change of [
    { resource: { kind: 'digital_catalog', audience: 'family' } },
    { resource: { kind: 'journey', audience: 'kids' } },
    { resource: { kind: 'course', courseId: randomUUID() } },
    { beneficiary: { kind: 'profile', profileId: randomUUID() } },
    { endsAt: new Date(f.base).toISOString() },
    { status: 'revoked' },
  ] satisfies Partial<GrantEvidence['grant']>[]) {
    f.replace([{ ...f.evidence, grant: { ...grant, ...change } }])
    await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(AccessDeniedError)
    const listing = await f.service().collection(f.context)
    expect(Boolean(listing.profileLicense?.(f.course))).toBe(false)
  }
  f.replace([f.evidence])
  // Editar não está na licença. Executar não está na política vigente.
  for (const action of ['edit', 'execute'] as const)
    await expect(f.service().read(f.context, f.course, action)).rejects.toBeInstanceOf(
      AccessDeniedError,
    )
})

test('a fonte manual controla o vencimento mesmo com catálogo ou compra sobreposta', async () => {
  const f = manualFixture()
  const { grant } = f.evidence
  const source = { ...grant.source, kind: 'purchase' as const, id: randomUUID() }
  const purchase: GrantEvidence = {
    ...f.evidence,
    grant: { ...grant, source, id: randomUUID(), endsAt: null },
    source: { ...source, state: 'confirmed' },
  }
  const catalog: GrantEvidence = {
    ...purchase,
    grant: {
      ...purchase.grant,
      id: randomUUID(),
      resource: { kind: 'digital_catalog', audience: 'family' },
    },
  }
  f.replace([purchase, catalog, f.evidence])
  const license = (await f.service().read(f.context, f.course)).license
  expect(license?.period.endsAt).toBe(grant.endsAt)
  expect(license?.decision.sourceGrantIds).toEqual([grant.id])
  f.replace([
    purchase,
    catalog,
    { ...f.evidence, source: { ...f.evidence.source, state: 'revoked' } },
  ])
  await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(AccessDeniedError)
})

for (const catalog of [false, true]) {
  test(
    catalog
      ? 'assinatura com catálogo da família abre o curso Kids até o fim da vaga'
      : 'Jornada sem catálogo só cobre o compartilhado até o fim da vaga',
    async () => {
      const f = manualFixture()
      const source = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
      const owner = { kind: 'family' as const, familyId: f.familyId }
      const grant = {
        ...f.evidence.grant,
        source,
        beneficiary: owner,
        policyVersion: 'family-purchase-fulfillment-v1',
        resource: catalog
          ? { kind: 'digital_catalog' as const, audience: 'family' as const }
          : { kind: 'journey' as const, audience: 'kids' as const },
      }
      const allocation = {
        grantId: grant.id,
        owner,
        profileId: f.profileId,
        state: 'active' as const,
        version: 1,
        startsAt: grant.startsAt,
        endsAt: new Date(f.base + 15_000).toISOString(),
      }
      const paid: GrantEvidence = { grant, allocation, source: { ...source, state: 'confirmed' } }
      f.replace([paid])
      f.course.origin = 'app_specific'
      f.course.destination = 'kids'
      if (!catalog) {
        await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
          AccessDeniedError,
        )
        f.course.origin = 'shared_journey'
        f.course.destination = null
      } else {
        for (const destination of ['escola', 'familia'] as const) {
          const outside = { ...f.course, destination }
          await expect(f.service().read(f.context, outside)).rejects.toBeInstanceOf(
            AccessDeniedError,
          )
          expect((await f.service().collection(f.context)).profileLicense?.(outside)).toBeNull()
        }
      }
      const result = await f.service().read(f.context, f.course)
      expect(result.entitlement).toBeNull()
      expect(result.accessReason).toBe('journey')
      expect(result.license?.period.endsAt).toBe(allocation.endsAt)
      const listed = await f.service().collection(f.context)
      expect(listed.profileLicense?.(f.course)?.independent).toBe(false)
      await listed.verify([])
      const other = { ...owner, familyId: randomUUID() }
      for (const invalid of [
        { ...paid, allocation: null },
        { ...paid, allocation: { ...allocation, state: 'ended' } },
        { ...paid, allocation: { ...allocation, profileId: randomUUID() } },
        { ...paid, allocation: { ...allocation, endsAt: new Date(f.base).toISOString() } },
        {
          ...paid,
          allocation: { ...allocation, owner: other },
          grant: { ...grant, beneficiary: other },
        },
        { ...paid, source: { ...source, state: 'revoked' } },
        { ...paid, grant: { ...grant, policyVersion: 'shadow-v1' } },
        { ...paid, grant: { ...grant, actions: ['edit'] } },
        { ...paid, grant: { ...grant, status: 'revoked' } },
        { ...paid, grant: { ...grant, resource: { kind: 'journey', audience: 'adult' } } },
      ] satisfies GrantEvidence[]) {
        f.replace([invalid])
        await expect(f.service().read(f.context, f.course)).rejects.toBeInstanceOf(
          AccessDeniedError,
        )
        expect(Boolean((await f.service().collection(f.context)).profileLicense?.(f.course))).toBe(
          false,
        )
      }
      await expect(listed.verify([])).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
    },
  )
}
