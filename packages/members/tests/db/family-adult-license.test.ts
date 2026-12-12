/** SQL e fulfillment reais; fatos Auth/financiamento declarados, sem cobrança ou aceite humano real. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import { eq, sql } from 'drizzle-orm'
import { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import {
  CurrentAccountFamilyMembershipSchema,
  familyAdultLicenseCoverage,
} from '../../src/domain/access-rights/family-adult-license'
import { purchaseSourceId } from '../../src/domain/commerce/purchase-delivery'
import { readFamilyAdultSourceEvidenceOn } from '../../src/infrastructure/persistence/drizzle/family-adult-license.reader'
import { DrizzlePurchaseFulfillmentRepository } from '../../src/infrastructure/persistence/drizzle/purchase-fulfillment.repository'
import {
  accessGrantSources,
  entitlements,
  profileAllocations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { purchasedComponentFixture } from '../support/purchased-component.fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'licença digital dos adultos da família no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const db = () => database.connection.db
    let at = Date.parse('2026-12-12T12:00:00.000Z')
    const clock = () => new Date(at),
      accountId = randomUUID(),
      peerId = randomUUID(),
      familyId = randomUUID()
    const resource = { kind: 'free_tool' as const, tool: 'molda' as const }
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 120000)
    afterAll(async () => {
      await database?.close()
    })
    function snapshot(id: string, joined = true) {
      return CurrentAccountFamilyMembershipSchema.parse({
        facts: {
          source: 'auth-family-adult-membership-v1',
          accountId: id,
          memberships: joined
            ? [
                {
                  familyId,
                  familyVersion: 1,
                  membershipVersion: 1,
                  startsAt: '2026-12-01T00:00:00.000Z',
                  endsAt: null,
                },
              ]
            : [],
        },
        window: { checkedAt: clock().toISOString(), validUntil: new Date(at + 2000).toISOString() },
      })
    }
    async function read(id: string, joined = true, lock = false) {
      const scope = snapshot(id, joined)
      return db().transaction(
        async (tx) => {
          const beforeSql = async () => {
            await tx.execute(
              sql`select set_config('statement_timeout','1900ms',true),set_config('lock_timeout','1900ms',true)`,
            )
          }
          const sources = await readFamilyAdultSourceEvidenceOn(
            tx,
            scope,
            resource,
            () => at,
            beforeSql,
            lock,
          )
          return {
            sources,
            coverage: familyAdultLicenseCoverage(
              { accountId: id, resource, action: 'start' },
              scope,
              sources,
              clock(),
            ),
          }
        },
        { isolationLevel: 'repeatable read', accessMode: lock ? 'read write' : 'read only' },
      )
    }
    function command(): ComponentFulfillmentCommand {
      const component = purchasedComponentFixture({
        delivery: {
          kind: 'resource_access',
          profileCapacity: 2,
          actions: ['start', 'continue', 'read', 'export'],
          resources: [{ kind: 'digital_catalog', audience: 'family' }, resource],
        },
      })
      return {
        operationId: randomUUID(),
        orderId: randomUUID(),
        componentId: component.id,
        generation: 1,
        snapshotSha256: 'd'.repeat(64),
        component,
        parentComponent: null,
        beneficiary: { kind: 'family', familyId },
        fundedAt: '2026-12-01T12:05:00.000Z',
        period: { startsAt: '2026-12-01T12:05:00.000Z', endsAt: '2027-01-01T12:05:00.000Z' },
      }
    }
    test('a compra real de Base no banco cobre os dois adultos sem criar vaga infantil ou matrícula legada', async () => {
      const service = new FulfillPurchasedComponentsService({
          purchases: new DrizzlePurchaseFulfillmentRepository(db()),
          clock,
        }),
        purchase = command()
      await service.fulfill(purchase)
      for (const id of [accountId, peerId]) {
        expect((await read(id)).coverage.state).toBe('covered')
        expect((await read(id, true, true)).coverage.state).toBe('covered')
      }
      expect((await read(accountId, false)).coverage.state).toBe('not_covered')
      expect(
        await db()
          .select()
          .from(profileAllocations)
          .where(eq(profileAllocations.beneficiaryId, familyId)),
      ).toEqual([])
      expect(await db().select().from(entitlements)).toEqual([])
      const id = purchaseSourceId(purchase.orderId, purchase.componentId)
      await db()
        .update(accessGrantSources)
        .set({ state: 'revoked', version: 2, updatedAt: clock() })
        .where(eq(accessGrantSources.id, id))
      expect((await read(accountId)).coverage.state).toBe('revoked')
    })
    test('a carência mantém acesso e o período renovado prevalece sobre a carência anterior', async () => {
      const service = new FulfillPurchasedComponentsService({
          purchases: new DrizzlePurchaseFulfillmentRepository(db()),
          clock,
        }),
        purchase = command()
      at = Date.parse('2026-12-12T12:00:00.000Z')
      await service.fulfill(purchase)
      at = Date.parse('2027-01-03T12:00:00.000Z')
      expect((await read(accountId)).coverage.state).toBe('covered')
      await service.fulfill({
        ...purchase,
        operationId: randomUUID(),
        generation: 2,
        fundedAt: '2027-01-01T12:05:00.000Z',
        period: { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' },
      })
      const result = await read(peerId)
      expect(result.coverage.state).toBe('covered')
      const current = result.sources.find(
        (source) => source.source.id === purchaseSourceId(purchase.orderId, purchase.componentId),
      )
      expect(current?.currentPeriods).toHaveLength(1)
      expect(current?.currentPeriods[0]?.startsAt).toBe('2027-01-01T12:05:00.000Z')
    })
  },
)
