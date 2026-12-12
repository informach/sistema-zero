/** Actual Auth DOB writer/facts/outbox -> private HTTP adapter -> actual Members ledger/inbox/CAS.
 * Only transport is in-process; no synthetic Auth fact frames and no external payment charge. */
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { GrantSource, AccessGrant, ResourceRef } from '@sistemazero/core/access-rights'
import {
  FAMILY_DEPENDENCY_CHANGES_ACK_PATH,
  FamilyDependencyChangesAckRequestSchema,
  FAMILY_DEPENDENCY_CHANGES_LEASE_MS,
} from '@sistemazero/core/family-continuity'
import { eq, inArray } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { familyShowcaseAuthFixture } from '../../../auth/tests/support/family-showcase-v2-fixture'
import { silentLogger } from '../../../auth/tests/fakes/in-memory'
import { DrizzleFamilyDependencyFactsRepository } from '../../../auth/src/infrastructure/persistence/drizzle/family-dependency-facts.repository'
import { DrizzleFamilyDependencyChangesRepository } from '../../../auth/src/infrastructure/persistence/drizzle/family-dependency-changes.repository'
import { persistProfileDetails } from '../../../auth/src/infrastructure/persistence/drizzle/profile-details-state'
import {
  profiles as authProfiles,
  familyDependencyChanges,
} from '../../../auth/src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../../auth/src/interfaces/http/error-handler'
import { familyDependencyFactsRoutes } from '../../../auth/src/interfaces/http/routes/family-dependency-facts.routes'
import { familyDependencyChangesRoutes } from '../../../auth/src/interfaces/http/routes/family-dependency-changes.routes'
import { AllocateAccessProfileService } from '../../src/application/access-rights/allocate-access-profile.service'
import { CurrentFamilyDependencyService } from '../../src/application/access-rights/current-family-dependency.service'
import { FamilyDependencyReconciliationService } from '../../src/application/access-rights/family-dependency-reconciliation.service'
import { FamilyDependencyAdmission } from '../../src/application/profile-admission/family-dependency-admission'
import { licenseCoverage } from '../../src/domain/access-rights/access-decision'
import type { AccessSelection } from '../../src/domain/access-rights/access-facts'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'
import { createFamilyDependencyFactsHttpGateway } from '../../src/infrastructure/gateways/family-dependency-facts-http.gateway'
import { createFamilyDependencyChangesHttpGateway } from '../../src/infrastructure/gateways/family-dependency-changes-http.gateway'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleFamilyDependencySourceReader } from '../../src/infrastructure/persistence/drizzle/family-dependency-source.reader'
import { DrizzleFamilyDependencyChangesInbox } from '../../src/infrastructure/persistence/drizzle/family-dependency-changes.inbox'
import { DrizzleFamilyDependencyReconciliationRepository } from '../../src/infrastructure/persistence/drizzle/family-dependency-reconciliation.repository'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  familyDependencyDirtyProfiles,
  profileAllocations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl } from './access-rights-database'
import { migrateMembersTestDatabase } from './members-test-migrations'

