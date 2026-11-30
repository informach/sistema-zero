import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  captureFinancialSourceSnapshot,
  type FinancialSourceFacts,
} from '@sistemazero/core/commerce'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { capturePurchaseContract } from '../../../members/src/domain/entitlement/purchase-contract'
import {
  type HostingSourceSnapshot,
  HostingSourceUnavailableError,
  prepareHostingSourceSnapshot,
} from '../../../members/src/domain/studio/hosting-source-state'
import { lockBillingAccount } from '../../../members/src/infrastructure/persistence/drizzle/billing-owner-lock'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/financial-source.transaction'
import { readStoredFinancialHostingProofs } from '../../../members/src/infrastructure/persistence/drizzle/hosting-financial-proof.reader'
import { hostingSourceProposal } from '../../../members/tests/fakes/hosting-source'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'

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
    await connection?.close()
    await rig.dispose()
    throw error
  }
}, 60000)
afterAll(async () => {
  try {
    await connection?.close()
  } finally {
    await rig?.dispose()
  }
})

test('financial proof loading enforces the cumulative byte budget before bodies even for empty normalized snapshots', async () => {
  const accountId = randomUUID(),
    consumerId = 'controlled-proof-budget-owner',
    normalized: HostingSourceSnapshot[] = []
  // Controlled protocol-sized facts for a denial/resource test. No provider, Auth buyer or
  // financial normalization success is mocked or claimed; every normalized source is empty.
  for (let sourceIndex = 0; sourceIndex < 5; sourceIndex++) {
    const source = { kind: 'subscription' as const, id: randomUUID() },
      at = new Date().toISOString()
    const captures: FinancialSourceFacts['captures'] = Array.from({ length: 4096 }, (_, index) => ({
      paymentId: randomUUID(),
      providerPaymentId: `${source.id.slice(0, 8)}:${String(index).padStart(4, '0')}:${'p'.repeat(135)}`,
      state: 'PAID',
      amountInCents: '9700',
      currency: 'BRL',
      paidAt: '2026-11-01T00:00:00.000Z',
      refundedAt: null,
      billingPeriod: { startsAt: '2026-11-01T00:00:00.000Z', endsAt: '2026-12-01T00:00:00.000Z' },
      ledgerConfirmed: true,
    }))
    const { snapshot, snapshotHash } = await captureFinancialSourceSnapshot(
        {
          source,
          consumerId,
          status: 'ACTIVE',
          billingIntervalMonths: 1,
          renewalStoppedAt: null,
          purchaseContract: null,
          captures,
        },
        { sourceVersion: 1, capturedAt: at },
      ),
      reference = {
        version: 1 as const,
        eventId: randomUUID(),
        source,
        consumerId,
        sourceVersion: 1,
        snapshotHash,
      },
      observation = { version: 1 as const, reference, snapshot, observedAt: at },
      productId = randomUUID(),
      contract = capturePurchaseContract({
        accountId,
        source,
        fulfillment: {
          version: 1,
          offerId: randomUUID(),
          offerSlug: `proof-budget-${sourceIndex}`,
          advertisedAccessDays: null,
          items: [
            {
              productId,
              sku: 'controlled',
              name: 'Controlled',
              kind: 'tool',
              isPrimary: true,
              fulfillment: {
                accessType: 'course',
                courseRef: 'controlled',
                studioHosting: { version: 1, singlePlayer: false, multiplayer: false },
              },
            },
          ],
        },
        accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
        termsVersion: 'controlled-budget-v1',
        billingIntervalMonths: 1,
        purchasedAt: new Date('2026-11-01T00:00:00.000Z'),
      })
    await new DrizzleFinancialSourceUnitOfWork(connection.db).run(
      {
        accountId,
        contractHash: contract.contractHash,
        expectedConsumerId: consumerId,
        requested: reference,
        observation,
      },
      async (scope) => {
        await scope.contracts.capture(contract.proposal)
      },
    )
    const proposal = hostingSourceProposal()
    proposal.definition.accountId = accountId
    if (proposal.definition.authority.kind !== 'entitlement')
      throw new Error('Controlled entitlement missing')
    const authority = proposal.definition.authority
    authority.ownerId = accountId
    authority.origin = { kind: 'subscription', id: source.id }
    proposal.definition.source = {
      kind: 'subscription',
      id: `${source.id}:entitlement:${authority.entitlementId}`,
    }
    proposal.definition.dependencyKeys = proposal.definition.dependencyKeys.map((entry) =>
      entry.kind === 'payments' ? { ...entry, id: source.id } : entry,
    )
    proposal.dependencies = proposal.definition.dependencyKeys.map((entry) => ({
      ...entry,
      version: entry.kind === 'admin' || entry.kind === 'benefits' ? 0 : 1,
      hash: entry.kind === 'payments' ? snapshotHash : 'b'.repeat(64),
    }))
    proposal.resolution = { status: 'resolved', effectiveAt: at, intervals: [] }
    normalized.push(prepareHostingSourceSnapshot(proposal, null, randomUUID(), at).snapshot)
  }
  const [size] = await rig.db
    .sql`select sum(octet_length(snapshot::text))::int as bytes from members.financial_entitlement_source_heads where account_id=${accountId}`
  expect(size?.bytes).toBeGreaterThan(8 * 1024 * 1024)
  let failure: unknown
  try {
    await connection.db.transaction(async (tx) => {
      await lockBillingAccount(tx, accountId)
      return readStoredFinancialHostingProofs(tx, accountId, normalized)
    })
  } catch (error) {
    failure = error
  }
  expect(failure).toBeInstanceOf(HostingSourceUnavailableError)
}, 60000)
