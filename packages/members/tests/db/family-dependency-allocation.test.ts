/** SQL real; as primeiras provas não fornecem fatos Auth e devem recusar só a nova base. */
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { GrantSource } from '@sistemazero/core/access-rights'
import type { FamilyDependencyFacts } from '@sistemazero/core/family-continuity'
import { eq, sql } from 'drizzle-orm'
import { AllocateAccessProfileService } from '../../src/application/access-rights/allocate-access-profile.service'
import { ProfileCapacityService } from '../../src/application/kids-journey/profile-capacity.service'
import { FamilyDependencyAdmission } from '../../src/application/profile-admission/family-dependency-admission'
import { FamilyProfileAllocationsService } from '../../src/application/profile-admission/family-profile-allocations.service'
import {
  FamilyDependencyUnavailableError,
  FamilyDependentIneligibleError,
} from '../../src/domain/access-rights/family-dependency.errors'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleFamilyDependencySourceReader } from '../../src/infrastructure/persistence/drizzle/family-dependency-source.reader'
import { DrizzleFamilyProfileAllocationsRepository } from '../../src/infrastructure/persistence/drizzle/family-profile-allocations.repository'
import { DrizzleProfileCapacityRepository } from '../../src/infrastructure/persistence/drizzle/profile-capacity.repository'
import {
  accessRightsOperations,
  profileAllocations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2026-12-10T12:00:00.000Z')
let now = base
const clock = () => new Date(now)
const cutoff = '2027-12-10T03:00:00.000Z'
describe.skipIf(!accessRightsDatabaseUrl)(
  'fatos obrigatórios na alocação da nova base familiar',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const db = () => database.connection.db
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    afterEach(() => {
      now = base
    })

    async function seed(
      kind: GrantSource['kind'] = 'purchase',
      policy = PURCHASE_FULFILLMENT_POLICY,
    ) {
      const rights = new DrizzleAccessRightsRepository(db())
      const source = { kind, id: randomUUID(), version: 1 }
      const beneficiary = { kind: 'family' as const, familyId: randomUUID() }
      await rights.applySource(
        {
          operationId: randomUUID(),
          expectedVersion: 0,
          source,
          state: 'confirmed',
          beneficiary,
          profileCapacity: 1,
          grants: [
            {
              id: randomUUID(),
              source,
              beneficiary,
              resource: { kind: 'digital_catalog', audience: 'family' },
              actions: ['read', 'start'],
              startsAt: clock().toISOString(),
              endsAt: null,
              policyVersion: policy,
              status: 'active',
            },
          ],
        },
        clock(),
      )
      return { rights, source, familyId: beneficiary.familyId }
    }

    // Frames Auth sintéticos identificados; todo o preparo, SQL e ledger são reais.
    function admission(
      fixture: Awaited<ReturnType<typeof seed>>,
      options: {
        unknown?: boolean
        familyId?: string
        until?: (id: string) => string
      } = {},
    ) {
      let calls = 0
      const dependency = new FamilyDependencyAdmission({
        clock,
        sources: new DrizzleFamilyDependencySourceReader(db()),
        facts: {
          async read(request) {
            calls++
            // O RPC não pode acontecer sob a trava comercial da própria fonte.
            const rows = await db().execute<{ available: boolean }>(sql`
            select pg_try_advisory_xact_lock(hashtextextended(${`access-source:${fixture.source.kind}:${fixture.source.id}`},0)) as available`)
            expect(rows[0]?.available).toBe(true)
            const frame: FamilyDependencyFacts = {
              source: 'auth-family-dependency-facts-v1',
              request,
              checkedAt: request.window.checkedAt,
              validUntil: request.window.validUntil,
              records: request.profileIds.map((profileId) =>
                options.unknown
                  ? { state: 'unknown', profileId }
                  : {
                      state: 'known',
                      profileId,
                      familyId: options.familyId ?? fixture.familyId,
                      profileAgeVersion: 7,
                      dependentUntil: options.until?.(profileId) ?? cutoff,
                    },
              ),
            }
            return frame
          },
        },
      })
      return {
        dependency,
        calls: () => calls,
        service: new AllocateAccessProfileService({ rights: fixture.rights, dependency }),
      }
    }

    async function allocation(id: string) {
      const [row] = await db()
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.id, id))
      return row
    }

    test('sem prova Auth a nova vaga não é criada e não deixa recibo parcial', async () => {
      const { rights, source } = await seed()
      const command = {
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source,
        profileId: randomUUID(),
      }
      await expect(rights.allocate(command, clock())).rejects.toBeInstanceOf(
        FamilyDependencyUnavailableError,
      )
      expect(
        await db()
          .select()
          .from(profileAllocations)
          .where(eq(profileAllocations.id, command.allocationId)),
      ).toEqual([])
      expect(
        await db()
          .select()
          .from(accessRightsOperations)
          .where(eq(accessRightsOperations.id, command.operationId)),
      ).toEqual([])
    })

    test('concessão manual e compra histórica conservam a alocação sem prova de dependência', async () => {
      for (const fixture of [await seed('manual'), await seed('purchase', 'family-v1')]) {
        const allocationId = randomUUID()
        const current = admission(fixture)
        await current.service.allocate({
          operationId: randomUUID(),
          allocationId,
          source: fixture.source,
          profileId: randomUUID(),
        })
        const [row] = await db()
          .select()
          .from(profileAllocations)
          .where(eq(profileAllocations.id, allocationId))
        expect(row?.state).toBe('active')
        expect(row?.familyDependentUntil).toBeNull()
        expect(row?.familyDependencyAgeVersion).toBeNull()
        expect(current.calls()).toBe(0)
      }
    })

    test('a aplicação guarda o corte e a versão sem encerrar a linha ativa nem alterar o comando', async () => {
      const fixture = await seed(),
        current = admission(fixture)
      const command = {
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: fixture.source,
        profileId: randomUUID(),
      }
      const before = JSON.stringify(command)
      await current.service.allocate(command)
      expect(await allocation(command.allocationId)).toMatchObject({
        state: 'active',
        endsAt: null,
        familyDependentUntil: new Date(cutoff),
        familyDependencyAgeVersion: 7,
      })
      expect(JSON.stringify(command)).toBe(before)
      expect(current.calls()).toBe(1)
    })

    test('fato desconhecido ou de outra família reverte a vaga e seu recibo', async () => {
      for (const options of [{ unknown: true }, { familyId: randomUUID() }]) {
        const fixture = await seed(),
          current = admission(fixture, options)
        const command = {
          operationId: randomUUID(),
          allocationId: randomUUID(),
          source: fixture.source,
          profileId: randomUUID(),
        }
        await expect(current.service.allocate(command)).rejects.toBeInstanceOf(
          FamilyDependentIneligibleError,
        )
        expect(await allocation(command.allocationId)).toBeUndefined()
        expect(
          await db()
            .select()
            .from(accessRightsOperations)
            .where(eq(accessRightsOperations.id, command.operationId)),
        ).toEqual([])
      }
    })

    test('o corte civil libera capacidade antes do worker e impede readmitir o mesmo titular', async () => {
      const fixture = await seed(),
        first = randomUUID(),
        second = randomUUID()
      const due = new Date(base + 10000).toISOString()
      const current = admission(fixture, { until: (id) => (id === first ? due : cutoff) })
      const command = (profileId: string) => ({
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: fixture.source,
        profileId,
      })
      const a = command(first)
      await current.service.allocate(a)
      now = base + 10000
      const b = command(second)
      await current.service.allocate(b)
      expect((await allocation(a.allocationId))?.state).toBe('active')
      expect((await allocation(b.allocationId))?.state).toBe('active')
      await expect(current.service.allocate(command(first))).rejects.toBeInstanceOf(
        FamilyDependentIneligibleError,
      )
    })

    test('a escolha parental usa a mesma prova privada antes de abrir a transação', async () => {
      const fixture = await seed(),
        current = admission(fixture)
      const actor = { userId: randomUUID(), sessionId: randomUUID() }
      const service = new FamilyProfileAllocationsService({
        clock,
        dependency: current.dependency,
        family: {
          authorize: async (request) => ({
            ...request,
            allowed: true,
            familyVersion: 1,
            checkedAt: clock().toISOString(),
            validUntil: new Date(now + 2000).toISOString(),
          }),
        },
        commerce: {
          selectionScope: async (accountId, familyId, profileIds) => ({
            op: 'selection_scope',
            accountId,
            familyId,
            profileIds,
            allowed: true,
            checkedAt: clock().toISOString(),
            validUntil: new Date(now + 2000).toISOString(),
          }),
        },
        repository: new DrizzleFamilyProfileAllocationsRepository(db()),
      })
      const operationId = randomUUID()
      await service.allocate(actor, fixture.familyId, {
        operationId,
        source: fixture.source,
        profileId: randomUUID(),
      })
      expect(await allocation(operationId)).toMatchObject({
        familyDependentUntil: new Date(cutoff),
        familyDependencyAgeVersion: 7,
      })
    })

    test('a reserva de admissão conserva o corte e repete a mesma alocação', async () => {
      const fixture = await seed(),
        current = admission(fixture)
      const service = new ProfileCapacityService(
        new DrizzleProfileCapacityRepository(db(), clock),
        current.dependency,
      )
      const command = {
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: fixture.source,
        learner: {
          profileId: randomUUID(),
          admission: 'pending' as const,
          custody: { kind: 'family_account' as const, familyId: fixture.familyId },
        },
      }
      const first = await service.reserve(command)
      const again = await service.reserve(command)
      expect(again.allocationId).toBe(first.allocationId)
      expect(await allocation(command.allocationId)).toMatchObject({
        familyDependentUntil: new Date(cutoff),
        familyDependencyAgeVersion: 7,
      })
    })
  },
)
