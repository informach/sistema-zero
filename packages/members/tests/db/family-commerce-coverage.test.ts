import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ResourceRef } from '@sistemazero/core/access-rights'
import { eq } from 'drizzle-orm'
import { licenseCoverage } from '../../src/domain/access-rights/access-decision'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleFamilyCommerceCoverageRepository } from '../../src/infrastructure/persistence/drizzle/family-commerce-coverage.repository'
import {
  accessGrantSources,
  activityLibraries,
  entitlements,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('cobertura comercial familiar — fatos SQL reais', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)
  const now = new Date('2026-12-02T12:00:00.000Z')
  test('mudança da matrícula V1 não mantém uma prova positiva legada desatualizada', async () => {
    const id = randomUUID(),
      profileId = randomUUID(),
      productId = randomUUID()
    await database.connection.db.insert(entitlements).values({
      id,
      userId: profileId,
      productId,
      productKind: 'course',
      accessType: 'all_kids_courses',
      sourceKind: 'manual',
      sourceId: 'legacy-fixture',
      idempotencyKey: id,
      snapshot: {
        offerId: id,
        offerSlug: 'legacy',
        productId,
        sku: 'legacy',
        name: 'Legacy',
        kind: 'course',
        accessType: 'all_kids_courses',
        courseRef: null,
        fulfillment: null,
        resolvedAt: now.toISOString(),
      },
      grantedAt: now,
      expiresAt: new Date('2027-01-01T00:00:00.000Z'),
      createdAt: now,
      updatedAt: now,
    })
    const source = { kind: 'legacy' as const, id, version: 1 },
      beneficiary = { kind: 'profile' as const, profileId }
    const rights = new DrizzleAccessRightsRepository(database.connection.db)
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        beneficiary,
        profileCapacity: null,
        state: 'confirmed',
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary,
            resource: { kind: 'journey', audience: 'kids' },
            actions: ['start'],
            startsAt: now.toISOString(),
            endsAt: '2027-01-01T00:00:00.000Z',
            policyVersion: 'legacy-qualified-v1',
            status: 'active',
          },
        ],
      },
      now,
    )
    await database.connection.db
      .update(accessGrantSources)
      .set({ legacyEntitlementVersion: 0 })
      .where(eq(accessGrantSources.id, id))
    const selection = {
      profileId,
      resource: { kind: 'journey' as const, audience: 'kids' as const },
      action: 'start' as const,
    }
    expect(licenseCoverage(selection, await rights.evidence(selection), now).state).toBe('covered')
    await database.connection.db
      .update(entitlements)
      .set({ version: 1, status: 'revoked', revokedAt: now })
      .where(eq(entitlements.id, id))
    expect(licenseCoverage(selection, await rights.evidence(selection), now).state).toBe(
      'unavailable',
    )
  })
  const resources: readonly ResourceRef[] = [
    { kind: 'journey', audience: 'kids' },
    { kind: 'arquipelago', worldRef: 'vagalume' },
    ...(['studio', 'pinta', 'molda', 'pensa'] as const).map(
      (tool): ResourceRef => ({ kind: 'free_tool', tool }),
    ),
  ]
  async function source(familyId: string) {
    const id = randomUUID(),
      beneficiary = { kind: 'family' as const, familyId },
      owner = { kind: 'purchase' as const, id, version: 1 }
    const rights = new DrizzleAccessRightsRepository(database.connection.db)
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source: owner,
        beneficiary,
        profileCapacity: 2,
        state: 'confirmed',
        grants: resources.map((resource) => ({
          id: randomUUID(),
          source: owner,
          beneficiary,
          resource,
          actions: ['start'],
          startsAt: '2026-12-01T00:00:00.000Z',
          endsAt: '2027-01-01T00:00:00.000Z',
          policyVersion: 'test-commercial-v1',
          status: 'active',
        })),
      },
      now,
    )
    return { rights, owner }
  }
  test('plano comprado sem alocação impede outra base sem inventar perfis cobertos', async () => {
    const familyId = randomUUID(),
      accountId = randomUUID()
    await source(familyId)
    const coverage = await new DrizzleFamilyCommerceCoverageRepository(database.connection.db).read(
      { familyId, familyVersion: 1, legacyAccountIds: [accountId], profileIds: [] },
      now,
      () => {},
    )
    expect(coverage).toEqual({
      asOf: now.toISOString(),
      activeFamilyPlan: {
        includesGame: true,
        includesFreeTools: true,
        includesDigitalCatalog: false,
        // Fonte aplicada sem período de compra registrado: sem base para criança extra.
        base: null,
      },
      admittedProfiles: 0,
      gameCoveredProfiles: 0,
      freeToolsCoveredProfiles: 0,
      libraries: [],
    })
  })
  test('alocação real conta só a criança da família pedida; outra família não aparece', async () => {
    const familyId = randomUUID(),
      accountId = randomUUID(),
      profileId = randomUUID(),
      other = randomUUID()
    const { rights, owner } = await source(familyId)
    await source(other)
    await rights.allocate(
      { operationId: randomUUID(), allocationId: randomUUID(), source: owner, profileId },
      now,
    )
    const reader = new DrizzleFamilyCommerceCoverageRepository(database.connection.db)
    expect(
      await reader.read(
        { familyId, familyVersion: 1, legacyAccountIds: [accountId], profileIds: [profileId] },
        now,
        () => {},
      ),
    ).toMatchObject({ admittedProfiles: 1, gameCoveredProfiles: 1, freeToolsCoveredProfiles: 1 })
    expect(
      await reader.read(
        { familyId: randomUUID(), familyVersion: 1, legacyAccountIds: [], profileIds: [] },
        now,
        () => {},
      ),
    ).toMatchObject({ activeFamilyPlan: null, gameCoveredProfiles: 0, freeToolsCoveredProfiles: 0 })
  })
  test('perfil P com UUID do adulto C não atribui compra pessoal C à família A', async () => {
    const familyId = randomUUID(),
      accountId = randomUUID(),
      profileId = randomUUID(),
      id = randomUUID(),
      productId = randomUUID()
    const { rights, owner } = await source(familyId)
    await rights.allocate(
      { operationId: randomUUID(), allocationId: randomUUID(), source: owner, profileId },
      now,
    )
    await database.connection.db.insert(entitlements).values({
      id,
      userId: profileId,
      productId,
      productKind: 'course',
      accessType: 'all_kids_courses',
      sourceKind: 'payment',
      sourceId: id,
      idempotencyKey: id,
      snapshot: {
        offerId: id,
        offerSlug: 'compra-adulto-c',
        productId,
        sku: 'pessoal-c',
        name: 'Compra pessoal de C',
        kind: 'course',
        accessType: 'all_kids_courses',
        courseRef: null,
        fulfillment: null,
        resolvedAt: now.toISOString(),
      },
      grantedAt: now,
      expiresAt: new Date('2027-01-01T00:00:00.000Z'),
      createdAt: now,
      updatedAt: now,
    })
    const coverage = await new DrizzleFamilyCommerceCoverageRepository(database.connection.db).read(
      { familyId, familyVersion: 1, legacyAccountIds: [accountId], profileIds: [profileId] },
      now,
      () => {},
    )
    expect(coverage).toMatchObject({
      activeFamilyPlan: {
        includesGame: true,
        includesFreeTools: true,
        includesDigitalCatalog: false,
      },
      admittedProfiles: 1,
      gameCoveredProfiles: 1,
      freeToolsCoveredProfiles: 1,
    })
  })
  test('mais de vinte bibliotecas próprias não limitam o catálogo e a cobertura mede só a seleção cotada', async () => {
    const familyId = randomUUID(),
      profileId = randomUUID(),
      creator = randomUUID(),
      owner = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
      beneficiary = { kind: 'family' as const, familyId },
      libraries = Array.from({ length: 23 }, (_, i) => ({
        id: randomUUID(),
        slug: `lib-${randomUUID().slice(0, 8)}-${i}`,
      })),
      db = database.connection.db,
      rights = new DrizzleAccessRightsRepository(db)
    await db.insert(activityLibraries).values(
      libraries.map((library) => ({
        ...library,
        title: 'Biblioteca teste',
        description: 'Fatos de cobertura',
        state: 'published',
        version: 1,
        publishedAt: now,
        createdBy: creator,
        updatedBy: creator,
        createdAt: now,
        updatedAt: now,
      })),
    )
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source: owner,
        beneficiary,
        profileCapacity: 1,
        state: 'confirmed',
        grants: libraries.slice(0, 22).map((library) => ({
          id: randomUUID(),
          source: owner,
          beneficiary,
          resource: {
            kind: 'activity_library' as const,
            libraryId: library.id,
            catalogAudience: 'family' as const,
          },
          actions: ['start'],
          startsAt: '2026-12-01T00:00:00.000Z',
          endsAt: '2027-01-01T00:00:00.000Z',
          policyVersion: 'test-open-catalog-v1',
          status: 'active',
        })),
      },
      now,
    )
    await rights.allocate(
      { operationId: randomUUID(), allocationId: randomUUID(), source: owner, profileId },
      now,
    )
    const reader = new DrizzleFamilyCommerceCoverageRepository(db),
      selection = [libraries[21]!.slug, libraries[22]!.slug],
      scope = { familyId, familyVersion: 1, legacyAccountIds: [creator], profileIds: [profileId] }
    const coverage = await reader.read(scope, now, () => {}, selection)
    expect(coverage.libraries).toHaveLength(2)
    expect(coverage.libraries).toEqual(
      expect.arrayContaining([
        { library: selection[0], coveredProfiles: 1 },
        { library: selection[1], coveredProfiles: 0 },
      ]),
    )
    expect((await reader.read(scope, now, () => {}, [])).libraries).toEqual([])
    const missing = await reader
      .read(scope, now, () => {}, ['unknown-library'])
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(missing).toMatchObject({ code: 'PARENT_AUTHORITY_UNAVAILABLE' })
  })
  test('assinatura com o catálogo digital cobre qualquer biblioteca da família sem grant por biblioteca', async () => {
    const familyId = randomUUID(),
      profileId = randomUUID(),
      creator = randomUUID(),
      owner = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
      beneficiary = { kind: 'family' as const, familyId },
      library = { id: randomUUID(), slug: `lib-${randomUUID().slice(0, 8)}` },
      db = database.connection.db,
      rights = new DrizzleAccessRightsRepository(db)
    await db.insert(activityLibraries).values({
      ...library,
      title: 'Biblioteca publicada depois da compra',
      description: 'Entra sozinha na assinatura',
      state: 'published',
      version: 1,
      publishedAt: now,
      createdBy: creator,
      updatedBy: creator,
      createdAt: now,
      updatedAt: now,
    })
    const packageResources: readonly ResourceRef[] = [
      ...resources,
      { kind: 'digital_catalog', audience: 'family' },
    ]
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source: owner,
        beneficiary,
        profileCapacity: 2,
        state: 'confirmed',
        grants: packageResources.map((resource) => ({
          id: randomUUID(),
          source: owner,
          beneficiary,
          resource,
          actions: ['start'],
          startsAt: '2026-12-01T00:00:00.000Z',
          endsAt: '2027-01-01T00:00:00.000Z',
          policyVersion: 'test-family-package-v1',
          status: 'active',
        })),
      },
      now,
    )
    await rights.allocate(
      { operationId: randomUUID(), allocationId: randomUUID(), source: owner, profileId },
      now,
    )
    const coverage = await new DrizzleFamilyCommerceCoverageRepository(db).read(
      { familyId, familyVersion: 1, legacyAccountIds: [creator], profileIds: [profileId] },
      now,
      () => {},
      [library.slug],
    )
    expect(coverage).toMatchObject({
      activeFamilyPlan: {
        includesGame: true,
        includesFreeTools: true,
        includesDigitalCatalog: true,
      },
      admittedProfiles: 1,
      libraries: [{ library: library.slug, coveredProfiles: 1 }],
    })
    // A decisão de licença por perfil também acha a biblioteca pelo grant do catálogo.
    const selection = {
      profileId,
      resource: {
        kind: 'activity_library' as const,
        libraryId: library.id,
        catalogAudience: 'family' as const,
      },
      action: 'start' as const,
    }
    expect(licenseCoverage(selection, await rights.evidence(selection), now).state).toBe('covered')
  })
})
