import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { ManageEntitlementService } from '../../src/application/manage-entitlement/manage-entitlement.service'
import { RevokeEntitlementService } from '../../src/application/revoke-entitlement/revoke-entitlement.service'
import { licenseCoverage } from '../../src/domain/access-rights/access-decision'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleAccessRightsOperationsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights-operations.repository'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleFamilyCommerceCoverageRepository } from '../../src/infrastructure/persistence/drizzle/family-commerce-coverage.repository'
import { DrizzleFamilyProfileSourcesReader } from '../../src/infrastructure/persistence/drizzle/family-profile-sources.reader'
import { DrizzleLegacyEntitlementMigrationRepository } from '../../src/infrastructure/persistence/drizzle/legacy-entitlement-migration.repository'
import {
  accessGrantSources,
  accessGrants,
  accessSourceEndings,
  entitlements,
  profileAllocations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { legacyMigrationFixture } from '../support/legacy-entitlement-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )
describe.skipIf(!accessRightsDatabaseUrl)(
  'migração explícita de matrícula V1 — PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 120_000)
    afterAll(async () => {
      await database?.close()
    }, 30_000)
    const fixture = async () => {
      const f = legacyMigrationFixture()
      await database.connection.db.insert(entitlements).values(f.row)
      const actorUserId = randomUUID(),
        command = {
          operationId: randomUUID(),
          entitlementId: f.id,
          expectedEntitlementVersion: 0,
          profileIds: [f.profileId],
        }
      const input = {
        command,
        actorUserId,
        authorization: {
          state: 'resolved' as const,
          request: {
            purpose: 'access_rights_admin' as const,
            actor: { userId: actorUserId, sessionId: randomUUID() },
            action: 'migrate_legacy' as const,
          },
          role: 'admin' as const,
          userVersion: 0,
          checkedAt: f.now.toISOString(),
          validUntil: new Date(f.now.getTime() + 2_000).toISOString(),
        },
        records: [f.bridge],
        assertCurrent() {},
      }
      const repo = new DrizzleLegacyEntitlementMigrationRepository(
        database.connection.db,
        () => f.now,
      )
      const rights = new DrizzleAccessRightsRepository(database.connection.db)
      const selection = {
        profileId: f.profileId,
        resource: { kind: 'journey' as const, audience: 'kids' as const },
        action: 'start' as const,
      }
      return { ...f, repo, rights, selection, input }
    }
    const continuityFixture = async () => {
      const f = await fixture()
      await database.connection.db
        .update(entitlements)
        .set({
          accessType: 'community',
          courseRef: 'pinta',
          snapshot: {
            ...f.row.snapshot,
            accessType: 'community',
            courseRef: 'pinta',
            fulfillment: { accessType: 'community', courseRef: 'pinta', maxProfiles: 2 },
          },
        })
        .where(eq(entitlements.id, f.id))
      await f.repo.migrate(f.input)
      const [grant] = await database.connection.db
        .select()
        .from(accessGrants)
        .where(eq(accessGrants.sourceId, f.id))
      if (!grant) throw new Error('Concessão original ausente.')
      const operations = new DrizzleAccessRightsOperationsRepository(database.connection.db)
      const workStartId = randomUUID(),
        work = { kind: 'created_work' as const, workId: randomUUID(), tool: 'pinta' as const }
      await operations.insertWorkStarts(
        [
          {
            id: workStartId,
            profileId: f.profileId,
            work,
            licensedResource: { kind: 'free_tool', tool: 'pinta' },
            sourceKind: 'legacy',
            sourceId: f.id,
            firstGrantId: grant.id,
            startedAt: f.now,
            allowedActions: ['continue', 'edit'],
          },
        ],
        f.now,
      )
      const afterExpiry = new Date('2027-01-02T12:00:00.000Z')
      const candidates = await operations.continuityCandidates(afterExpiry, 100)
      const candidate = candidates.find((item) => item.workStartId === workStartId)
      if (!candidate) throw new Error('Trecho de cobertura original ausente.')
      const receiptId = randomUUID(),
        source = { kind: 'work_continuity' as const, id: receiptId, version: 1 }
      const input = {
        receiptId,
        workStartId,
        grantId: grant.id,
        allocationId: candidate.allocation?.id ?? null,
        cause: 'period_ended' as const,
        coveredFrom: new Date(candidate.segmentStartMs),
        coveredUntil: new Date(candidate.segmentEndMs),
        profileId: f.profileId,
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary: { kind: 'profile' as const, profileId: f.profileId },
            resource: work,
            actions: ['continue' as const, 'edit' as const],
            startsAt: new Date(candidate.segmentEndMs).toISOString(),
            endsAt: new Date(candidate.segmentEndMs + 30 * 86_400_000).toISOString(),
            policyVersion: 'legacy-continuity-proof-v1',
            status: 'active' as const,
          },
        ],
      }
      return { ...f, operations, workStartId, work, afterExpiry, input }
    }
    test('fonte positiva, prazo fiel, alocação e replay sem duplicação; renovação/revogação V1 são versionadas', async () => {
      const f = await fixture()
      const receipt = await f.repo.migrate(f.input)
      expect(receipt).toEqual({ state: 'migrated', sourceId: f.id, sourceVersion: 1 })
      expect(await f.repo.migrate(f.input)).toEqual(receipt)
      const [source] = await database.connection.db
        .select()
        .from(accessGrantSources)
        .where(eq(accessGrantSources.id, f.id))
      expect(source).toMatchObject({
        kind: 'legacy',
        beneficiaryId: f.familyId,
        legacyEntitlementVersion: 0,
        profileCapacity: 2,
      })
      const grants = await database.connection.db
        .select()
        .from(accessGrants)
        .where(eq(accessGrants.sourceId, f.id))
      expect(grants).toHaveLength(1)
      expect(grants[0]).toMatchObject({
        resource: { kind: 'journey', audience: 'kids' },
        startsAt: f.row.grantedAt,
        endsAt: f.row.expiresAt,
      })
      const allocations = await database.connection.db
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, f.id))
      expect(allocations).toHaveLength(1)
      expect(allocations[0]?.startsAt).toEqual(f.now)
      expect(licenseCoverage(f.selection, await f.rights.evidence(f.selection), f.now).state).toBe(
        'covered',
      )
      await database.connection.db
        .update(entitlements)
        .set({ version: 1, expiresAt: new Date('2027-02-01T12:00:00.000Z') })
        .where(eq(entitlements.id, f.id))
      expect(licenseCoverage(f.selection, await f.rights.evidence(f.selection), f.now).state).toBe(
        'unavailable',
      )
      expect(
        await f.repo.migrate({
          ...f.input,
          command: { ...f.input.command, operationId: randomUUID(), expectedEntitlementVersion: 1 },
        }),
      ).toMatchObject({ state: 'migrated', sourceVersion: 2 })
      expect(licenseCoverage(f.selection, await f.rights.evidence(f.selection), f.now).state).toBe(
        'covered',
      )
      await database.connection.db
        .update(entitlements)
        .set({ version: 2, status: 'revoked', revokedAt: f.now })
        .where(eq(entitlements.id, f.id))
      expect(
        await f.repo.migrate({
          ...f.input,
          command: { ...f.input.command, operationId: randomUUID(), expectedEntitlementVersion: 2 },
        }),
      ).toEqual({ state: 'needs_review', reason: 'revocation_cause_unresolved' })
      expect(licenseCoverage(f.selection, await f.rights.evidence(f.selection), f.now).state).toBe(
        'unavailable',
      )
      expect(await f.repo.migrate(f.input)).toEqual(receipt)
    })
    test('matrícula sem período provado, versão divergente e atestado vencido não concedem', async () => {
      const f = await fixture()
      await database.connection.db
        .update(entitlements)
        .set({ subscriptionId: randomUUID(), expiresAt: null })
        .where(eq(entitlements.id, f.id))
      expect(await f.repo.migrate(f.input)).toEqual({
        state: 'needs_review',
        reason: 'subscription_period_unknown',
      })
      expect(
        await database.connection.db
          .select()
          .from(accessGrantSources)
          .where(eq(accessGrantSources.id, f.id)),
      ).toHaveLength(0)
      expect(
        await failure(
          f.repo.migrate({
            ...f.input,
            command: { ...f.input.command, expectedEntitlementVersion: 1 },
          }),
        ),
      ).toBeInstanceOf(Error)
      expect(
        await failure(
          f.repo.migrate({
            ...f.input,
            assertCurrent() {
              throw new Error('Prazo vencido.')
            },
          }),
        ),
      ).toBeInstanceOf(Error)
      expect(
        await database.connection.db
          .select()
          .from(accessGrantSources)
          .where(eq(accessGrantSources.id, f.id)),
      ).toHaveLength(0)
    })
    test('licença já qualificada em outra família não torna a cobertura atual indisponível', async () => {
      const f = await fixture()
      await f.repo.migrate(f.input)
      const coverage = await new DrizzleFamilyCommerceCoverageRepository(
        database.connection.db,
      ).read(
        {
          familyId: randomUUID(),
          familyVersion: 1,
          legacyAccountIds: [f.accountId],
          profileIds: [],
        },
        f.now,
        () => {},
      )
      expect(coverage).toMatchObject({ activeFamilyPlan: null, admittedProfiles: 0, libraries: [] })
    })
    test('0207 impede versão negativa e vínculo de matrícula em fonte de outra natureza no SQL', async () => {
      const f = await fixture()
      await f.repo.migrate(f.input)
      expect(
        await failure(
          (async () => {
            await database.connection
              .sql`update members.access_grant_sources set legacy_entitlement_version=-1 where kind='legacy' and id=${f.id}`
          })(),
        ),
      ).toMatchObject({ code: '23514' })
      const otherId = randomUUID()
      expect(
        await failure(
          (async () => {
            await database.connection
              .sql`insert into members.access_grant_sources(kind,id,version,state,beneficiary_kind,beneficiary_id,profile_capacity,legacy_entitlement_version,updated_at) values('purchase',${otherId},1,'confirmed','profile',${f.profileId},null,0,now())`
          })(),
        ),
      ).toMatchObject({ code: '23514' })
    })
    test('fonte V1 desatualizada não oferece vaga nem admite outro perfil', async () => {
      const f = await fixture()
      await f.repo.migrate(f.input)
      await database.connection.db
        .update(entitlements)
        .set({ version: 1, status: 'revoked', revokedAt: f.now })
        .where(eq(entitlements.id, f.id))
      expect(
        await failure(
          f.rights.allocate(
            {
              operationId: randomUUID(),
              allocationId: randomUUID(),
              source: { kind: 'legacy', id: f.id, version: 1 },
              profileId: randomUUID(),
            },
            f.now,
          ),
        ),
      ).toBeInstanceOf(Error)
      expect(
        await failure(
          new DrizzleFamilyProfileSourcesReader(database.connection.db).list(
            f.familyId,
            f.now,
            () => {},
            { cursor: null, limit: 20 },
          ),
        ),
      ).toBeInstanceOf(Error)
    })
    test('UUID igual entre adulto e criança conserva família e licença dos irmãos no SQL', async () => {
      const f = await fixture(),
        sibling = randomUUID(),
        profileIds = [f.accountId, sibling]
      expect(
        await f.repo.migrate({
          ...f.input,
          command: { ...f.input.command, profileIds },
          records: profileIds.map((profileId) => ({ ...f.bridge, profileId })),
        }),
      ).toMatchObject({ state: 'migrated' })
      const [source] = await database.connection.db
        .select()
        .from(accessGrantSources)
        .where(eq(accessGrantSources.id, f.id))
      expect(source).toMatchObject({
        beneficiaryKind: 'family',
        beneficiaryId: f.familyId,
        profileCapacity: 2,
      })
      const allocations = await database.connection.db
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, f.id))
      expect(allocations.map((row) => row.profileId).sort()).toEqual([...profileIds].sort())
    })
    test('origens legadas diferentes na mesma família atual não ampliam a matrícula V1', async () => {
      const f = await fixture(),
        sibling = randomUUID()
      expect(
        await f.repo.migrate({
          ...f.input,
          command: { ...f.input.command, profileIds: [f.profileId, sibling] },
          records: [
            f.bridge,
            { ...f.bridge, profileId: sibling, legacyAccountUserId: randomUUID() },
          ],
        }),
      ).toEqual({ state: 'needs_review', reason: 'mixed_legacy_origin' })
      expect(
        await database.connection.db
          .select()
          .from(accessGrantSources)
          .where(eq(accessGrantSources.id, f.id)),
      ).toHaveLength(0)
    })
    test('revogação V1 desconhecida retém candidato e emissão tardia de continuidade', async () => {
      const f = await continuityFixture()
      await database.connection.db
        .update(entitlements)
        .set({ version: 1, status: 'revoked', revokedAt: new Date(f.now.getTime() + 1000) })
        .where(eq(entitlements.id, f.id))
      expect(
        (await f.operations.continuityCandidates(f.afterExpiry, 100)).filter(
          (item) => item.workStartId === f.workStartId,
        ),
      ).toHaveLength(0)
      expect(await failure(f.operations.issueContinuity(f.input, f.afterExpiry))).toBeInstanceOf(
        Error,
      )
      expect(
        await database.connection.db
          .select()
          .from(accessGrantSources)
          .where(eq(accessGrantSources.id, f.input.receiptId)),
      ).toHaveLength(0)
    })
    test('continuidade emitida não permite uso quando sua origem V1 fica desconhecida', async () => {
      const f = await continuityFixture(),
        selection = { profileId: f.profileId, resource: f.work, action: 'continue' as const }
      await f.operations.issueContinuity(f.input, f.afterExpiry)
      expect(
        licenseCoverage(selection, await f.rights.evidence(selection), f.afterExpiry).state,
      ).toBe('covered')
      await database.connection.db
        .update(entitlements)
        .set({ version: 1, status: 'revoked', revokedAt: new Date(f.now.getTime() + 1000) })
        .where(eq(entitlements.id, f.id))
      expect(
        licenseCoverage(selection, await f.rights.evidence(selection), f.afterExpiry).state,
      ).toBe('unavailable')
    })
    test.each([
      'admin',
      'subscription',
    ] as const)('revogação real V1 (%s) não inventa causa nem data de encerramento', async (origin) => {
      const f = await fixture(),
        subscriptionId = randomUUID()
      if (origin === 'subscription')
        await database.connection.db
          .update(entitlements)
          .set({ subscriptionId })
          .where(eq(entitlements.id, f.id))
      await f.repo.migrate(f.input)
      const revokedAt = new Date(f.now.getTime() + 1000),
        reviewedAt = new Date(f.now.getTime() + 3 * 86_400_000)
      const repository = new DrizzleEntitlementRepository(database.connection.db)
      if (origin === 'admin')
        await new ManageEntitlementService(repository, () => revokedAt).execute({
          id: f.id,
          action: 'revoke',
        })
      else
        await new RevokeEntitlementService({
          entitlements: repository,
          clock: () => revokedAt,
        }).cancel(subscriptionId)
      const result = await new DrizzleLegacyEntitlementMigrationRepository(
        database.connection.db,
        () => reviewedAt,
      ).migrate({
        ...f.input,
        authorization: {
          ...f.input.authorization,
          checkedAt: reviewedAt.toISOString(),
          validUntil: new Date(reviewedAt.getTime() + 2000).toISOString(),
        },
        command: { ...f.input.command, operationId: randomUUID(), expectedEntitlementVersion: 1 },
      })
      expect(result).toEqual({ state: 'needs_review', reason: 'revocation_cause_unresolved' })
      const [row] = await database.connection.db
        .select()
        .from(entitlements)
        .where(eq(entitlements.id, f.id))
      expect(row?.revokedAt).toEqual(revokedAt)
      const [source] = await database.connection.db
        .select()
        .from(accessGrantSources)
        .where(eq(accessGrantSources.id, f.id))
      expect(source).toMatchObject({ version: 1, legacyEntitlementVersion: 0, updatedAt: f.now })
      expect(
        await database.connection.db
          .select()
          .from(accessSourceEndings)
          .where(eq(accessSourceEndings.sourceId, f.id)),
      ).toHaveLength(0)
      expect(
        licenseCoverage(f.selection, await f.rights.evidence(f.selection), reviewedAt).state,
      ).toBe('unavailable')
    })
  },
)
