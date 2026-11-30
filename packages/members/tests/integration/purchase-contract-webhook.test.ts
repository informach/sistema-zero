import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { PurchaseFulfillmentSnapshot } from '@sistemazero/core/commerce'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { applyMembersHistory } from '../../../multiplayer/tests/helpers/members-history'
import { createMultiplayerRig } from '../../../multiplayer/tests/helpers/rig'
import { GrantEntitlementService } from '../../src/application/grant-entitlement/grant-entitlement.service'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleGrantEntitlementUnitOfWork } from '../../src/infrastructure/persistence/drizzle/grant-entitlement.transaction'
import { DrizzlePurchaseContractRepository } from '../../src/infrastructure/persistence/drizzle/purchase-contract.repository'
import { buildApp, signedWebhookHeaders } from '../helpers'

describe.skipIf(!process.env.MP_TEST_DATABASE_URL)('contrato de compra com SQL descartável', () => {
  let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
    connection: ReturnType<typeof createDbConnection>
  beforeAll(async () => {
    rig = await createMultiplayerRig()
    try {
      await applyMembersHistory(rig.db.sql)
      connection = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, {
        max: 2,
      })
    } catch (error) {
      await rig.dispose()
      throw error
    }
  }, 60_000)
  afterAll(async () => {
    try {
      await connection?.close()
    } finally {
      await rig?.dispose()
    }
  })
  function service() {
    return new GrantEntitlementService({
      catalog: {
        async resolveOfferEntitlements() {
          throw new Error('No live catalog for frozen purchase')
        },
      },
      entitlements: new DrizzleEntitlementRepository(connection.db),
      purchaseContracts: new DrizzlePurchaseContractRepository(connection.db),
      unitOfWork: new DrizzleGrantEntitlementUnitOfWork(connection.db),
      newId: randomUUID,
      graceDays: 0,
    })
  }
  function fixture() {
    const fulfillment: PurchaseFulfillmentSnapshot = {
      version: 1,
      offerId: randomUUID(),
      offerSlug: `test-${randomUUID()}`,
      advertisedAccessDays: null,
      items: [
        {
          productId: randomUUID(),
          sku: 'studio',
          name: 'Estúdio',
          kind: 'tool',
          isPrimary: true,
          fulfillment: {
            accessType: 'community',
            courseRef: 'studio',
            studioHosting: { version: 1, singlePlayer: true, multiplayer: false },
          },
        },
      ],
    }
    const command = {
      userId: randomUUID(),
      offerRef: fulfillment.offerSlug,
      paymentId: randomUUID(),
      grantedAt: new Date('2027-01-01T00:00:00Z'),
      purchaseFulfillment: fulfillment,
      purchaseTermsVersion: 'mp12-test-v1',
      accessPolicy: { mode: 'fixed' as const, durationValue: 6, durationUnit: 'months' as const },
    }
    return { command, fulfillment }
  }
  test('webhook autenticado preserva contrato no DTO e recusa contrato futuro sem concessão', async () => {
    const { command, fulfillment } = fixture()
    const { app } = buildApp({ grant: service() })
    const path = '/members/webhooks/grant'
    const deliver = (body: unknown) => {
      const raw = JSON.stringify(body),
        delivery = randomUUID()
      return app.handle(
        new Request(`http://localhost${path}`, {
          method: 'POST',
          headers: signedWebhookHeaders(path, raw, delivery),
          body: raw,
        }),
      )
    }
    const input = { ...command, grantedAt: undefined, paidAt: command.grantedAt.toISOString() }
    const success = await deliver(input)
    expect(success.status).toBe(200)
    const rows = await rig.db
      .sql`select snapshot from members.entitlements where user_id=${command.userId}`
    expect(rows).toHaveLength(1)
    expect(rows[0]!.snapshot.purchaseContract.termsVersion).toBe(command.purchaseTermsVersion)
    expect(rows[0]!.snapshot.fulfillment.studioHosting.multiplayer).toBe(false)
    expect(
      (
        await deliver({
          ...input,
          paymentId: randomUUID(),
          purchaseFulfillment: { ...fulfillment, version: 2 },
        })
      ).status,
    ).toBe(422)
    expect(
      await rig.db.sql`select id from members.entitlements where user_id=${command.userId}`,
    ).toHaveLength(1)
  })
})