describe.skipIf(!accessRightsDatabaseUrl)(
  'Auth real e Members real: corte financeiro e fila durável',
  () => {
    let auth: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
    let members: ReturnType<typeof createDbConnection>
    let now = Date.now(),
      loseAck = false
    const clock = () => new Date(now)
    const errors: string[] = [],
      ackWitness: boolean[] = [],
      idleTransactions: number[] = []
    const token = 'token-sintetico-integracao-financeira'
    let fetchImpl: (url: URL, init: RequestInit) => Promise<Response>
    const db = () => members.db
    const options = () => ({
      baseUrl: 'https://auth.integration.invalid',
      internalToken: token,
      clock,
      fetchImpl,
    })
    const dependency = () =>
      new FamilyDependencyAdmission({
        sources: new DrizzleFamilyDependencySourceReader(db()),
        facts: createFamilyDependencyFactsHttpGateway(options()),
        clock,
      })
    const rights = () =>
      new DrizzleAccessRightsRepository(db(), {
        reader: new CurrentFamilyDependencyService({
          facts: createFamilyDependencyFactsHttpGateway(options()),
          clock,
        }),
        clock,
      })
    const worker = () =>
      new FamilyDependencyReconciliationService({
        dependency: dependency(),
        repository: new DrizzleFamilyDependencyReconciliationRepository(db()),
        changes: createFamilyDependencyChangesHttpGateway(options()),
        inbox: new DrizzleFamilyDependencyChangesInbox(db()),
        clock,
        logger: { error: (message) => errors.push(message), info: () => {} },
      })
    const change = (profileId: string, birthDate: string) =>
      auth.connection.db.transaction(async (tx) => {
        const [row] = await tx
          .select()
          .from(authProfiles)
          .where(eq(authProfiles.id, profileId))
          .for('update')
        if (!row) throw new Error('Expected real Auth profile')
        return persistProfileDetails(tx, row, {
          changes: { birthDate },
          voiceActor: null,
          now: clock(),
        })
      })
    const allocation = async (id: string) =>
      (await db().select().from(profileAllocations).where(eq(profileAllocations.id, id)))[0]

    beforeAll(async () => {
      if (!accessRightsDatabaseUrl) throw new Error('URL ausente.')
      auth = await familyShowcaseAuthFixture(accessRightsDatabaseUrl)
      members = createDbConnection(auth.url, { max: 5 })
      await migrateMembersTestDatabase(members)
      const app = new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const result = buildErrorResponse({ code, error, logger: silentLogger })
          set.status = result.status
          return result.body
        })
        .use(
          familyDependencyFactsRoutes({
            reader: new DrizzleFamilyDependencyFactsRepository(auth.connection.db, clock),
            internalToken: token,
          }),
        )
        .use(
          familyDependencyChangesRoutes({
            changes: new DrizzleFamilyDependencyChangesRepository(auth.connection.db, clock),
            internalToken: token,
          }),
        )
      fetchImpl = async (url, init) => {
        const rows = await members.sql<
          { count: number }[]
        >`select count(*)::int as count from pg_stat_activity where datname=current_database() and state='idle in transaction' and pid<>pg_backend_pid()`
        idleTransactions.push(rows[0]?.count ?? -1)
        if (url.pathname === FAMILY_DEPENDENCY_CHANGES_ACK_PATH) {
          if (typeof init.body !== 'string') throw new Error('Expected private JSON request')
          const request = FamilyDependencyChangesAckRequestSchema.parse(JSON.parse(init.body))
          const stored = await db()
            .select()
            .from(familyDependencyDirtyProfiles)
            .where(
              inArray(
                familyDependencyDirtyProfiles.profileId,
                request.records.map((record) => record.profileId),
              ),
            )
          ackWitness.push(
            request.records.every((record) =>
              stored.some(
                (row) =>
                  row.profileId === record.profileId &&
                  row.profileAgeVersion >= record.profileAgeVersion,
              ),
            ),
          )
          if (loseAck) {
            loseAck = false
            return Response.json({ unavailable: true }, { status: 503 })
          }
        }
        return app.handle(new Request(url, init))
      }
    }, 90_000)
    beforeEach(async () => {
      now = Date.now()
      loseAck = false
      errors.length = 0
      ackWitness.length = 0
      idleTransactions.length = 0
      await auth.connection.db.delete(familyDependencyChanges)
      await db().delete(familyDependencyDirtyProfiles)
    })
    afterAll(async () => {
      await members?.close()
      await auth?.close()
    })

    async function seed() {
      const profile = await auth.guarded((await auth.account()).id)
      now = Date.now()
      await change(profile.id, '2006-01-01')
      const [row] = await auth.connection.db
        .select()
        .from(authProfiles)
        .where(eq(authProfiles.id, profile.id))
      if (!row?.familyId) throw new Error('Expected real family custody')
      const source: GrantSource = { kind: 'purchase', id: randomUUID(), version: 1 }
      const beneficiary: AccessGrant['beneficiary'] = { kind: 'family', familyId: row.familyId }
      const resource: ResourceRef = { kind: 'digital_catalog', audience: 'family' }
      await rights().applySource(
        {
          operationId: randomUUID(),
          expectedVersion: 0,
          source,
          beneficiary,
          profileCapacity: 1,
          state: 'confirmed',
          grants: [
            {
              id: randomUUID(),
              source,
              beneficiary,
              resource,
              actions: ['read', 'start', 'edit', 'export'],
              startsAt: clock().toISOString(),
              endsAt: null,
              policyVersion: PURCHASE_FULFILLMENT_POLICY,
              status: 'active',
            },
          ],
        },
        clock(),
      )
      const allocationId = randomUUID()
      await new AllocateAccessProfileService({
        rights: rights(),
        dependency: dependency(),
      }).allocate({ operationId: randomUUID(), allocationId, source, profileId: profile.id })
      const selection: AccessSelection = { profileId: profile.id, resource, action: 'read' }
      return { profileId: profile.id, allocationId, source, resource, selection }
    }

    test('fato Auth real cobre legadoNULL, corrige corte antes do worker e encerra só a vaga sem trocar o perfil', async () => {
      const f = await seed()
      await db()
        .update(profileAllocations)
        .set({ familyDependentUntil: null, familyDependencyAgeVersion: null })
        .where(eq(profileAllocations.id, f.allocationId))
      expect(
        licenseCoverage(f.selection, await rights().evidence(f.selection), clock()).state,
      ).toBe('covered')
      await change(f.profileId, '1998-01-01')
      expect(
        licenseCoverage(f.selection, await rights().evidence(f.selection), clock()).state,
      ).toBe('expired')
      expect((await allocation(f.allocationId))?.state).toBe('active')
      expect(await worker().runCycle()).toBe(1)
      expect(await allocation(f.allocationId)).toMatchObject({
        profileId: f.profileId,
        state: 'ended',
        familyDependencyAgeVersion: 3,
        familyDependencyProcessedHintVersion: 3,
      })
      expect(
        (
          await auth.connection.db
            .select()
            .from(authProfiles)
            .where(eq(authProfiles.id, f.profileId))
        )[0]?.id,
      ).toBe(f.profileId)
      expect(await db().select().from(familyDependencyDirtyProfiles)).toEqual([])
      expect(await auth.connection.db.select().from(familyDependencyChanges)).toEqual([])
      expect(ackWitness.length).toBeGreaterThan(0)
      expect(ackWitness.every(Boolean)).toBe(true)
      expect(idleTransactions.every((count) => count === 0)).toBe(true)
      expect(errors).toEqual([])
    })

    test('falha de ACK depois do commit não perde a dica nem duplica alocação na recuperação da lease', async () => {
      const f = await seed()
      await change(f.profileId, '2005-01-01')
      loseAck = true
      expect(await worker().runCycle()).toBe(0)
      const before = await allocation(f.allocationId)
      expect(before).toMatchObject({
        state: 'active',
        version: 2,
        familyDependencyAgeVersion: 3,
        familyDependencyProcessedHintVersion: 3,
      })
      expect(ackWitness).toEqual([true])
      expect(errors).toEqual(['family_dependency.changes_failed'])
      expect(
        (
          await auth.connection.db
            .select()
            .from(familyDependencyChanges)
            .where(eq(familyDependencyChanges.profileId, f.profileId))
        )[0]?.claimId,
      ).toBeTruthy()
      expect(await db().select().from(familyDependencyDirtyProfiles)).toEqual([])
      now += FAMILY_DEPENDENCY_CHANGES_LEASE_MS
      expect(await worker().runCycle()).toBe(0)
      expect(await allocation(f.allocationId)).toEqual(before)
      expect(await auth.connection.db.select().from(familyDependencyChanges)).toEqual([])
      expect(await db().select().from(familyDependencyDirtyProfiles)).toEqual([])
      expect(ackWitness).toEqual([true, true])
      expect(idleTransactions.every((count) => count === 0)).toBe(true)
    })
  },
)
