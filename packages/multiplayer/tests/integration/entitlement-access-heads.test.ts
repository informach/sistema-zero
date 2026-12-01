import { afterAll, beforeAll, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { purchasedOfferFingerprint } from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { GrantEntitlementService } from '../../../members/src/application/grant-entitlement/grant-entitlement.service'
import { PrepareFinancialPurchaseService } from '../../../members/src/application/grant-entitlement/prepare-financial-purchase.service'
import { ReceiveFinancialPurchaseService } from '../../../members/src/application/grant-entitlement/receive-financial-purchase.service'
import { captureEntitlementCoursePolicyDependency } from '../../../members/src/domain/entitlement/course-access-policy'
import { captureEntitlementAccessDefinition } from '../../../members/src/domain/entitlement/entitlement-access-definition'
import {
  assertEntitlementAccessReconciliation,
  captureEntitlementAccessReconciliation,
  inspectEntitlementAccessReconciliation,
} from '../../../members/src/domain/entitlement/entitlement-access-reconciliation'
import {
  EMPTY_ENTITLEMENT_ACCESS_AUDIT_HASH,
  ENTITLEMENT_ACCESS_NORMALIZER,
  EntitlementAccessConflictError,
  type EntitlementAccessProposal,
} from '../../../members/src/domain/entitlement/entitlement-access-state'
import { normalizeEntitlementLicensedCourseCoverage } from '../../../members/src/domain/entitlement/financial-admin-coverage'
import type { FinancialSourceScope } from '../../../members/src/domain/ports/financial-source-transaction.port'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import {
  DrizzleEntitlementAccessReader,
  ENTITLEMENT_ACCESS_READ_LIMIT,
} from '../../../members/src/infrastructure/persistence/drizzle/entitlement-access.reader'
import { DrizzleEntitlementAccessStore } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-access.store'
import { DrizzleEntitlementAccessDefinitionStore } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-access-definition.store'
import {
  entitlementAccessHeads,
  entitlementAccessSnapshots,
} from '../../../members/src/infrastructure/persistence/drizzle/entitlement-access-head-schema'
import { DrizzleFinancialSourceUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/financial-source.transaction'
import { financialEntitlementSourceHeads } from '../../../members/src/infrastructure/persistence/drizzle/financial-source-schema'
import { DrizzleGrantEntitlementUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/grant-entitlement.transaction'
import { DrizzlePurchaseContractRepository } from '../../../members/src/infrastructure/persistence/drizzle/purchase-contract.repository'
import { entitlements } from '../../../members/src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserDataPurgeRepository } from '../../../members/src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { eq, sql } from '../../../members/tests/drizzle-operators'
import { financialPurchaseGrantFixture } from '../../../members/tests/fixtures/financial-purchase-grant'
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

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  members: ReturnType<typeof createDbConnection>,
  other: ReturnType<typeof createDbConnection>,
  money: ReturnType<typeof createPaymentsConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    const url = assertDisposableEnvironment(process.env).databaseUrl
    members = createDbConnection(url, { max: 2 })
    other = createDbConnection(url, { max: 2 })
    money = createPaymentsConnection(url, { max: 2 })
    await migrate(money.db, {
      migrationsFolder: resolve(
        import.meta.dir,
        '../../../payments/src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
  } catch (error) {
    await Promise.all([members?.close(), other?.close(), money?.close()])
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await Promise.all([members?.close(), other?.close(), money?.close()])
  } finally {
    await rig?.dispose()
  }
})
const digest = (value: unknown) => createHash('sha256').update(canonicalJson(value)).digest('hex')
async function rejected(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    return error
  }
  throw new Error('Expected rejection')
}
async function fixture(paidAt = new Date(Date.now() - 100)) {
  const grant = financialPurchaseGrantFixture(),
    consumerId = 'actual-money-owner'
  const payments = new DrizzlePaymentRepository(money.db),
    journal = new DrizzleFinancialSourceJournal(money.db)
  const payment = PaymentAggregate.create({
    consumerId,
    amount: Money.fromCents(9700),
    method: PaymentMethod.pix(),
    idempotencyKey: IdempotencyKey.create(randomUUID()),
    metadata: {
      purchaseContractId: grant.financialPurchase.contractId,
      purchaseContractHash: await purchasedOfferFingerprint(grant.financialPurchase.commercial),
    },
  })
  payment.registerProviderCharge({ providerPaymentId: `native-${randomUUID()}` })
  await payments.save(payment)
  const cash = await payments.findById(payment.id)
  if (!cash) throw new Error('Stored payment missing')
  cash.markPaid(paidAt)
  await payments.save(cash)
  const source = { kind: 'payment' as const, id: cash.id },
    observation = await journal.observe(source, consumerId)
  grant.paymentId = cash.id
  grant.paidAt = paidAt.toISOString()
  grant.financialPurchase.initialPaymentId = cash.id
  grant.financialPurchase.reference = observation.reference
  const clock = () => new Date()
  await new ReceiveFinancialPurchaseService({
    prepare: new PrepareFinancialPurchaseService({
      clock,
      accounts: {
        async isActive(id) {
          return id === grant.userId
        },
      },
      authority: {
        async refresh(input, context) {
          return journal.resolveCurrent(input.reference, context.expectedConsumerId)
        },
      },
    }),
    grants: new GrantEntitlementService({
      catalog: {
        async resolveOfferEntitlements() {
          throw new Error('Mutable catalog is forbidden')
        },
      },
      entitlements: new DrizzleEntitlementRepository(members.db),
      purchaseContracts: new DrizzlePurchaseContractRepository(members.db),
      unitOfWork: new DrizzleGrantEntitlementUnitOfWork(members.db),
      newId: randomUUID,
      graceDays: 0,
    }),
    financial: new DrizzleFinancialSourceUnitOfWork(members.db, clock),
  }).execute(grant, { expectedConsumerId: consumerId })
  const [row] = await members.db
    .select()
    .from(entitlements)
    .where(eq(entitlements.userId, grant.userId))
  const [financial] = await members.db
    .select()
    .from(financialEntitlementSourceHeads)
    .where(eq(financialEntitlementSourceHeads.sourceId, source.id))
  if (!row || !financial) throw new Error('Actual first purchase did not persist its proof')
  const scope = {
    entitlementId: row.id,
    ownerId: row.userId,
    productId: row.productId,
    sourceKind: row.sourceKind,
    sourceId: row.sourceId,
    snapshotHash: digest(row.snapshot),
  }
  const coverage = normalizeEntitlementLicensedCourseCoverage({
    snapshot: financial.snapshot,
    terms: {
      accessPolicy: grant.accessPolicy,
      oneTimeStartsAt: row.snapshot.accessStartsAt ?? row.grantedAt.toISOString(),
    },
    originalPolicy: row.snapshot.courseAccessPolicy,
    scope,
    actions: [],
    asOf: clock().toISOString(),
  })
  if (coverage.licensed.status !== 'resolved')
    throw new Error('Actual paid coverage is not resolved')
  const definition = {
      version: 1,
      status: 'resolved',
      intervals: coverage.licensed.coverage.windows.map(({ startsAt, endsAt }) => ({
        startsAt,
        endsAt,
      })),
    },
    captured = captureEntitlementAccessDefinition(definition)
  const proposal: EntitlementAccessProposal = {
    binding: {
      entitlementId: row.id,
      accountId: row.userId,
      productId: row.productId,
      source,
      snapshotHash: scope.snapshotHash,
      contractHash: financial.contractHash,
    },
    financial: {
      inputHash: financial.inputHash,
      reference: {
        version: 1,
        source,
        eventId: financial.eventId,
        consumerId,
        sourceVersion: financial.sourceVersion,
        snapshotHash: financial.snapshotHash,
      },
    },
    licensed: {
      hash: captured.definitionHash,
      status: 'resolved',
      intervalCount: captured.definition.intervals.length,
    },
    manual: null,
    dependencies: [
      { kind: 'admin', id: row.id, version: 0, hash: EMPTY_ENTITLEMENT_ACCESS_AUDIT_HASH },
      captureEntitlementCoursePolicyDependency(row.id, grant.accessPolicy, row.snapshot),
      { kind: 'normalizer', ...ENTITLEMENT_ACCESS_NORMALIZER },
      {
        kind: 'payments',
        id: `${source.kind}:${source.id}`,
        version: financial.sourceVersion,
        hash: financial.inputHash,
      },
    ],
  }
  const context = { accountId: row.userId, source }
  const write = (
    connection = members,
    next: unknown = proposal,
    defs: readonly unknown[] = [definition],
  ) =>
    connection.db.transaction((tx) =>
      new DrizzleEntitlementAccessStore(tx, context, clock).writeAll([next], defs),
    )
  async function transact<T>(work: (scope: FinancialSourceScope) => Promise<T>) {
    const observed = await journal.observe(source, consumerId),
      observation = await journal.resolveCurrent(observed.reference, consumerId)
    return new DrizzleFinancialSourceUnitOfWork(members.db, clock).run(
      {
        accountId: context.accountId,
        expectedConsumerId: consumerId,
        requested: observation.reference,
        observation,
        contractHash: proposal.binding.contractHash,
      },
      work,
    )
  }
  return {
    grant,
    row,
    financial,
    source,
    payments,
    journal,
    proposal,
    definition,
    captured,
    context,
    clock,
    write,
    transact,
  }
}

async function reconciliation(id: string) {
  const [row] = await rig.db.sql`select members.entitlement_access_reconciliation_state(r) as state,
    state_hash,recorded_at from members.entitlement_access_reconciliations r where entitlement_id=${id}`
  if (!row) throw new Error('Actual physical reconciliation is missing')
  return assertEntitlementAccessReconciliation({
    state: row.state,
    stateHash: row.state_hash,
    recordedAt: new Date(String(row.recorded_at)).toISOString(),
  })
}

async function accessAt(owner: string, id: string, at: string) {
  const [result] = await rig.db.sql`select w.*,
    members.projected_entitlement_access_active(${owner}::uuid,${id}::uuid,${at}::timestamptz) as active
    from members.projected_entitlement_access_window(${owner}::uuid,${id}::uuid,${at}::timestamptz) w`
  if (!result) throw new Error('Access window protocol returned no decision')
  return {
    ...result,
    starts_at: result.starts_at == null ? null : new Date(String(result.starts_at)).toISOString(),
    ends_at: result.ends_at == null ? null : new Date(String(result.ends_at)).toISOString(),
  }
}

test('the projection reader scopes the owner and follows durable current proofs without turning the hosting lease into a course deadline', async () => {
  const f = await fixture(),
    at = new Date(Date.now() + 1000).toISOString(),
    [proof] = await rig.db
      .sql`select * from members.inspect_entitlement_access_projection(${f.row.userId},${f.row.id},${at}::timestamptz)`
  expect(proof).toEqual({
    classification: 'financial',
    licensed_hash: f.proposal.licensed.hash,
    licensed_status: 'resolved',
    licensed_current: true,
    manual_hash: null,
    manual_status: 'none',
    manual_current: true,
    reason: null,
  })
  const [laterProof] = await rig.db
    .sql`select * from members.inspect_entitlement_access_projection(${f.row.userId},${f.row.id},${new Date(Date.now() + 86_400_000).toISOString()}::timestamptz)`
  expect(laterProof).toEqual(proof)
  expect(await accessAt(f.row.userId, f.row.id, at)).toMatchObject({
    status: 'active',
    authority: 'licensed',
    active: true,
    starts_at: f.captured.definition.intervals[0]!.startsAt,
    ends_at: f.captured.definition.intervals[0]!.endsAt,
    reason: null,
  })
  expect(
    await accessAt(f.row.userId, f.row.id, f.captured.definition.intervals[0]!.endsAt!),
  ).toMatchObject({ status: 'inactive', active: false, starts_at: null, ends_at: null })
  for (const [owner, id] of [
    [randomUUID(), f.row.id],
    [f.row.userId, randomUUID()],
  ]) {
    const [missing] = await rig.db
      .sql`select * from members.inspect_entitlement_access_projection(${owner!}::uuid,${id!}::uuid,${at}::timestamptz)`
    expect(missing).toMatchObject({
      classification: 'missing',
      licensed_current: false,
      manual_current: false,
      licensed_hash: null,
      manual_hash: null,
    })
    expect(await accessAt(owner!, id!, at)).toMatchObject({
      classification: 'missing',
      status: 'inactive',
      active: false,
      starts_at: null,
      ends_at: null,
    })
  }
  const before = new Date(
      Date.parse((await reconciliation(f.row.id)).recordedAt) - 1,
    ).toISOString(),
    [futureObservation] = await rig.db
      .sql`select * from members.inspect_entitlement_access_projection(${f.row.userId},${f.row.id},${before}::timestamptz)`,
    [invalidClock] = await rig.db
      .sql`select * from members.inspect_entitlement_access_projection(${f.row.userId},${f.row.id},'infinity'::timestamptz)`
  expect(futureObservation).toMatchObject({
    classification: 'financial',
    licensed_current: false,
    manual_current: false,
    reason: 'access-observation-unavailable',
  })
  expect(invalidClock).toMatchObject({
    classification: 'invalid',
    licensed_current: false,
    manual_current: false,
    reason: 'invalid-access-clock',
  })
})

test('the projection reader never falls back to a physically active receipt through unknown Admin or terminal account state', async () => {
  const f = await fixture(),
    review = reviewInput(f)
  await f.write(members, review.proposal, [review.definition])
  const [unknown] = await rig.db
    .sql`select * from members.inspect_entitlement_access_projection(${f.row.userId},${f.row.id},${new Date(Date.now() + 1000).toISOString()}::timestamptz)`
  expect(unknown).toMatchObject({
    classification: 'financial',
    licensed_current: false,
    manual_current: false,
    reason: 'administrative-proof-unavailable',
  })
  expect(
    await accessAt(f.row.userId, f.row.id, new Date(Date.now() + 1000).toISOString()),
  ).toMatchObject({
    status: 'review',
    active: false,
    starts_at: null,
    ends_at: null,
  })
  await f.write()
  await rig.db
    .sql`insert into members.account_deletion_fences(account_id,created_at) values(${f.row.userId},clock_timestamp())`
  const [terminal] = await rig.db
    .sql`select * from members.inspect_entitlement_access_projection(${f.row.userId},${f.row.id},${new Date().toISOString()}::timestamptz)`
  expect(terminal).toMatchObject({
    classification: 'terminal',
    licensed_current: false,
    manual_current: false,
    reason: 'account-deleted',
  })
  expect(await accessAt(f.row.userId, f.row.id, new Date().toISOString())).toMatchObject({
    classification: 'terminal',
    status: 'inactive',
    active: false,
    starts_at: null,
    ends_at: null,
  })
})

test('bounded access metadata stays scoped, detached and immutable and cannot renew the financial observation', async () => {
  const f = await fixture(),
    foreign = await fixture(),
    missing = randomUUID(),
    reader = new DrizzleEntitlementAccessReader(members.db, f.row.userId.toUpperCase()),
    [before] = await rig.db
      .sql`select source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`,
    ids = [f.row.id.toUpperCase(), foreign.row.id, missing],
    at = new Date(Date.now() + 1000),
    pending = reader.readMetadata(ids, at)
  ids[0] = randomUUID()
  at.setTime(0)
  const result = await pending,
    proof = result.get(f.row.id)
  expect(result.size).toBe(3)
  expect(proof).toMatchObject({
    entitlement_id: f.row.id,
    classification: 'financial',
    licensed_current: true,
    licensed_status: 'resolved',
    manual_status: 'none',
  })
  expect(result.get(foreign.row.id)).toMatchObject({
    classification: 'missing',
    licensed_current: false,
    manual_current: false,
  })
  expect(result.get(missing)).toMatchObject({
    classification: 'missing',
    licensed_current: false,
    manual_current: false,
  })
  if (!proof) throw new Error('Actual owned metadata missing')
  expect(Reflect.set(proof, 'licensed_current', false)).toBe(false)
  const [after] = await rig.db
    .sql`select source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  expect(after).toEqual(before)
})

test('access metadata preflight rejects an oversized set, aliases, invalid identity or clock before returning any proofs', async () => {
  const f = await fixture(),
    reader = new DrizzleEntitlementAccessReader(members.db, f.row.userId)
  for (const [ids, at] of [
    [Array.from({ length: ENTITLEMENT_ACCESS_READ_LIMIT + 1 }, () => randomUUID()), new Date()],
    [[f.row.id, f.row.id.toUpperCase()], new Date()],
    [['not-an-identity'], new Date()],
    [[f.row.id], new Date(NaN)],
    [[f.row.id], new Date(Date.UTC(10000, 0, 1))],
  ] as const)
    expect(await rejected(reader.readMetadata(ids, at))).toMatchObject({
      code: 'ENTITLEMENT_ACCESS_UNAVAILABLE',
    })
  expect(() => new DrizzleEntitlementAccessReader(members.db, 'unknown')).toThrow()
  expect((await reader.readMetadata([], new Date())).size).toBe(0)
})

test('the complete 4096-row metadata budget preserves known missing results and one owned proof without materializing financial snapshots', async () => {
  const f = await fixture(),
    ids = [
      f.row.id,
      ...Array.from({ length: ENTITLEMENT_ACCESS_READ_LIMIT - 1 }, () => randomUUID()),
    ],
    start = performance.now(),
    result = await new DrizzleEntitlementAccessReader(members.db, f.row.userId).readMetadata(
      ids,
      new Date(Date.now() + 1000),
    ),
    elapsed = performance.now() - start
  expect(result.size).toBe(ENTITLEMENT_ACCESS_READ_LIMIT)
  expect(result.get(f.row.id)?.licensed_current).toBe(true)
  expect([...result.values()].filter((p) => p.classification === 'missing')).toHaveLength(
    ENTITLEMENT_ACCESS_READ_LIMIT - 1,
  )
  expect(elapsed).toBeLessThan(5000)
  console.info(
    `access-metadata: ${result.size} requested rows resolved in ${Math.round(elapsed)}ms`,
  )
})

test('SQL physical receipts match the canonical domain codec and a clock-only replay preserves the original observation', async () => {
  const f = await fixture(),
    first = await reconciliation(f.row.id),
    stored = await members.db.transaction((tx) =>
      new DrizzleEntitlementAccessStore(tx, f.context, f.clock).readMany([f.row.id]),
    ),
    head = stored.get(f.row.id)
  expect(first).toEqual(
    captureEntitlementAccessReconciliation(
      { ...f.row, originalSnapshotHash: digest(f.row.snapshot) },
      head,
      first.recordedAt,
    ),
  )
  expect(first.state.access.revision).toBe(1)
  await f.write()
  expect(await reconciliation(f.row.id)).toEqual(first)
  const [constraint] = await rig.db
    .sql`select condeferrable,condeferred from pg_constraint where conname='entitlement_access_reconciliation_head_fk'`
  expect(constraint).toEqual({ condeferrable: true, condeferred: true })
})

test('a former writer cannot change the physical CAS at the same financial version and omit access reconciliation', async () => {
  const f = await fixture(),
    receipt = await reconciliation(f.row.id)
  const failure = await sqlRejection(
    f.transact(async (scope) => {
      const item = (await scope.entitlements.findById(f.row.id))!
      item.extendTo(new Date(f.row.expiresAt!.getTime() + 1000), f.clock())
      expect(await scope.entitlements.update(item)).toBe(true)
    }),
  )
  expect(failure).toMatchObject({
    code: '23514',
    constraint: 'entitlement_access_reconciliation_current',
  })
  const [current] = await members.db
    .select()
    .from(entitlements)
    .where(eq(entitlements.id, f.row.id))
  expect(current?.version).toBe(f.row.version)
  expect(current?.expiresAt).toEqual(f.row.expiresAt)
  expect(await reconciliation(f.row.id)).toEqual(receipt)
})

test('one actual normalization observes the final CAS of multiple writes without adding a business permission revision', async () => {
  const f = await fixture(),
    before = await reconciliation(f.row.id)
  const result = await f.transact(async (scope) => {
    for (const offset of [1000, 2000]) {
      const item = (await scope.entitlements.findById(f.row.id))!
      item.extendTo(new Date(f.row.expiresAt!.getTime() + offset), f.clock())
      expect(await scope.entitlements.update(item)).toBe(true)
    }
    return scope.normalizeRights()
  })
  expect(result.value?.access).toEqual([
    { entitlementId: f.row.id, revision: 1, licensed: 'resolved', manual: 'none' },
  ])
  const after = await reconciliation(f.row.id)
  expect(after.state.entitlementVersion).toBe(before.state.entitlementVersion + 2)
  expect(after.stateHash).not.toBe(before.stateHash)
  expect(after.state.access).toEqual(before.state.access)
  expect(after.state.expiresAt).toBe(new Date(f.row.expiresAt!.getTime() + 2000).toISOString())
  const [history] = await rig.db
    .sql`select count(*)::int as n from members.entitlement_access_snapshots where entitlement_id=${f.row.id}`
  expect(history?.n).toBe(1)
})

test('a proven natural expiration preserves the old receipt and a later unchanged normalization may observe its new physical CAS', async () => {
  const f = await fixture(new Date(Date.now() - 240 * 86_400_000)),
    before = await reconciliation(f.row.id),
    repository = new DrizzleEntitlementRepository(members.db),
    item = (await repository.findById(f.row.id))!
  expect(item.expiresAt!.getTime()).toBeLessThan(Date.now())
  item.expire(f.clock())
  expect(await repository.update(item)).toBe(true)
  const [expired] = await members.db
      .select()
      .from(entitlements)
      .where(eq(entitlements.id, f.row.id)),
    heads = await members.db.transaction((tx) =>
      new DrizzleEntitlementAccessStore(tx, f.context, f.clock).readMany([f.row.id]),
    )
  if (!expired) throw new Error('Actual expired receipt missing')
  expect(await reconciliation(f.row.id)).toEqual(before)
  const [projection] = await rig.db
    .sql`select * from members.inspect_entitlement_access_projection(${f.row.userId},${f.row.id},${new Date().toISOString()}::timestamptz)`
  expect(projection).toMatchObject({
    classification: 'financial',
    licensed_current: true,
    licensed_status: 'resolved',
    manual_current: true,
  })
  expect(await accessAt(f.row.userId, f.row.id, new Date().toISOString())).toMatchObject({
    status: 'inactive',
    active: false,
    starts_at: null,
    ends_at: null,
  })
  expect(
    inspectEntitlementAccessReconciliation(
      before,
      { ...expired, originalSnapshotHash: digest(expired.snapshot) },
      heads.get(f.row.id),
      f.clock().toISOString(),
    ),
  ).toMatchObject({ status: 'matched', via: 'natural-expiration' })
  expect((await f.write())[0]?.outcome).toBe('unchanged')
  const after = await reconciliation(f.row.id)
  expect(after.state.status).toBe('expired')
  expect(after.state.entitlementVersion).toBe(expired.version)
  expect(after.state.access).toEqual(before.state.access)
  expect(after.stateHash).not.toBe(before.stateHash)
})

test('reconciliation cannot be deleted, fabricated, rebound or pointed at an old or missing head', async () => {
  const f = await fixture(),
    before = await reconciliation(f.row.id)
  for (const [field, value, constraint] of [
    ['state_hash', '0'.repeat(64), 'entitlement_access_reconciliation_hash'],
    ['entitlement_version', 1, 'entitlement_access_reconciliation_actual'],
    ['account_id', randomUUID(), 'entitlement_access_reconciliation_actual'],
    ['product_id', randomUUID(), 'entitlement_access_reconciliation_actual'],
    ['source_id', randomUUID(), 'entitlement_access_reconciliation_actual'],
    ['access_revision', 2, 'entitlement_access_reconciliation_actual'],
    ['access_snapshot_hash', '0'.repeat(64), 'entitlement_access_reconciliation_actual'],
  ] as const) {
    expect(
      await sqlRejection(
        rig.db.sql.unsafe(
          `update members.entitlement_access_reconciliations set ${field}=$1 where entitlement_id=$2`,
          [value, f.row.id],
        ),
      ),
    ).toMatchObject({ code: '23514', constraint })
  }
  expect(
    await sqlRejection(
      rig.db
        .sql`delete from members.entitlement_access_reconciliations where entitlement_id=${f.row.id}`,
    ),
  ).toMatchObject({ code: '23514', constraint: 'entitlement_access_reconciliation_retained' })
  expect(await reconciliation(f.row.id)).toEqual(before)
})

test('the deferred current-head reference refuses a valid new business head when its physical receipt is omitted', async () => {
  const f = await fixture(),
    next = reviewInput(f),
    before = await reconciliation(f.row.id)
  let captured:
    | {
        head: typeof entitlementAccessHeads.$inferSelect
        history: typeof entitlementAccessSnapshots.$inferSelect
      }
    | undefined
  await rejected(
    members.db.transaction(async (tx) => {
      await new DrizzleEntitlementAccessStore(tx, f.context, f.clock).writeAll(
        [next.proposal],
        [next.definition],
      )
      const [head] = await tx
          .select()
          .from(entitlementAccessHeads)
          .where(eq(entitlementAccessHeads.entitlementId, f.row.id)),
        [history] = await tx
          .select()
          .from(entitlementAccessSnapshots)
          .where(eq(entitlementAccessSnapshots.eventId, head!.eventId))
      if (!head || !history) throw new Error('Uncommitted actual proof missing')
      captured = { head, history }
      throw new Error('Capture actual next proof and roll it back')
    }),
  )
  if (!captured) throw new Error('Actual proof was not captured')
  const proof = captured,
    failure = await sqlRejection(
      members.db.transaction(async (tx) => {
        await new DrizzleEntitlementAccessDefinitionStore(tx).sealAll([next.definition], f.clock())
        await tx.insert(entitlementAccessSnapshots).values(proof.history)
        await tx
          .update(entitlementAccessHeads)
          .set(proof.head)
          .where(eq(entitlementAccessHeads.entitlementId, f.row.id))
      }),
    )
  expect([
    'entitlement_access_reconciliation_head_fk',
    'entitlement_access_reconciliation_required',
  ]).toContain(failure.constraint ?? '')
  expect(await reconciliation(f.row.id)).toEqual(before)
  const [current] = await members.db
    .select()
    .from(entitlementAccessHeads)
    .where(eq(entitlementAccessHeads.entitlementId, f.row.id))
  expect(current?.revision).toBe(1)
})

function reviewInput(f: { proposal: EntitlementAccessProposal }) {
  const definition = {
    version: 1,
    status: 'review',
    reason: `administrative-history-unresolved-${randomUUID()}`,
    intervals: [],
  }
  const captured = captureEntitlementAccessDefinition(definition),
    proposal = structuredClone(f.proposal)
  proposal.licensed = { hash: captured.definitionHash, status: 'review', intervalCount: 0 }
  proposal.manual = { ...proposal.licensed }
  proposal.dependencies = proposal.dependencies.map((dep) =>
    dep.kind === 'admin' ? { ...dep, version: null, hash: '1'.repeat(64) } : dep,
  )
  return { definition, proposal, captured }
}

test('a real first purchase projects its frozen receipt; two more executors replay without another revision', async () => {
  const f = await fixture()
  const results = await Promise.all([f.write(), f.write(other)])
  expect(
    results
      .flat()
      .map((entry) => entry.outcome)
      .sort(),
  ).toEqual(['unchanged', 'unchanged'])
  const read = await members.db.transaction((tx) =>
    new DrizzleEntitlementAccessStore(tx, f.context, f.clock).readMany([f.row.id]),
  )
  expect(read.get(f.row.id)?.proposal).toEqual(f.proposal)
  expect((await f.write())[0]?.snapshot).toEqual(read.get(f.row.id))
  const [count] = await rig.db
    .sql`select count(*)::int as n from members.entitlement_access_snapshots where entitlement_id=${f.row.id}`
  expect(count?.n).toBe(1)
})

test('SQL proof digests preserve Unicode strings, array order and integer semantics of the bounded protocol', async () => {
  const value = {
    nested: { version: 1, days: 3 },
    arr: [null, true, 'Estúdio 🧡\n\\', -3, 0, Number.MAX_SAFE_INTEGER],
  }
  const raw = JSON.stringify(value)
    .replace('"version":1', '"version":1.0')
    .replace('"days":3', '"days":3.00')
    .replace(',0,', ',-0.0,')
  const [proof] = await rig.db.sql`select members.entitlement_access_digest(${raw}::jsonb) as hash`
  expect(proof?.hash).toBe(digest(value))
})

test('foreign owner, product, original snapshot and financial input cannot be projected', async () => {
  for (const change of ['owner', 'product', 'snapshot', 'financial'] as const) {
    const f = await fixture(),
      input = structuredClone(f.proposal)
    if (change === 'owner') input.binding.accountId = randomUUID()
    if (change === 'product') input.binding.productId = randomUUID()
    if (change === 'snapshot') input.binding.snapshotHash = '1'.repeat(64)
    if (change === 'financial') {
      input.financial.inputHash = '1'.repeat(64)
      input.dependencies = input.dependencies.map((dep) =>
        dep.kind === 'payments' ? { ...dep, hash: input.financial.inputHash } : dep,
      )
    }
    expect(await rejected(f.write(members, input))).toBeDefined()
    expect(
      await rig.db
        .sql`select 1 from members.entitlement_access_heads where entitlement_id=${f.row.id}`,
    ).toHaveLength(1)
  }
})

test('independent normalized revisions retain known authority through review and recover without changing financial facts', async () => {
  const f = await fixture()
  await f.write()
  const review = {
    version: 1,
    status: 'review',
    reason: 'administrative-history-unresolved',
    intervals: [],
  }
  const captured = captureEntitlementAccessDefinition(review),
    input = structuredClone(f.proposal)
  input.licensed = { hash: captured.definitionHash, status: 'review', intervalCount: 0 }
  input.manual = { ...input.licensed }
  input.dependencies = input.dependencies.map((dep) =>
    dep.kind === 'admin' ? { ...dep, version: null, hash: '1'.repeat(64) } : dep,
  )
  const changed = await f.write(members, input, [review])
  expect(changed[0]?.snapshot.revision).toBe(2)
  expect(changed[0]?.snapshot.watermarks.find((dep) => dep.kind === 'admin')).toMatchObject({
    version: 0,
    hash: EMPTY_ENTITLEMENT_ACCESS_AUDIT_HASH,
  })
  expect((await f.write(members, input, [review]))[0]?.outcome).toBe('unchanged')
  const restored = await f.write()
  expect(restored[0]?.snapshot.revision).toBe(3)
  expect(restored[0]?.snapshot.proposal.financial).toEqual(f.proposal.financial)
  const [count] = await rig.db
    .sql`select count(*)::int as n from members.entitlement_access_snapshots where entitlement_id=${f.row.id}`
  expect(count?.n).toBe(3)
})

test('SQL rejects fabricated known Admin and policy dependencies even with internally consistent fingerprints', async () => {
  for (const kind of ['admin', 'course-policy'] as const) {
    const f = await fixture(),
      input = structuredClone(f.proposal)
    input.dependencies = input.dependencies.map((dep) =>
      dep.kind === kind ? { ...dep, version: 1, hash: '2'.repeat(64) } : dep,
    )
    expect(await sqlRejection(f.write(members, input))).toMatchObject({
      code: '23514',
      constraint:
        kind === 'admin' ? 'entitlement_access_admin_current' : 'entitlement_access_course_policy',
    })
  }
})

test('the store checks exact sealed pointers and rejects unused definitions before producing a head', async () => {
  const f = await fixture(),
    input = structuredClone(f.proposal)
  input.licensed.intervalCount++
  expect(await rejected(f.write(members, input))).toBeInstanceOf(EntitlementAccessConflictError)
  expect(
    await rejected(
      f.write(members, f.proposal, [
        f.definition,
        { version: 1, status: 'review', reason: 'unresolved-money', intervals: [] },
      ]),
    ),
  ).toBeInstanceOf(EntitlementAccessConflictError)
  expect(
    await rig.db
      .sql`select 1 from members.entitlement_access_heads where entitlement_id=${f.row.id}`,
  ).toHaveLength(1)
})

test('normalized history is immutable and a head cannot change owner, skip revision or disappear', async () => {
  const f = await fixture()
  await f.write()
  for (const operation of [
    rig.db
      .sql`update members.entitlement_access_snapshots set recorded_at=recorded_at+interval '1 second' where entitlement_id=${f.row.id}`,
    rig.db.sql`delete from members.entitlement_access_snapshots where entitlement_id=${f.row.id}`,
    rig.db
      .sql`update members.entitlement_access_heads set account_id=${randomUUID()} where entitlement_id=${f.row.id}`,
    rig.db
      .sql`update members.entitlement_access_heads set revision=revision+2 where entitlement_id=${f.row.id}`,
    rig.db.sql`delete from members.entitlement_access_heads where entitlement_id=${f.row.id}`,
  ])
    expect(await sqlRejection(operation)).toMatchObject({ code: '23514' })
})

test('a failure after a changed head preserves the previous receipt and removes the new history and definition', async () => {
  const f = await fixture()
  const next = reviewInput(f)
  await rejected(
    members.db.transaction(async (tx) => {
      await new DrizzleEntitlementAccessStore(tx, f.context, f.clock).writeAll(
        [next.proposal],
        [next.definition],
      )
      throw new Error('Later financial work failed')
    }),
  )
  for (const table of ['entitlement_access_heads', 'entitlement_access_snapshots'])
    expect(
      await rig.db.sql.unsafe(`select 1 from members.${table} where entitlement_id=$1`, [f.row.id]),
    ).toHaveLength(1)
  expect(
    await rig.db
      .sql`select 1 from members.entitlement_access_definitions where definition_hash=${next.captured.definitionHash}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select 1 from members.entitlement_access_intervals where definition_hash=${next.captured.definitionHash}`,
  ).toHaveLength(0)
})

test('an immutable snapshot cannot commit without its head', async () => {
  const f = await fixture()
  const next = reviewInput(f)
  let history: Record<string, unknown> | undefined
  await rejected(
    members.db.transaction(async (tx) => {
      await new DrizzleEntitlementAccessStore(tx, f.context, f.clock).writeAll(
        [next.proposal],
        [next.definition],
      )
      const rows = await tx.execute<{ value: Record<string, unknown> }>(
        // SQL expression uses the actual stored record, including the full normalized proof.
        sql`select to_jsonb(s) as value from members.entitlement_access_snapshots s where entitlement_id=${f.row.id} and revision=2`,
      )
      history = rows[0]?.value
      throw new Error('Capture uncommitted proof for the missing-head test')
    }),
  )
  if (!history) throw new Error('Actual history was not captured')
  expect(
    await sqlRejection(
      members.db.transaction(async (tx) => {
        await new DrizzleEntitlementAccessDefinitionStore(tx).sealAll([next.definition], f.clock())
        await tx.execute(
          sql`insert into members.entitlement_access_snapshots select * from jsonb_populate_record(null::members.entitlement_access_snapshots,${JSON.stringify(history)}::jsonb)`,
        )
      }),
    ),
  ).toMatchObject({ constraint: 'entitlement_access_head_required' })
})

test('a newer real refund cannot commit while leaving the former course projection positive', async () => {
  const f = await fixture()
  await f.write()
  const cash = await f.payments.findById(f.source.id)
  if (!cash) throw new Error('Actual payment missing')
  cash.refund({ refundedAt: new Date() })
  await f.payments.save(cash)
  const observation = await f.journal.resolveCurrent(
    f.proposal.financial.reference,
    f.financial.consumerId,
  )
  expect(observation.reference.sourceVersion).toBeGreaterThan(f.financial.sourceVersion)
  expect(
    await sqlRejection(
      new DrizzleFinancialSourceUnitOfWork(members.db, f.clock).run(
        {
          accountId: f.row.userId,
          expectedConsumerId: f.financial.consumerId,
          requested: observation.reference,
          observation,
          contractHash: f.financial.contractHash,
        },
        async () => {},
      ),
    ),
  ).toMatchObject({ code: '23503', constraint: 'entitlement_access_head_current_financial_fk' })
  const [stored] = await members.db
    .select()
    .from(financialEntitlementSourceHeads)
    .where(eq(financialEntitlementSourceHeads.sourceId, f.source.id))
  expect(stored?.sourceVersion).toBe(f.financial.sourceVersion)
})

test('terminal account cleanup drops the read head, retains immutable history and refuses replay', async () => {
  const f = await fixture()
  await f.write()
  const now = new Date()
  await new DrizzleUserDataPurgeRepository(members.db).purgeForUser({
    accountId: f.row.userId,
    userIds: [f.row.userId],
    cleanup: { id: randomUUID(), prefixes: [], createdAt: now, notBefore: now },
  })
  expect(
    await rig.db
      .sql`select 1 from members.entitlement_access_heads where entitlement_id=${f.row.id}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select 1 from members.entitlement_access_snapshots where entitlement_id=${f.row.id}`,
  ).toHaveLength(1)
  expect(await rejected(f.write())).toBeDefined()
})
