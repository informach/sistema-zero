/** SQL real; as primeiras provas não fornecem fatos Auth e devem recusar só a nova base. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { GrantSource } from '@sistemazero/core/access-rights'
import { eq } from 'drizzle-orm'
import { FamilyDependencyUnavailableError } from '../../src/domain/access-rights/family-dependency.errors'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import {
  accessRightsOperations,
  profileAllocations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const clock = () => new Date('2026-12-10T12:00:00.000Z')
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
      return { rights, source }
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
        await fixture.rights.allocate(
          {
            operationId: randomUUID(),
            allocationId,
            source: fixture.source,
            profileId: randomUUID(),
          },
          clock(),
        )
        const [row] = await db()
          .select()
          .from(profileAllocations)
          .where(eq(profileAllocations.id, allocationId))
        expect(row?.state).toBe('active')
        expect(row?.familyDependentUntil).toBeNull()
        expect(row?.familyDependencyAgeVersion).toBeNull()
      }
    })
  },
)
