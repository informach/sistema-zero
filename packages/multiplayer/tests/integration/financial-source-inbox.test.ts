import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import type { PurchaseFulfillmentSnapshot } from '@sistemazero/core/commerce'
import type { PublicationBinding } from '@sistemazero/core/multiplayer'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { PurgeUserDataService } from '../../../members/src/application/admin/purge-user-data/purge-user-data.service'
import { GrantEntitlementService } from '../../../members/src/application/grant-entitlement/grant-entitlement.service'
import { ManageEntitlementService } from '../../../members/src/application/manage-entitlement/manage-entitlement.service'
import {
  financialCoverageAt,
  normalizeFinancialCoverage,
} from '../../../members/src/domain/entitlement/financial-coverage'
import { capturePurchaseContract } from '../../../members/src/domain/entitlement/purchase-contract'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAdminUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { DrizzleFinancialSourceUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/financial-source.transaction'
import { DrizzleGrantEntitlementUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/grant-entitlement.transaction'
import { DrizzlePurchaseContractRepository } from '../../../members/src/infrastructure/persistence/drizzle/purchase-contract.repository'
import { DrizzleUserDataPurgeRepository } from '../../../members/src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { buildErrorResponse } from '../../../members/src/interfaces/http/error-handler'
import { sql } from '../../../members/tests/drizzle-operators'
import { silentLogger } from '../../../members/tests/fakes/in-memory'
import { PaymentAggregate } from '../../../payments/src/domain/payment/payment.aggregate'
import { IdempotencyKey } from '../../../payments/src/domain/value-objects/idempotency-key'
import { Money } from '../../../payments/src/domain/value-objects/money'
import { PaymentMethod } from '../../../payments/src/domain/value-objects/payment-method'
import { createDbConnection as createPaymentsConnection } from '../../../payments/src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceJournal } from '../../../payments/src/infrastructure/persistence/drizzle/financial-source-journal'
import { DrizzlePaymentRepository } from '../../../payments/src/infrastructure/persistence/drizzle/payment.repository'
import { migrate } from '../../../payments/tests/drizzle-migrator'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

async function applicationRejection(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    if (error instanceof Error) return error
    throw error
  }
  throw new Error('A aplicação aceitou uma operação que deveria recusar.')
}

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>,
  other: ReturnType<typeof createDbConnection>,
  moneyConnection: ReturnType<typeof createPaymentsConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    const url = assertDisposableEnvironment(process.env).databaseUrl
    connection = createDbConnection(url, { max: 3 })
    other = createDbConnection(url, { max: 2 })
    moneyConnection = createPaymentsConnection(url, { max: 2 })
    await migrate(moneyConnection.db, {
      migrationsFolder: resolve(
        import.meta.dir,
        '../../../payments/src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
  } catch (error) {
    await Promise.all([connection?.close(), other?.close(), moneyConnection?.close()])
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await Promise.all([connection?.close(), other?.close(), moneyConnection?.close()])
  } finally {
    await rig?.dispose()
  }
})

async function fixture(
  options: { accountId?: string; fulfillment?: PurchaseFulfillmentSnapshot; paidAt?: Date } = {},
) {
  const consumerId = 'actual-payments-owner',
    accountId = options.accountId ?? randomUUID(),
    paidAt = options.paidAt ?? new Date('2026-11-29T10:00:00.000Z')
  const payment = PaymentAggregate.create({
    consumerId,
    amount: Money.fromCents(9700),
    method: PaymentMethod.pix(),
    idempotencyKey: IdempotencyKey.create(randomUUID()),
    metadata: { purchaseContractId: randomUUID(), purchaseContractHash: 'a'.repeat(64) },
  })
  const payments = new DrizzlePaymentRepository(moneyConnection.db),
    journal = new DrizzleFinancialSourceJournal(moneyConnection.db)
  await payments.save(payment)
  const source = { kind: 'payment' as const, id: payment.id }
  const pending = await journal.observe(source, consumerId)
  const stored = await payments.findById(payment.id)
  if (!stored) throw new Error('Controlled payment missing')
  stored.markPaid(paidAt)
  await payments.save(stored)
  const current = await journal.observe(source, consumerId)
  const observation = await journal.resolveCurrent(current.reference, consumerId)
  let now = Date.parse(observation.observedAt) + 100
  const fulfillment: PurchaseFulfillmentSnapshot = options.fulfillment ?? {
    version: 1,
    offerId: randomUUID(),
    offerSlug: `source-${randomUUID()}`,
    advertisedAccessDays: null,
    items: [0, 1].map((index) => ({
      productId: randomUUID(),
      sku: `studio-${index}`,
      name: 'Estúdio de teste',
      kind: 'tool',
      isPrimary: index === 0,
      fulfillment: {
        accessType: 'course',
        courseRef: `studio-${index}`,
        studioHosting: { version: 1, singlePlayer: true, multiplayer: false },
      },
    })),
  }
  const accessPolicy = { mode: 'fixed' as const, durationValue: 6, durationUnit: 'months' as const }
  const contract = capturePurchaseContract({
    accountId,
    source,
    fulfillment,
    accessPolicy,
    termsVersion: 'financial-inbox-test-v1',
    billingIntervalMonths: null,
    purchasedAt: paidAt,
  })
  const grant = new GrantEntitlementService({
    catalog: {
      async resolveOfferEntitlements() {
        throw new Error('No catalog RPC inside source transaction')
      },
    },
    entitlements: new DrizzleEntitlementRepository(connection.db),
    purchaseContracts: new DrizzlePurchaseContractRepository(connection.db),
    unitOfWork: new DrizzleGrantEntitlementUnitOfWork(connection.db),
    graceDays: 0,
    newId: randomUUID,
  })
  const prepared = await grant.prepare({
    userId: accountId,
    paymentId: payment.id,
    offerRef: fulfillment.offerSlug,
    grantedAt: paidAt,
    purchaseFulfillment: fulfillment,
    purchaseTermsVersion: contract.proposal.termsVersion,
    accessPolicy,
  })
  const input = {
    accountId,
    expectedConsumerId: consumerId,
    requested: current.reference,
    observation,
    contractHash: contract.contractHash,
  }
  const unit = new DrizzleFinancialSourceUnitOfWork(connection.db, () => new Date(now))
  return {
    accountId,
    source,
    payments,
    journal,
    pending,
    input,
    prepared,
    fulfillment,
    contract,
    grant,
    unit,
    setClock: (value: number) => {
      now = value
    },
    clock: () => new Date(now),
  }
}

test('actual financial snapshot, head, receipt and prepared grant commit together; fresh replay keeps the version', async () => {
  const f = await fixture()
  const first = await f.unit.run(f.input, (scope) => f.prepared.apply(scope))
  expect(first.outcome).toBe('applied')
  expect(first.value?.granted).toBe(2)
  const replay = await f.unit.run(f.input, (scope) => f.prepared.apply(scope))
  expect(replay.outcome).toBe('refreshed')
  expect(replay.value?.granted).toBe(0)
  const [head] = await rig.db
    .sql`select source_version,account_id,snapshot from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  expect(Number(head?.source_version)).toBe(f.input.observation.reference.sourceVersion)
  expect(head?.account_id).toBe(f.accountId)
  expect(head?.snapshot.facts.captures[0].state).toBe('PAID')
  expect(
    await rig.db
      .sql`select event_id from members.hosting_inbox where event_id=${f.input.observation.reference.eventId}`,
  ).toHaveLength(1)
  const fresh = await f.journal.resolveCurrent(f.input.requested, f.input.expectedConsumerId)
  f.setClock(Date.parse(fresh.observedAt) + 100)
  expect(
    (await f.unit.run({ ...f.input, observation: fresh }, (scope) => f.prepared.apply(scope)))
      .outcome,
  ).toBe('refreshed')
  const [refreshed] = await rig.db
    .sql`select source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  expect(new Date(refreshed?.source_observed_at).toISOString()).toBe(fresh.observedAt)
})

test('an empty accepted source retains its version before the actual paid grant arrives', async () => {
  const f = await fixture()
  const observation = { version: 1 as const, ...f.pending }
  const accepted = await f.unit.run(
    { ...f.input, requested: f.pending.reference, observation },
    async (scope) => {
      await scope.contracts.capture(f.contract.proposal)
    },
  )
  expect(accepted.outcome).toBe('applied')
  expect(
    await rig.db.sql`select id from members.entitlements where user_id=${f.accountId}`,
  ).toHaveLength(0)
  const [head] = await rig.db
    .sql`select source_version,snapshot from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  expect(Number(head?.source_version)).toBe(f.pending.reference.sourceVersion)
  expect(head?.snapshot.facts.captures).toHaveLength(0)
  expect((await f.unit.run(f.input, (scope) => f.prepared.apply(scope))).value?.granted).toBe(2)
})

test('real Payments evidence and a stored stacked purchase anchor produce the original six-month window', async () => {
  const first = await fixture()
  await first.unit.run(first.input, (scope) => first.prepared.apply(scope))
  const second = await fixture({
    accountId: first.accountId,
    fulfillment: { ...first.fulfillment, stackOnActiveSameOffer: true },
  })
  const result = await second.unit.run(second.input, async (scope) => {
    await second.prepared.apply(scope)
    const item = await scope.entitlements.findByIdempotencyKey(
      `payment:${second.source.id}:${second.fulfillment.items[0]!.productId}`,
    )
    if (!item?.snapshot.accessStartsAt) throw new Error('Actual stacked purchase anchor missing')
    return normalizeFinancialCoverage(scope.observation.snapshot, {
      accessPolicy: item.snapshot.accessPolicy,
      oneTimeStartsAt: item.snapshot.accessStartsAt,
    })
  })
  expect(result.value?.windows[0]?.startsAt).toBe('2027-05-29T10:00:00.000Z')
  expect(result.value?.windows[0]?.endsAt).toBe('2027-11-29T10:00:00.000Z')
  if (!result.value) throw new Error('Actual financial coverage missing')
  expect(financialCoverageAt(result.value, second.input.observation.observedAt).current).toBeNull()
  expect(financialCoverageAt(result.value, '2027-05-29T10:00:00.000Z').current?.endsAt).toBe(
    '2027-11-29T10:00:00.000Z',
  )
})

test('grant, financial inbox and hosting projection share one transaction with rollback of the rights epoch and outbox', async () => {
  const f = await fixture()
  const binding: PublicationBinding = {
    publicationId: randomUUID(),
    revision: 'a'.repeat(64),
    accountId: f.accountId,
    profileId: randomUUID(),
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'public', id: null },
  }
  // Normalized manual facts are controlled here. Financial-to-hosting normalization is a separate gate.
  for (const capability of ['single-player', 'multiplayer'])
    await rig.db.sql`
    insert into members.studio_hosting_intervals(id,account_id,profile_id,source_kind,source_id,source_version,
      capability,starts_at,ends_at,status,evidence_hash,created_at)
    values(${randomUUID()},${f.accountId},${binding.profileId},'manual',${randomUUID()},1,${capability},
      '2026-01-01T00:00:00Z','2027-01-01T00:00:00Z','confirmed',${'b'.repeat(64)},now())`
  const rejected = await applicationRejection(
    f.unit.run(f.input, async (scope) => {
      await f.prepared.apply(scope)
      const decisions = await scope.hosting.project(binding)
      expect(decisions.multiplayer.allowed).toBe(true)
      throw new Error('Controlled failure after financial grant and hosting projection')
    }),
  )
  expect(rejected.message).toBe('Controlled failure after financial grant and hosting projection')
  expect(
    await rig.db.sql`select id from members.entitlements where user_id=${f.accountId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select event_id from members.hosting_inbox where event_id=${f.input.observation.reference.eventId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select source_id from members.financial_entitlement_source_heads where source_id=${f.source.id}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select profile_id from members.studio_hosting_projection where profile_id=${binding.profileId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select event_id from members.hosting_outbox where aggregate_id=${binding.profileId}`,
  ).toHaveLength(0)
  const committed = await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    return scope.hosting.project(binding)
  })
  expect(committed.value?.multiplayer.rightsEpoch).toBe(1)
  expect(
    await rig.db
      .sql`select event_id from members.hosting_outbox where aggregate_id=${binding.profileId}`,
  ).toHaveLength(1)
})

test('a financial transaction cannot project another account using its acquired billing lock', async () => {
  const f = await fixture()
  const rejected = await applicationRejection(
    f.unit.run(f.input, async (scope) => {
      await f.prepared.apply(scope)
      return scope.hosting.project({
        publicationId: randomUUID(),
        revision: 'a'.repeat(64),
        accountId: randomUUID(),
        profileId: randomUUID(),
        audience: 'kids',
        ownershipVersion: 1,
        space: { kind: 'public', id: null },
      })
    }),
  )
  expect('code' in rejected ? rejected.code : null).toBe('FINANCIAL_SOURCE_CONFLICT')
  expect(
    await rig.db.sql`select id from members.entitlements where user_id=${f.accountId}`,
  ).toHaveLength(0)
})

test('a prepared grant for a different payment cannot use an accepted source transaction', async () => {
  const f = await fixture()
  await f.unit.run(f.input, (scope) => f.prepared.apply(scope))
  const otherPaymentId = randomUUID()
  const wrong = await f.grant.prepare({
    userId: f.accountId,
    paymentId: otherPaymentId,
    grantedAt: f.contract.proposal.purchasedAt,
    offerRef: f.fulfillment.offerSlug,
    purchaseFulfillment: f.fulfillment,
    purchaseTermsVersion: f.contract.proposal.termsVersion,
    accessPolicy: f.contract.proposal.accessPolicy,
  })
  const rejected = await applicationRejection(f.unit.run(f.input, (scope) => wrong.apply(scope)))
  expect('code' in rejected ? rejected.code : null).toBe('PURCHASE_CONTRACT_CONFLICT')
  expect(
    await rig.db.sql`select id from members.entitlements where source_id=${otherPaymentId}`,
  ).toHaveLength(0)
})

test('failure after grant rolls back the complete Members transaction without changing recorded money', async () => {
  const f = await fixture()
  expect(
    await applicationRejection(
      f.unit.run(f.input, async (scope) => {
        await f.prepared.apply(scope)
        throw new Error('Controlled inbox/projection failure')
      }),
    ),
  ).not.toBeNull()
  expect(
    await rig.db
      .sql`select source_id from members.financial_entitlement_source_heads where source_id=${f.source.id}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select event_id from members.hosting_inbox where event_id=${f.input.observation.reference.eventId}`,
  ).toHaveLength(0)
  expect(
    await rig.db.sql`select id from members.entitlements where user_id=${f.accountId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select source_id from members.purchase_fulfillment_contracts where account_id=${f.accountId}`,
  ).toHaveLength(0)
  expect((await f.payments.findById(f.source.id))?.status).toBe('PAID')
  expect((await f.unit.run(f.input, (scope) => f.prepared.apply(scope))).value?.granted).toBe(2)
})

test('newer refunded source prevents an old paid callback; an unseen pending version is recorded obsolete', async () => {
  const f = await fixture()
  await f.unit.run(f.input, (scope) => f.prepared.apply(scope))
  const payment = await f.payments.findById(f.source.id)
  if (!payment) throw new Error('Controlled payment missing')
  payment.refund({ refundedAt: new Date() })
  await f.payments.save(payment)
  const current = await f.journal.observe(f.source, f.input.expectedConsumerId)
  const observation = await f.journal.resolveCurrent(current.reference, f.input.expectedConsumerId)
  f.setClock(Date.parse(observation.observedAt) + 100)
  await f.unit.run({ ...f.input, requested: current.reference, observation }, async (scope) => {
    // Controlled financial application for the storage test, not the final normalizer.
    for (const item of f.fulfillment.items) {
      const row = await scope.entitlements.findByIdempotencyKey(
        `payment:${f.source.id}:${item.productId}`,
      )
      if (!row) throw new Error('Controlled entitlement missing')
      row.revoke(new Date(observation.snapshot.facts.captures[0]!.refundedAt!))
      expect(await scope.entitlements.update(row)).toBe(true)
    }
  })
  let called = false
  const stale = await f.unit.run(f.input, async () => {
    called = true
  })
  expect(stale.outcome).toBe('obsolete')
  expect(called).toBe(false)
  const pendingObservation = { version: 1 as const, ...f.pending }
  const pending = await f.unit.run(
    { ...f.input, requested: f.pending.reference, observation: pendingObservation },
    async () => {
      called = true
    },
  )
  expect(pending.outcome).toBe('obsolete')
  expect(called).toBe(false)
  const [receipt] = await rig.db
    .sql`select outcome from members.hosting_inbox where event_id=${f.pending.reference.eventId}`
  expect(receipt?.outcome).toBe('obsolete')
  const rows = await rig.db
    .sql`select status from members.entitlements where user_id=${f.accountId}`
  expect(rows.every((row) => row.status === 'revoked')).toBe(true)
})

test('two SQL connections serialize the same source and never duplicate grants or receipts', async () => {
  const f = await fixture()
  const results = await Promise.all([
    f.unit.run(f.input, (scope) => f.prepared.apply(scope)),
    new DrizzleFinancialSourceUnitOfWork(other.db, f.clock).run(f.input, (scope) =>
      f.prepared.apply(scope),
    ),
  ])
  expect(results.map((result) => result.outcome).sort()).toEqual(['applied', 'refreshed'])
  expect(results.map((result) => result.value?.granted).sort()).toEqual([0, 2])
  expect(
    await rig.db
      .sql`select event_id from members.hosting_inbox where event_id=${f.input.observation.reference.eventId}`,
  ).toHaveLength(1)
})

test('ownership, definition, evidence hashes and stale proof cannot change an accepted head', async () => {
  const f = await fixture()
  await f.unit.run(f.input, (scope) => f.prepared.apply(scope))
  let called = false
  for (const input of [
    { ...f.input, accountId: randomUUID() },
    { ...f.input, contractHash: 'b'.repeat(64) },
    { ...f.input, expectedConsumerId: 'other-owner' },
    {
      ...f.input,
      observation: {
        ...f.input.observation,
        snapshot: {
          ...f.input.observation.snapshot,
          facts: { ...f.input.observation.snapshot.facts, status: 'FAILED' as const },
        },
      },
    },
  ])
    expect(
      await applicationRejection(
        f.unit.run(input, async () => {
          called = true
        }),
      ),
    ).not.toBeNull()
  expect(called).toBe(false)
  f.setClock(Date.parse(f.input.observation.observedAt) + 15_000)
  expect(
    await applicationRejection(
      f.unit.run(f.input, async () => {
        called = true
      }),
    ),
  ).not.toBeNull()
  expect(called).toBe(false)
})

test('proof expiring during local application rolls back the grant and the financial receipt', async () => {
  const f = await fixture()
  expect(
    await applicationRejection(
      f.unit.run(f.input, async (scope) => {
        await f.prepared.apply(scope)
        f.setClock(Date.parse(f.input.observation.observedAt) + 15_000)
      }),
    ),
  ).not.toBeNull()
  expect(
    await rig.db.sql`select id from members.entitlements where user_id=${f.accountId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select source_id from members.financial_entitlement_source_heads where source_id=${f.source.id}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select event_id from members.hosting_inbox where event_id=${f.input.observation.reference.eventId}`,
  ).toHaveLength(0)
})

test('proof expires while waiting for another connection to release the actual billing lock', async () => {
  const f = await fixture()
  const verified = Promise.withResolvers<void>()
  let called = false,
    now = Date.parse(f.input.observation.observedAt) + 100
  const unit = new DrizzleFinancialSourceUnitOfWork(connection.db, () => {
    verified.resolve()
    return new Date(now)
  })
  let operation: Promise<unknown> | undefined
  await other.sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${`members-account:${f.accountId}`},0))`
    operation = unit.run(f.input, async () => {
      called = true
    })
    await verified.promise
    now = Date.parse(f.input.observation.observedAt) + 15_000
  })
  if (!operation) throw new Error('Controlled financial operation missing')
  const rejected = await applicationRejection(operation)
  expect('code' in rejected ? rejected.code : null).toBe('FINANCIAL_SOURCE_UNAVAILABLE')
  expect(called).toBe(false)
  expect(
    await rig.db
      .sql`select source_id from members.financial_entitlement_source_heads where source_id=${f.source.id}`,
  ).toHaveLength(0)
})

test('caller mutations after the first await cannot replace ownership, contract or verified evidence', async () => {
  const f = await fixture()
  const operation = f.unit.run(f.input, (scope) => {
    expect(Object.isFrozen(scope)).toBe(true)
    expect(scope.observation.snapshot.facts.status).toBe('PAID')
    expect(Object.isFrozen(scope.observation)).toBe(true)
    expect(Object.isFrozen(scope.observation.snapshot.facts.captures[0])).toBe(true)
    const coverage = normalizeFinancialCoverage(scope.observation.snapshot, {
      accessPolicy: f.contract.proposal.accessPolicy,
      oneTimeStartsAt: f.contract.proposal.purchasedAt.toISOString(),
    })
    expect(coverage.windows).toHaveLength(1)
    return f.prepared.apply(scope)
  })
  f.input.accountId = randomUUID()
  f.input.expectedConsumerId = 'changed-owner'
  f.input.contractHash = 'b'.repeat(64)
  f.input.requested.source.id = randomUUID()
  f.input.observation.snapshot.facts.status = 'FAILED'
  expect((await operation).value?.granted).toBe(2)
  const [head] = await rig.db
    .sql`select account_id,contract_hash,snapshot from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  expect(head?.account_id).toBe(f.accountId)
  expect(head?.contract_hash).toBe(f.contract.contractHash)
  expect(head?.snapshot.facts.status).toBe('PAID')
})

test('account deletion is terminal, retains ownership, and acknowledges without invoking grants', async () => {
  const f = await fixture()
  await rig.db
    .sql`insert into members.account_deletion_fences(account_id,created_at) values(${f.accountId},now())`
  let called = false
  const deleted = await f.unit.run(f.input, async () => {
    called = true
  })
  expect(deleted.outcome).toBe('account-deleted')
  expect(called).toBe(false)
  const [head] = await rig.db
    .sql`select deletion_fenced_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  expect(head?.deletion_fenced_at).not.toBeNull()
  await rig.db.sql`delete from members.account_deletion_fences where account_id=${f.accountId}`
  expect(
    (
      await f.unit.run(f.input, async () => {
        called = true
      })
    ).outcome,
  ).toBe('account-deleted')
  expect(called).toBe(false)
  expect(
    await applicationRejection(
      f.unit.run({ ...f.input, accountId: randomUUID() }, async () => {
        called = true
      }),
    ),
  ).not.toBeNull()
  expect(called).toBe(false)
})

test('a deleted account cannot claim a financial source whose purchase contract belongs to another buyer', async () => {
  const f = await fixture()
  await new DrizzleGrantEntitlementUnitOfWork(connection.db).run(f.accountId, (scope) =>
    f.prepared.apply(scope),
  )
  const deletedAccount = randomUUID()
  await rig.db
    .sql`insert into members.account_deletion_fences(account_id,created_at) values(${deletedAccount},now())`
  let called = false
  expect(
    await applicationRejection(
      f.unit.run({ ...f.input, accountId: deletedAccount }, async () => {
        called = true
      }),
    ),
  ).not.toBeNull()
  expect(called).toBe(false)
  expect(
    await rig.db
      .sql`select source_id from members.financial_entitlement_source_heads where source_id=${f.source.id}`,
  ).toHaveLength(0)
})

test('SQL guards preserve ownership, the current head and immutable financial receipts', async () => {
  const f = await fixture()
  await f.unit.run(f.input, (scope) => f.prepared.apply(scope))
  expect(
    await sqlRejection(
      rig.db
        .sql`update members.financial_entitlement_source_heads set account_id=${randomUUID()} where source_id=${f.source.id}`,
    ),
  ).not.toBeNull()
  expect(
    await sqlRejection(
      rig.db
        .sql`update members.financial_entitlement_source_heads set source_version=source_version-1 where source_id=${f.source.id}`,
    ),
  ).not.toBeNull()
  expect(
    await sqlRejection(
      rig.db
        .sql`delete from members.financial_entitlement_source_heads where source_id=${f.source.id}`,
    ),
  ).not.toBeNull()
  expect(
    await sqlRejection(
      rig.db
        .sql`update members.hosting_inbox set payload_hash=${'b'.repeat(64)} where event_id=${f.input.observation.reference.eventId}`,
    ),
  ).not.toBeNull()
  expect(
    await sqlRejection(
      rig.db
        .sql`delete from members.hosting_inbox where event_id=${f.input.observation.reference.eventId}`,
    ),
  ).not.toBeNull()
  expect(
    (
      await sqlRejection(
        rig.db
          .sql`update members.hosting_inbox set source='another-source' where event_id=${f.input.observation.reference.eventId}`,
      )
    ).constraint,
  ).toBe('financial_source_receipt_immutable')
  expect(
    (
      await sqlRejection(
        rig.db
          .sql`update members.hosting_inbox set outcome='obsolete' where event_id=${f.input.observation.reference.eventId}`,
      )
    ).constraint,
  ).toBe('financial_source_receipt_immutable')
  expect(
    (
      await sqlRejection(
        rig.db
          .sql`update members.financial_entitlement_source_heads set source_observed_at=source_observed_at-interval '1 second' where source_id=${f.source.id}`,
      )
    ).constraint,
  ).toBe('financial_source_head_immutable')
  expect(
    (
      await sqlRejection(
        rig.db
          .sql`update members.financial_entitlement_source_heads set snapshot=jsonb_set(snapshot,'{facts,status}','"FAILED"') where source_id=${f.source.id}`,
      )
    ).constraint,
  ).toBe('financial_source_head_immutable')
})

test('the database refuses to commit a financial head with a pending or mismatched receipt', async () => {
  const f = await fixture()
  await f.unit.run(f.input, (scope) => f.prepared.apply(scope))
  for (const outcome of [null, 'applied'] as const) {
    const eventId = randomUUID(),
      sourceVersion = f.input.observation.reference.sourceVersion + 1
    const snapshot = { ...f.input.observation.snapshot, sourceVersion }
    const failure = await sqlRejection(
      rig.db.sql.begin(async (tx) => {
        await tx`insert into members.hosting_inbox(event_id,source,aggregate_id,source_version,payload_hash,received_at,processed_at,outcome)
        values(${eventId},'payments.entitlement-source',${`payment:${f.source.id}`},${sourceVersion},${'b'.repeat(64)},now(),${outcome ? new Date().toISOString() : null},${outcome})`
        await tx`update members.financial_entitlement_source_heads set source_version=${sourceVersion},event_id=${eventId},
        input_hash=${'c'.repeat(64)},snapshot_hash=${'d'.repeat(64)},snapshot=${JSON.stringify(snapshot)}::jsonb where source_id=${f.source.id}`
      }),
    )
    expect(failure.constraint).toBe('financial_source_receipt_missing')
    expect(
      await rig.db.sql`select event_id from members.hosting_inbox where event_id=${eventId}`,
    ).toHaveLength(0)
  }
  const [head] = await rig.db
    .sql`select source_version from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  expect(Number(head?.source_version)).toBe(f.input.observation.reference.sourceVersion)
})

test('an unverified legacy writer cannot extend or reassign an entitlement after its source is fenced', async () => {
  const f = await fixture()
  await f.unit.run(f.input, (scope) => f.prepared.apply(scope))
  const repo = new DrizzleEntitlementRepository(connection.db)
  const item = await repo.findByIdempotencyKey(
    `payment:${f.source.id}:${f.fulfillment.items[0]!.productId}`,
  )
  if (!item) throw new Error('Controlled entitlement missing')
  item.extendTo(new Date('2028-01-01T00:00:00.000Z'), f.clock())
  const denied = await applicationRejection(repo.update(item))
  expect('code' in denied ? denied.code : null).toBe('FINANCIAL_SOURCE_UNAVAILABLE')
  expect(buildErrorResponse({ error: denied, code: 'UNKNOWN', logger: silentLogger }).status).toBe(
    503,
  )
  expect(
    (
      await sqlRejection(
        rig.db
          .sql`update members.entitlements set source_kind='manual',source_id=${randomUUID()},version=version+1 where id=${item.id}`,
      )
    ).constraint,
  ).toBe('financial_entitlement_identity')
  expect((await repo.findById(item.id))?.expiresAt?.toISOString()).toBe('2027-05-29T10:00:00.000Z')
})

test('actual admin authority can update a fenced source, but an unsigned marker without its receipt cannot commit', async () => {
  const f = await fixture()
  await f.unit.run(f.input, (scope) => f.prepared.apply(scope))
  const repo = new DrizzleEntitlementRepository(connection.db)
  const item = await repo.findByIdempotencyKey(
    `payment:${f.source.id}:${f.fulfillment.items[0]!.productId}`,
  )
  if (!item) throw new Error('Controlled entitlement missing')
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, f.clock),
  )
  await admin.execute({
    id: item.id,
    actorId: randomUUID(),
    action: 'extend',
    expiresAt: new Date('2028-01-01T00:00:00.000Z'),
  })
  expect((await repo.findById(item.id))?.expiresAt?.toISOString()).toBe('2028-01-01T00:00:00.000Z')
  const [actualAction] = await rig.db
    .sql`select id from members.entitlement_admin_actions where entitlement_id=${item.id}`
  if (!actualAction) throw new Error('Controlled administrative action missing')
  for (const actionId of [randomUUID(), actualAction.id]) {
    const rejected = await sqlRejection(
      connection.db.transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('members.entitlement_admin_action_id',${actionId},true)`,
        )
        const scoped = new DrizzleEntitlementRepository(tx),
          row = await scoped.findById(item.id)
        if (!row) throw new Error('Controlled entitlement missing')
        row.extendTo(new Date('2029-01-01T00:00:00.000Z'), f.clock())
        await scoped.update(row)
      }),
    )
    expect(rejected.constraint).toBe('financial_admin_receipt_missing')
  }
  expect((await repo.findById(item.id))?.expiresAt?.toISOString()).toBe('2028-01-01T00:00:00.000Z')
})

test('natural expiry needs no fake admin action and fenced deletion retains the financial head', async () => {
  const f = await fixture({ paidAt: new Date(Date.now() - 2 * 366 * 86_400_000) })
  await f.unit.run(f.input, (scope) => f.prepared.apply(scope))
  const repo = new DrizzleEntitlementRepository(connection.db)
  await repo.expireLapsed(new Date(), 100)
  const rows = await repo.listByUserId(f.accountId)
  expect(rows.every((row) => row.status === 'expired')).toBe(true)
  expect(
    await rig.db
      .sql`select id from members.entitlement_admin_actions where owner_id=${f.accountId}`,
  ).toHaveLength(0)
  expect(
    (await sqlRejection(rig.db.sql`delete from members.entitlements where user_id=${f.accountId}`))
      .constraint,
  ).toBe('financial_entitlement_delete_fenced')
  await new PurgeUserDataService(
    new DrizzleUserDataPurgeRepository(connection.db),
    f.clock,
  ).execute({ userId: f.accountId, profileIds: [] })
  expect(await repo.listByUserId(f.accountId)).toHaveLength(0)
  expect(
    await rig.db
      .sql`select source_id from members.purchase_fulfillment_contracts where account_id=${f.accountId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select source_id from members.financial_entitlement_source_heads where source_id=${f.source.id}`,
  ).toHaveLength(1)
  expect(
    (
      await f.unit.run(f.input, async () => {
        throw new Error('Deleted buyer cannot acquire new access')
      })
    ).outcome,
  ).toBe('account-deleted')
})
