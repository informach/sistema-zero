import { afterAll, beforeAll, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import {
  FinancialSourceRefreshRequestSchema,
  type PurchaseFulfillmentSnapshot,
} from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import type { PublicationBinding } from '@sistemazero/core/multiplayer'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { PurgeUserDataService } from '../../../members/src/application/admin/purge-user-data/purge-user-data.service'
import { GrantEntitlementService } from '../../../members/src/application/grant-entitlement/grant-entitlement.service'
import { ManageEntitlementService } from '../../../members/src/application/manage-entitlement/manage-entitlement.service'
import { RefreshFinancialSourceService } from '../../../members/src/application/studio/refresh-financial-source.service'
import { RefreshHostingFinancesService } from '../../../members/src/application/studio/refresh-hosting-finances.service'
import { hashEntitlementAdminAction } from '../../../members/src/domain/entitlement/entitlement-admin-action'
import {
  financialCoverageAt,
  normalizeFinancialCoverage,
} from '../../../members/src/domain/entitlement/financial-coverage'
import { MURAL_GIFT_ACCESS } from '../../../members/src/domain/entitlement/mural-visitor'
import { capturePurchaseContract } from '../../../members/src/domain/entitlement/purchase-contract'
import type { FinancialSourceScope } from '../../../members/src/domain/ports/financial-source-transaction.port'
import { lockBillingAccount } from '../../../members/src/infrastructure/persistence/drizzle/billing-owner-lock'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAccessReader } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-access.reader'
import { DrizzleEntitlementAdminUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { entitlementAdminActions } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-admin-schema'
import { DrizzleFinancialRefreshCoordination } from '../../../members/src/infrastructure/persistence/drizzle/financial-refresh-coordination.repository'
import { financialSourceRefreshClaims } from '../../../members/src/infrastructure/persistence/drizzle/financial-refresh-schema'
import { DrizzleFinancialSourceUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/financial-source.transaction'
import { DrizzleGrantEntitlementUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/grant-entitlement.transaction'
import { DrizzleHostingFinancialTargets } from '../../../members/src/infrastructure/persistence/drizzle/hosting-financial-targets.repository'
import { DrizzleHostingSourceStore } from '../../../members/src/infrastructure/persistence/drizzle/hosting-source.store'
import { DrizzlePurchaseContractRepository } from '../../../members/src/infrastructure/persistence/drizzle/purchase-contract.repository'
import { entitlements } from '../../../members/src/infrastructure/persistence/drizzle/schema'
import { DrizzleStudioHostingPolicyRepository } from '../../../members/src/infrastructure/persistence/drizzle/studio-hosting-policy.repository'
import { DrizzleUserDataPurgeRepository } from '../../../members/src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { buildErrorResponse } from '../../../members/src/interfaces/http/error-handler'
import { createStudioHostingPolicy } from '../../../members/src/studio-hosting-composition'
import { eq, sql } from '../../../members/tests/drizzle-operators'
import { silentLogger } from '../../../members/tests/fakes/in-memory'
import { buildApp, seedSampleCourse } from '../../../members/tests/helpers'
import { PaymentAggregate } from '../../../payments/src/domain/payment/payment.aggregate'
import { IdempotencyKey } from '../../../payments/src/domain/value-objects/idempotency-key'
import { Money } from '../../../payments/src/domain/value-objects/money'
import { PaymentMethod } from '../../../payments/src/domain/value-objects/payment-method'
import { createDbConnection as createPaymentsConnection } from '../../../payments/src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceJournal } from '../../../payments/src/infrastructure/persistence/drizzle/financial-source-journal'
import { DrizzlePaymentRepository } from '../../../payments/src/infrastructure/persistence/drizzle/payment.repository'
import { migrate } from '../../../payments/tests/drizzle-migrator'
import { applyMembersHistory } from '../helpers/members-history'
import { createPublicationBindingRig } from '../helpers/publication-binding'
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
  options: {
    accountId?: string
    fulfillment?: PurchaseFulfillmentSnapshot
    paidAt?: Date
    multiplayer?: boolean
    hosting?: 'missing' | 'none'
    visitorAudience?: 'kids' | 'adult'
    offerSlug?: string
  } = {},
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
    offerSlug: options.offerSlug ?? `source-${randomUUID()}`,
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
        ...(options.hosting === 'missing'
          ? {}
          : {
              studioHosting: {
                version: 1,
                singlePlayer: options.hosting !== 'none',
                multiplayer: options.multiplayer === true,
              },
            }),
      },
    })),
  }
  if (options.visitorAudience)
    fulfillment.items.push({
      productId: randomUUID(),
      sku: 'controlled-mural',
      name: 'Controlled Mural',
      kind: 'community',
      isPrimary: false,
      fulfillment: {
        accessType: 'community',
        courseRef: MURAL_GIFT_ACCESS[options.visitorAudience].fullRef,
        studioHosting: { version: 1, singlePlayer: false, multiplayer: false },
      },
    })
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
  async function apply(scope: FinancialSourceScope) {
    const result = await prepared.apply(scope)
    await scope.normalizeRights()
    return result
  }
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
    apply,
    setClock: (value: number) => {
      now = value
    },
    clock: () => new Date(now),
  }
}

// Ordinary refund fixtures use the actual authority clock. Ahead-of-clock maturation is
// covered deterministically by the Payments journal test, without assuming host/SQL clock equality.
async function financialInstant(f: Awaited<ReturnType<typeof fixture>>) {
  return new Date((await f.journal.observe(f.source, f.input.expectedConsumerId)).observedAt)
}

test('financial target discovery deduplicates real entitlements and preserves the account beneficiary scope', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const targets = new DrizzleHostingFinancialTargets(connection.db)
  expect(await targets.list(executionBinding(f.accountId))).toEqual([f.source])
  expect(await targets.list(executionBinding(f.accountId))).toHaveLength(1)
  expect(await targets.list(executionBinding(randomUUID()))).toEqual([])
})

test('financial target discovery does not poll paid courses with disabled or unknown hosting benefits', async () => {
  for (const hosting of ['none', 'missing'] as const) {
    const f = await fixture({ hosting })
    await f.unit.run(f.input, async (scope) => {
      await f.prepared.apply(scope)
      await scope.normalizeRights()
    })
    expect(
      await new DrizzleHostingFinancialTargets(connection.db).list(executionBinding(f.accountId)),
    ).toEqual([])
  }
})

test('financial target scheduling prioritizes untouched sources before a reserved or cooling down source', async () => {
  const left = await fixture({ multiplayer: true })
  const right = await fixture({ accountId: left.accountId, multiplayer: true })
  for (const f of [left, right]) {
    await f.unit.run(f.input, async (scope) => {
      await f.prepared.apply(scope)
      await scope.normalizeRights()
    })
  }
  const ordered = [left, right].sort((a, b) => a.source.id.localeCompare(b.source.id))
  const first = ordered[0]!,
    untouched = ordered[1]!
  const targets = new DrizzleHostingFinancialTargets(connection.db)
  const binding = executionBinding(left.accountId)
  expect(await targets.list(binding)).toEqual([first.source, untouched.source])
  const coordination = new DrizzleFinancialRefreshCoordination(connection.db)
  const claim = await coordination.claim(first.accountId, first.source)
  if (claim.status !== 'claimed') throw new Error('Expected controlled reservation')
  try {
    expect(await targets.list(binding)).toEqual([untouched.source, first.source])
  } finally {
    await coordination.finish(claim.work, false)
  }
  expect(await targets.list(binding)).toEqual([untouched.source, first.source])
})

test('an explicitly non-hosting purchase stays a known denial after its money proof expires', async () => {
  const f = await fixture({ hosting: 'none' })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  const binding = executionBinding(f.accountId)
  expect((await policies.resolve(binding, f.clock)).multiplayer.reason).toBe('HOSTING_UNAVAILABLE')
  f.setClock(Date.parse(f.input.observation.observedAt) + 15000)
  expect((await policies.resolve(binding, f.clock)).multiplayer.reason).toBe('HOSTING_UNAVAILABLE')
  expect(await new DrizzleHostingFinancialTargets(connection.db).list(binding)).toEqual([])
})

test('verified negative hosting benefits cannot be combined with a forged positive normalized window', async () => {
  const f = await fixture({ hosting: 'none' })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const row = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
    `payment:${f.source.id}:${f.fulfillment.items[0]?.productId}`,
  )
  if (!row) throw new Error('Controlled real entitlement missing')
  const payment = await f.payments.findById(f.source.id)
  if (!payment) throw new Error('Controlled payment missing')
  payment.refund({ refundedAt: await financialInstant(f) })
  await f.payments.save(payment)
  const observation = await f.journal.resolveCurrent(f.input.requested, f.input.expectedConsumerId)
  f.setClock(Date.parse(observation.observedAt) + 100)
  await f.unit.run({ ...f.input, observation }, (scope) => scope.normalizeRights())
  const source = { kind: 'purchase' as const, id: `${f.source.id}:entitlement:${row.id}` }
  const forged = await applicationRejection(
    connection.db.transaction(async (tx) => {
      const store = new DrizzleHostingSourceStore(tx, { accountId: f.accountId, source }, f.clock)
      const stored = await store.read()
      if (stored?.resolution.status !== 'resolved')
        throw new Error('Controlled resolved source missing')
      // Replacing a verified denial with a positive window at the same inputs must fail at storage.
      await store.write({
        definition: stored.definition,
        dependencies: stored.dependencies.map((entry) =>
          entry.kind === 'payments'
            ? {
                ...entry,
                version: observation.reference.sourceVersion,
                hash: observation.reference.snapshotHash,
              }
            : entry,
        ),
        resolution: {
          status: 'resolved',
          effectiveAt: stored.resolution.effectiveAt,
          intervals: [
            {
              startsAt: '2026-11-01T00:00:00.000Z',
              endsAt: '2027-03-01T00:00:00.000Z',
              benefits: { singlePlayer: true, multiplayer: true },
            },
          ],
        },
      })
    }),
  )
  expect(forged).toMatchObject({ code: 'HOSTING_SOURCE_CONFLICT' })
  const decisions = await new DrizzleStudioHostingPolicyRepository(connection.db).resolve(
    executionBinding(f.accountId),
    f.clock,
  )
  expect(decisions.individual.allowed).toBe(false)
  expect(decisions.multiplayer.allowed).toBe(false)
  expect(decisions.multiplayer.reason).toBe('HOSTING_UNAVAILABLE')
})

test('financial target discovery does not start work for a deleted account', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  await rig.db
    .sql`insert into members.account_deletion_fences(account_id,created_at) values (${f.accountId},statement_timestamp())`
  expect(
    await new DrizzleHostingFinancialTargets(connection.db).list(executionBinding(f.accountId)),
  ).toEqual([])
})

function refreshService(
  f: Awaited<ReturnType<typeof fixture>>,
  authority?: {
    refresh: (
      input: { reference: typeof f.input.requested },
      context: { expectedConsumerId: string; signal?: AbortSignal },
    ) => Promise<typeof f.input.observation>
  },
) {
  return new RefreshFinancialSourceService({
    coordination: new DrizzleFinancialRefreshCoordination(connection.db),
    authority: authority ?? {
      async refresh(input, context) {
        const observed = await f.journal.resolveCurrent(input.reference, context.expectedConsumerId)
        f.setClock(Date.parse(observed.observedAt) + 100)
        return observed
      },
    },
    financial: f.unit,
  })
}

test('a real financial batch refreshes an expired execution proof without advancing unchanged normalized heads', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const binding = executionBinding(f.accountId)
  const policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  f.setClock(Date.parse(f.input.observation.observedAt) + 15000)
  expect((await policies.resolve(binding, f.clock)).multiplayer.reason).toBe('SERVICE_UNAVAILABLE')
  const before = await rig.db
    .sql`select source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_kind,source_id`
  const batch = new RefreshHostingFinancesService({
    targets: new DrizzleHostingFinancialTargets(connection.db),
    refresh: refreshService(f),
  })
  await batch.execute(binding)
  expect((await policies.resolve(binding, f.clock)).multiplayer.allowed).toBe(true)
  const after = await rig.db
    .sql`select source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_kind,source_id`
  expect(after).toEqual(before)
})

test('production hosting composition refreshes real money over HTTP after actual Auth, Hub and runtime ownership proofs', async () => {
  const ownership = await createPublicationBindingRig()
  let gateway: ReturnType<typeof Bun.serve> | undefined
  try {
    const { publication, state } = await ownership.publishOwnedFixture()
    const f = await fixture({ accountId: publication.input.accountId, multiplayer: true })
    const originalContract = f.input.observation.snapshot.facts.purchaseContract
    if (!originalContract) throw new Error('Missing controlled financial contract')
    await f.unit.run(f.input, async (scope) => {
      await f.prepared.apply(scope)
      await scope.normalizeRights()
    })
    f.setClock(Date.parse(f.input.observation.observedAt) + 15000)
    const secret = 'controlled-production-hosting-refresh-secret'
    let calls = 0,
      available = true
    // Controlled Gateway boundary only; S2S identity/rewriting has its own real Gateway tests.
    // The body below is always obtained from the actual Payments SQL authority, never a grant stub.
    gateway = Bun.serve({
      port: 0,
      hostname: '127.0.0.1',
      async fetch(request) {
        const path = new URL(request.url).pathname,
          body = await request.text()
        const signature = verifyHmacSignature({
          secret,
          body: canonicalHmacMessage({ method: request.method, path, body }),
          signatureHeader: request.headers.get('x-signature') ?? '',
          nowSeconds: Math.floor(Date.now() / 1000),
          toleranceSeconds: 300,
        })
        if (
          !signature.valid ||
          request.headers.get('x-consumer-id') !== 'members' ||
          path !== '/funnel/internal/financial-source-refresh'
        )
          return new Response(null, { status: 401 })
        const parsed = FinancialSourceRefreshRequestSchema.parse(JSON.parse(body))
        expect(parsed.accountId).toBe(publication.input.accountId)
        expect(parsed.contractId).toBe(originalContract.id)
        calls++
        if (!available) return new Response(null, { status: 503 })
        const observed = await f.journal.resolveCurrent(
          parsed.reference,
          f.input.expectedConsumerId,
        )
        f.setClock(Date.parse(observed.observedAt) + 100)
        return Response.json(observed)
      },
    })
    const service = createStudioHostingPolicy({
      db: connection.db,
      clock: f.clock,
      env: {
        ...ownership.hostingConfig,
        GATEWAY_URL: gateway.url.origin,
        MEMBERS_HMAC_SECRET: secret,
      },
    })
    if (!service) throw new Error('Missing composed hosting service')
    const input = {
      publicationId: publication.publicationId,
      revision: state.activeRevision,
      mode: 'individual' as const,
    }
    expect((await service.authorizeExecution(input)).allowed).toBe(true)
    expect(calls).toBe(1)
    expect((await service.authorizeExecution(input)).allowed).toBe(true)
    expect(calls).toBe(1)
    const [head] = await rig.db
      .sql`select source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`
    f.setClock(new Date(head!.source_observed_at).getTime() + 15000)
    await rig.db
      .sql`update members.financial_source_refresh_claims set next_attempt_at=updated_at where source_id=${f.source.id}`
    available = false
    expect((await applicationRejection(service.authorizeExecution(input))).message).toBe(
      'Não foi possível conferir as fontes de hospedagem desta publicação.',
    )
    expect(calls).toBe(2)
  } finally {
    await gateway?.stop(true)
    await ownership.dispose()
  }
}, 120000)

test('refresh composes real observation and normalization atomically without inventing a rights revision', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const binding = executionBinding(f.accountId)
  const policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  const before = await policies.resolve(binding, f.clock)
  const result = await refreshService(f).execute(f.accountId, f.source)
  expect(result.status).toBe('refreshed')
  const after = await policies.resolve(binding, f.clock)
  expect(after.multiplayer.allowed).toBe(true)
  expect(after.multiplayer.rightsEpoch).toBe(before.multiplayer.rightsEpoch)
  expect(Date.parse(after.multiplayer.recheckAt)).toBeGreaterThanOrEqual(
    Date.parse(before.multiplayer.recheckAt),
  )
  expect(await refreshService(f).execute(f.accountId, f.source)).toEqual({ status: 'busy' })
})

test('refresh uses the actual current refund rather than an old paid reference', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const current = await f.payments.findById(f.source.id)
  if (!current) throw new Error('Missing controlled payment')
  const refundedAt = await financialInstant(f)
  current.refund({ refundedAt })
  await f.payments.save(current)
  const result = await refreshService(f).execute(f.accountId, f.source)
  expect(result.status).toBe('applied')
  const decisions = await new DrizzleStudioHostingPolicyRepository(connection.db).resolve(
    executionBinding(f.accountId),
    f.clock,
  )
  expect(decisions.multiplayer.allowed).toBe(false)
  expect(decisions.multiplayer.reason).toBe('ACCESS_ENDED')
})

test('another caller stays coalesced while the authority is pending and its SQL account lock is free', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const opened = Promise.withResolvers<void>()
  const gate = Promise.withResolvers<void>()
  const service = refreshService(f, {
    async refresh(input, context) {
      opened.resolve()
      await gate.promise
      const observed = await f.journal.resolveCurrent(input.reference, context.expectedConsumerId)
      f.setClock(Date.parse(observed.observedAt) + 100)
      return observed
    },
  })
  const first = service.execute(f.accountId, f.source)
  try {
    await opened.promise
    expect(await service.execute(f.accountId, f.source)).toEqual({ status: 'busy' })
    const free = await rig.db.sql.begin(
      async (tx) =>
        tx<
          { free: boolean }[]
        >`select pg_try_advisory_xact_lock(hashtextextended(${`members-account:${f.accountId}`},0)) as free`,
    )
    expect(free[0]?.free).toBe(true)
  } finally {
    gate.resolve()
  }
  expect((await first).status).toBe('refreshed')
})

test('authority failure releases scheduling but cannot refresh stale financial execution', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const service = refreshService(f, {
    async refresh() {
      throw new Error('controlled upstream interruption')
    },
  })
  expect((await applicationRejection(service.execute(f.accountId, f.source))).message).toBe(
    'Não foi possível conferir o estado atual desta compra.',
  )
  f.setClock(Date.parse(f.input.observation.observedAt) + 15000)
  const decisions = await new DrizzleStudioHostingPolicyRepository(connection.db).resolve(
    executionBinding(f.accountId),
    f.clock,
  )
  expect(decisions.multiplayer.allowed).toBe(false)
  expect(decisions.multiplayer.reason).toBe('SERVICE_UNAVAILABLE')
  const [claim] = await connection.db
    .select()
    .from(financialSourceRefreshClaims)
    .where(eq(financialSourceRefreshClaims.sourceId, f.source.id))
  expect(claim?.token).toBeNull()
})

test('canceling a refresh discards a late financial observation and releases its actual SQL reservation', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const before = await rig.db
    .sql`select source_version,snapshot_hash,source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  const controller = new AbortController()
  let receivedSignal: AbortSignal | undefined
  const service = refreshService(f, {
    async refresh(input, context) {
      receivedSignal = context.signal
      const observed = await f.journal.resolveCurrent(input.reference, context.expectedConsumerId)
      controller.abort()
      f.setClock(Date.parse(observed.observedAt) + 100)
      return observed
    },
  })
  expect(
    (
      await applicationRejection(
        service.execute(f.accountId, f.source, { signal: controller.signal }),
      )
    ).message,
  ).toBe('Não foi possível conferir o estado atual desta compra.')
  expect(receivedSignal?.aborted).toBe(true)
  const after = await rig.db
    .sql`select source_version,snapshot_hash,source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  expect(after).toEqual(before)
  const [claim] = await connection.db
    .select()
    .from(financialSourceRefreshClaims)
    .where(eq(financialSourceRefreshClaims.sourceId, f.source.id))
  expect(claim?.token).toBeNull()
  f.setClock(Date.parse(f.input.observation.observedAt) + 15000)
  const decisions = await new DrizzleStudioHostingPolicyRepository(connection.db).resolve(
    executionBinding(f.accountId),
    f.clock,
  )
  expect(decisions.multiplayer.allowed).toBe(false)
  expect(decisions.multiplayer.reason).toBe('SERVICE_UNAVAILABLE')
})

test('an already canceled refresh creates no SQL reservation and starts no authority call', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const controller = new AbortController()
  controller.abort()
  const service = refreshService(f, {
    async refresh() {
      throw new Error('Canceled work reached authority')
    },
  })
  expect(
    (
      await applicationRejection(
        service.execute(f.accountId, f.source, { signal: controller.signal }),
      )
    ).message,
  ).toBe('Não foi possível conferir o estado atual desta compra.')
  const claims = await connection.db
    .select()
    .from(financialSourceRefreshClaims)
    .where(eq(financialSourceRefreshClaims.sourceId, f.source.id))
  expect(claims).toHaveLength(0)
})

test('failure after actual normalization rolls back the new financial head and releases work for retry', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const before = await rig.db
    .sql`select source_version,snapshot_hash,source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  const normalizedBefore = await rig.db
    .sql`select source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_kind,source_id`
  const payment = await f.payments.findById(f.source.id)
  if (!payment) throw new Error('Missing controlled payment')
  payment.refund({ refundedAt: await financialInstant(f) })
  await f.payments.save(payment)
  const service = new RefreshFinancialSourceService({
    coordination: new DrizzleFinancialRefreshCoordination(connection.db),
    authority: {
      async refresh(input, context) {
        const observed = await f.journal.resolveCurrent(input.reference, context.expectedConsumerId)
        f.setClock(Date.parse(observed.observedAt) + 100)
        return observed
      },
    },
    financial: {
      async run(input, work) {
        return f.unit.run(input, async (scope) => {
          await work(scope)
          throw new Error('Controlled failure before financial commit')
        })
      },
    },
  })
  expect((await applicationRejection(service.execute(f.accountId, f.source))).message).toBe(
    'Não foi possível conferir o estado atual desta compra.',
  )
  const after = await rig.db
    .sql`select source_version,snapshot_hash,source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  const normalizedAfter = await rig.db
    .sql`select source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_kind,source_id`
  expect(after).toEqual(before)
  expect(normalizedAfter).toEqual(normalizedBefore)
  const [claim] = await connection.db
    .select()
    .from(financialSourceRefreshClaims)
    .where(eq(financialSourceRefreshClaims.sourceId, f.source.id))
  expect(claim?.token).toBeNull()
})

test('a claim lock timeout is reported as unavailable without calling financial authority', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const locked = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  const blocker = other.db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${f.accountId}`},0))`,
    )
    locked.resolve()
    await release.promise
  })
  let queried = false
  const service = refreshService(f, {
    async refresh() {
      queried = true
      throw new Error('Authority must not be called under the lock')
    },
  })
  try {
    await locked.promise
    expect((await applicationRejection(service.execute(f.accountId, f.source))).message).toBe(
      'Não foi possível conferir o estado atual desta compra.',
    )
    expect(queried).toBe(false)
  } finally {
    release.resolve()
    await blocker
  }
})

test('deletion during the authority call is terminal and skips financial normalization', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const before = await rig.db
    .sql`select source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_kind,source_id`
  const service = refreshService(f, {
    async refresh(input, context) {
      await rig.db
        .sql`insert into members.account_deletion_fences(account_id,created_at) values (${f.accountId},statement_timestamp())`
      const observed = await f.journal.resolveCurrent(input.reference, context.expectedConsumerId)
      f.setClock(Date.parse(observed.observedAt) + 100)
      return observed
    },
  })
  expect((await service.execute(f.accountId, f.source)).status).toBe('account-deleted')
  const after = await rig.db
    .sql`select source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_kind,source_id`
  expect(after).toEqual(before)
  expect(await service.execute(f.accountId, f.source)).toEqual({ status: 'account-deleted' })
})

test('two replicas share one financial refresh reservation and release all SQL locks before network work', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const left = new DrizzleFinancialRefreshCoordination(connection.db)
  const right = new DrizzleFinancialRefreshCoordination(other.db)
  const results = await Promise.all([
    left.claim(f.accountId, f.source),
    right.claim(f.accountId, f.source),
  ])
  expect(results.map((item) => item.status).sort()).toEqual(['busy', 'claimed'])
  const won = results.find((item) => item.status === 'claimed')
  if (won?.status !== 'claimed') throw new Error('Missing claimed financial work')
  expect(won.work.requested).toEqual(f.input.observation.reference)
  expect(won.work.accountId).toBe(f.accountId)
  const originalContract = f.input.observation.snapshot.facts.purchaseContract
  if (!originalContract) throw new Error('Controlled financial contract missing')
  expect(won.work.contractId).toBe(originalContract.id)
  expect(won.work.contractHash).toBe(f.contract.contractHash)
  expect(won.work.expectedConsumerId).toBe(f.input.expectedConsumerId)
  const free = await rig.db.sql.begin(
    async (tx) => tx<{ free: boolean }[]>`
    select pg_try_advisory_xact_lock(hashtextextended(${`members-account:${f.accountId}`},0)) as free
  `,
  )
  expect(free[0]?.free).toBe(true)
})

test('refresh reservation refuses another buyer, unknown source and an unfulfilled contract without fabricating ownership', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await scope.contracts.capture(f.contract.proposal)
  })
  const coordinator = new DrizzleFinancialRefreshCoordination(connection.db)
  expect(await coordinator.claim(randomUUID(), f.source)).toEqual({ status: 'missing' })
  expect(await coordinator.claim(f.accountId, { kind: 'payment', id: randomUUID() })).toEqual({
    status: 'missing',
  })
  expect(await coordinator.claim(f.accountId, f.source)).toEqual({ status: 'review' })
  expect(
    await connection.db
      .select()
      .from(financialSourceRefreshClaims)
      .where(eq(financialSourceRefreshClaims.sourceId, f.source.id)),
  ).toHaveLength(0)
})

test('expired work is recoverable and its late completion cannot release the replacement token', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const first = new DrizzleFinancialRefreshCoordination(connection.db)
  const second = new DrizzleFinancialRefreshCoordination(other.db)
  const claimed = await first.claim(f.accountId, f.source)
  if (claimed.status !== 'claimed') throw new Error('Missing first claim')
  // Only scheduling metadata is aged in this crash/recovery scenario. Financial facts stay intact.
  await rig.db.sql`update members.financial_source_refresh_claims set
    updated_at=statement_timestamp()-interval '21 seconds',
    next_attempt_at=statement_timestamp()-interval '21 seconds',
    lease_until=statement_timestamp()-interval '1 second'
    where source_kind=${f.source.kind} and source_id=${f.source.id}`
  const replacement = await second.claim(f.accountId, f.source)
  if (replacement.status !== 'claimed') throw new Error('Missing replacement claim')
  expect(replacement.work.token).not.toBe(claimed.work.token)
  expect(await first.finish(claimed.work, false)).toBe(false)
  expect(await first.claim(f.accountId, f.source)).toEqual({ status: 'busy' })
  expect(await second.finish(replacement.work, false)).toBe(true)
  const [saved] = await connection.db
    .select()
    .from(financialSourceRefreshClaims)
    .where(eq(financialSourceRefreshClaims.sourceId, f.source.id))
  expect(saved?.token).toBeNull()
  expect(saved?.leaseUntil).toBeNull()
  expect(saved!.nextAttemptAt.getTime() - saved!.updatedAt.getTime()).toBe(1000)
  expect(await first.claim(f.accountId, f.source)).toEqual({ status: 'busy' })
})

test('successful scheduling uses the stored observation and never renews financial proof by itself', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const coordinator = new DrizzleFinancialRefreshCoordination(connection.db)
  const claimed = await coordinator.claim(f.accountId, f.source)
  if (claimed.status !== 'claimed') throw new Error('Missing claim')
  const before = await rig.db
    .sql`select source_observed_at,source_version,snapshot_hash from members.financial_entitlement_source_heads where source_kind=${f.source.kind} and source_id=${f.source.id}`
  expect(await coordinator.finish(claimed.work, true)).toBe(true)
  expect(await coordinator.finish(claimed.work, false)).toBe(false)
  const [saved] = await connection.db
    .select()
    .from(financialSourceRefreshClaims)
    .where(eq(financialSourceRefreshClaims.sourceId, f.source.id))
  if (!saved) throw new Error('Missing scheduling row')
  expect(saved.nextAttemptAt.getTime()).toBe(
    Math.max(
      saved.updatedAt.getTime(),
      Math.min(
        saved.updatedAt.getTime() + 10000,
        Date.parse(f.input.observation.observedAt) + 10000,
      ),
    ),
  )
  const after = await rig.db
    .sql`select source_observed_at,source_version,snapshot_hash from members.financial_entitlement_source_heads where source_kind=${f.source.kind} and source_id=${f.source.id}`
  expect(after).toEqual(before)
})

test('account deletion blocks new refresh work and another account cannot complete a reservation', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const coordinator = new DrizzleFinancialRefreshCoordination(connection.db)
  const claimed = await coordinator.claim(f.accountId, f.source)
  if (claimed.status !== 'claimed') throw new Error('Missing claim')
  expect(await coordinator.finish({ ...claimed.work, accountId: randomUUID() }, true)).toBe(false)
  await rig.db
    .sql`insert into members.account_deletion_fences(account_id,created_at) values (${f.accountId},statement_timestamp())`
  expect(await coordinator.claim(f.accountId, f.source)).toEqual({ status: 'account-deleted' })
  expect(await coordinator.finish(claimed.work, true)).toBe(true)
  const [saved] = await connection.db
    .select()
    .from(financialSourceRefreshClaims)
    .where(eq(financialSourceRefreshClaims.sourceId, f.source.id))
  expect(saved?.token).toBeNull()
  expect(saved!.nextAttemptAt.getTime() - saved!.updatedAt.getTime()).toBe(1000)
})

test('refresh scheduling SQL rejects an orphan, a half lease and an unbounded reservation', async () => {
  const f = await fixture()
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  expect(
    (
      await sqlRejection(
        rig.db
          .sql`insert into members.financial_source_refresh_claims(source_kind,source_id) values ('payment',${randomUUID()})`,
      )
    ).constraint,
  ).toBe('financial_refresh_source_fk')
  expect(
    (
      await sqlRejection(
        rig.db
          .sql`insert into members.financial_source_refresh_claims(source_kind,source_id,token) values (${f.source.kind},${f.source.id},${randomUUID()})`,
      )
    ).constraint,
  ).toBe('financial_refresh_lease_pair')
  expect(
    (
      await sqlRejection(
        rig.db
          .sql`insert into members.financial_source_refresh_claims(source_kind,source_id,token,lease_until) values (${f.source.kind},${f.source.id},${randomUUID()},statement_timestamp()+interval '1 day')`,
      )
    ).constraint,
  ).toBe('financial_refresh_dates')
})

function executionBinding(accountId: string): PublicationBinding {
  return {
    publicationId: randomUUID(),
    revision: 'a'.repeat(64),
    accountId,
    profileId: randomUUID(),
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'public', id: null },
  }
}

test('execution keeps the original financial lease deadline and denies exactly at expiry without resetting it from a new read', async () => {
  const f = await fixture({ multiplayer: true }),
    binding = executionBinding(f.accountId),
    policies = new DrizzleStudioHostingPolicyRepository(connection.db),
    leaseEnd = Date.parse(f.input.observation.observedAt) + 15000
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  f.setClock(Date.parse(f.input.observation.observedAt) - 1)
  expect((await policies.resolve(binding, f.clock)).multiplayer).toMatchObject({
    allowed: false,
    reason: 'SERVICE_UNAVAILABLE',
  })
  f.setClock(Date.parse(f.input.observation.observedAt) + 100)
  const first = await policies.resolve(binding, f.clock)
  expect(first.multiplayer.allowed).toBe(true)
  expect(first.multiplayer.recheckAt).toBe(new Date(leaseEnd).toISOString())
  const [stored] = await rig.db
    .sql`select recheck_at from members.studio_hosting_projection where profile_id=${binding.profileId}`
  expect(new Date(stored?.recheck_at).toISOString()).toBe(first.multiplayer.recheckAt)
  f.setClock(leaseEnd - 1)
  const last = await policies.resolve(binding, f.clock)
  expect(last.multiplayer.allowed).toBe(true)
  expect(last.multiplayer.recheckAt).toBe(first.multiplayer.recheckAt)
  expect(last.multiplayer.rightsEpoch).toBe(first.multiplayer.rightsEpoch)
  f.setClock(leaseEnd)
  expect((await policies.resolve(binding, f.clock)).multiplayer).toMatchObject({
    allowed: false,
    reason: 'SERVICE_UNAVAILABLE',
    effectiveEnd: null,
  })
})

test('a fresh observation of unchanged real money extends only the proof lease, without inventing a normalized revision or epoch', async () => {
  const f = await fixture({ multiplayer: true }),
    binding = executionBinding(f.accountId),
    policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const first = await policies.resolve(binding, f.clock),
    fresh = await f.journal.resolveCurrent(f.input.requested, f.input.expectedConsumerId)
  expect(Date.parse(fresh.observedAt)).toBeGreaterThan(Date.parse(f.input.observation.observedAt))
  f.setClock(Date.parse(fresh.observedAt) + 100)
  await f.unit.run({ ...f.input, observation: fresh }, (scope) => scope.normalizeRights())
  const next = await policies.resolve(binding, f.clock)
  expect(next.multiplayer.allowed).toBe(true)
  expect(next.multiplayer.recheckAt).toBe(
    new Date(Date.parse(fresh.observedAt) + 15000).toISOString(),
  )
  expect(next.multiplayer.rightsEpoch).toBe(first.multiplayer.rightsEpoch)
  const heads = await rig.db
    .sql`select source_version from members.studio_hosting_source_heads where account_id=${f.accountId}`
  expect(heads.map((head) => Number(head.source_version))).toEqual([1, 1])
})

test('a refund cannot commit before its course projection; the complete normalization closes execution atomically', async () => {
  const f = await fixture({ multiplayer: true }),
    binding = executionBinding(f.accountId),
    policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  expect((await policies.resolve(binding, f.clock)).multiplayer.allowed).toBe(true)
  const payment = await f.payments.findById(f.source.id)
  if (!payment) throw new Error('Controlled actual payment missing')
  payment.refund({ refundedAt: await financialInstant(f) })
  await f.payments.save(payment)
  const latest = await f.journal.observe(f.source, f.input.expectedConsumerId),
    observation = await f.journal.resolveCurrent(latest.reference, f.input.expectedConsumerId),
    input = { ...f.input, requested: latest.reference, observation }
  f.setClock(Date.parse(observation.observedAt) + 100)
  expect(await sqlRejection(f.unit.run(input, async () => {}))).toMatchObject({
    code: '23503',
    constraint: 'entitlement_access_head_current_financial_fk',
  })
  await f.unit.run(input, (scope) => scope.normalizeRights())
  expect((await policies.resolve(binding, f.clock)).multiplayer).toMatchObject({
    allowed: false,
    reason: 'ACCESS_ENDED',
  })
})

test('a real finite Admin grant still authorizes after financial proof expiry without borrowing the larger paid deadline', async () => {
  const f = await fixture({ multiplayer: true }),
    binding = executionBinding(f.accountId),
    policies = new DrizzleStudioHostingPolicyRepository(connection.db),
    requested = new Date(f.clock().getTime() + 86400000)
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, f.clock),
    new DrizzleEntitlementRepository(connection.db),
  )
  const row = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
    `payment:${f.source.id}:${f.fulfillment.items[0]?.productId}`,
  )
  if (!row) throw new Error('Controlled actual entitlement missing')
  await admin.execute({ id: row.id, actorId: randomUUID(), action: 'extend', expiresAt: requested })
  await f.unit.run(f.input, (scope) => scope.normalizeRights())
  f.setClock(Date.parse(f.input.observation.observedAt) + 15000)
  const decision = await policies.resolve(binding, f.clock)
  expect(decision.multiplayer.allowed).toBe(true)
  expect(decision.multiplayer.effectiveEnd).toBe(requested.toISOString())
  expect(decision.multiplayer.recheckAt).toBe(new Date(f.clock().getTime() + 15000).toISOString())
})

test('an actual Admin revoke immediately updates financial execution without another money refresh', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const binding = executionBinding(f.accountId)
  const policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  const before = await policies.resolve(binding, f.clock)
  expect(before.multiplayer.allowed).toBe(true)
  const monetaryBefore = await rig.db
    .sql`select source_version,source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, f.clock),
    new DrizzleEntitlementRepository(connection.db),
  )
  for (const item of f.fulfillment.items) {
    const entitlement = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
      `payment:${f.source.id}:${item.productId}`,
    )
    if (!entitlement) throw new Error('Missing controlled purchased entitlement')
    await admin.execute({ id: entitlement.id, actorId: randomUUID(), action: 'revoke' })
  }
  const decisions = await policies.resolve(binding, f.clock)
  expect(decisions.multiplayer.allowed).toBe(false)
  expect(decisions.multiplayer.reason).toBe('ACCESS_ENDED')
  expect(decisions.multiplayer.effectiveEnd).toBe(f.clock().toISOString())
  expect(decisions.multiplayer.rightsEpoch).toBeGreaterThan(before.multiplayer.rightsEpoch)
  expect(
    await rig.db
      .sql`select source_version,source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`,
  ).toEqual(monetaryBefore)
})

/** Replays the previous audited SQL writer protocol, deliberately without the new hosting reaction.
 * Actual mutation/audit guards remain active. This is not a production bypass or an Auth fixture. */
async function legacyAuditedRevoke(f: Awaited<ReturnType<typeof fixture>>, id: string) {
  await connection.db.transaction(async (tx) => {
    await tx.execute(sql`set local lock_timeout='1500ms'`)
    await tx.execute(sql`set local statement_timeout='5000ms'`)
    await lockBillingAccount(tx, f.accountId)
    const [before] = await tx
      .select()
      .from(entitlements)
      .where(eq(entitlements.id, id))
      .for('update')
    if (!before) throw new Error('Missing controlled entitlement')
    const repository = new DrizzleEntitlementRepository(tx)
    const aggregate = await repository.findById(id)
    if (!aggregate) throw new Error('Missing actual aggregate')
    const actionId = randomUUID(),
      now = f.clock()
    await tx.execute(
      sql`select set_config('members.entitlement_admin_action_id',${actionId},true),set_config('members.financial_source_event_id','',true)`,
    )
    aggregate.revoke(now)
    if (!(await repository.update(aggregate))) throw new Error('Controlled legacy CAS failed')
    const [after] = await tx.select().from(entitlements).where(eq(entitlements.id, id))
    if (!after) throw new Error('Missing changed entitlement')
    const record = {
      id: actionId,
      recordVersion: 2,
      entitlementId: id,
      ownerId: before.userId,
      actorId: randomUUID(),
      productId: before.productId,
      sourceKind: before.sourceKind,
      sourceId: before.sourceId,
      previousVersion: before.version,
      resultingVersion: after.version,
      action: 'revoke' as const,
      effectiveAt: now,
      requestedExpiresAt: null,
      previousStatus: before.status,
      previousExpiresAt: before.expiresAt,
      previousRevokedAt: before.revokedAt,
      resultingStatus: after.status,
      resultingExpiresAt: after.expiresAt,
      resultingRevokedAt: after.revokedAt,
      snapshotHash: createHash('sha256').update(canonicalJson(before.snapshot)).digest('hex'),
      createdAt: now,
    }
    await tx
      .insert(entitlementAdminActions)
      .values({ ...record, payloadHash: hashEntitlementAdminAction(record) })
  })
}

test('an old audited writer cannot commit without reconciliation; the current Admin closes both projections', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const binding = executionBinding(f.accountId),
    policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  expect((await policies.resolve(binding, f.clock)).multiplayer.allowed).toBe(true)
  const before = await rig.db
    .sql`select source_kind,source_id,source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_kind,source_id`
  for (const item of f.fulfillment.items) {
    const row = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
      `payment:${f.source.id}:${item.productId}`,
    )
    if (!row) throw new Error('Missing controlled entitlement')
    expect(await sqlRejection(legacyAuditedRevoke(f, row.id))).toMatchObject({
      constraint: 'entitlement_access_reconciliation_current',
    })
  }
  const decisions = await policies.resolve(binding, f.clock)
  expect(decisions.multiplayer.allowed).toBe(true)
  expect(
    await rig.db
      .sql`select source_kind,source_id,source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_kind,source_id`,
  ).toEqual(before)
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, f.clock),
    new DrizzleEntitlementRepository(connection.db),
  )
  for (const item of f.fulfillment.items) {
    const row = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
      `payment:${f.source.id}:${item.productId}`,
    )
    if (!row) throw new Error('Missing controlled entitlement')
    await admin.execute({ id: row.id, actorId: randomUUID(), action: 'revoke' })
  }
  expect((await policies.resolve(binding, f.clock)).multiplayer.reason).toBe('ACCESS_ENDED')
})

test('an old audited writer cannot silently replace a manual restoration; the current Admin revokes it atomically', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, f.clock),
    new DrizzleEntitlementRepository(connection.db),
  )
  const ids: string[] = []
  for (const item of f.fulfillment.items) {
    const row = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
      `payment:${f.source.id}:${item.productId}`,
    )
    if (!row) throw new Error('Missing controlled entitlement')
    ids.push(row.id)
    await admin.execute({ id: row.id, actorId: randomUUID(), action: 'revoke' })
  }
  f.setClock(Date.parse(f.input.observation.observedAt) + 15000)
  await admin.execute({
    id: ids[0]!,
    actorId: randomUUID(),
    action: 'extend',
    expiresAt: new Date(f.clock().getTime() + 3600000),
  })
  const binding = executionBinding(f.accountId),
    policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  expect((await policies.resolve(binding, f.clock)).multiplayer.allowed).toBe(true)
  f.setClock(f.clock().getTime() + 1)
  expect(await sqlRejection(legacyAuditedRevoke(f, ids[0]!))).toMatchObject({
    constraint: 'entitlement_access_reconciliation_current',
  })
  expect((await policies.resolve(binding, f.clock)).multiplayer.allowed).toBe(true)
  await admin.execute({ id: ids[0]!, actorId: randomUUID(), action: 'revoke' })
  const decision = await policies.resolve(binding, f.clock)
  expect(decision.multiplayer.allowed).toBe(false)
  // Closing the manual window does not renew the expired financial evidence.
  expect(decision.multiplayer.reason).toBe('SERVICE_UNAVAILABLE')
})

test('an outdated Admin dependency cannot create hosting uncertainty when original benefits explicitly exclude it', async () => {
  const f = await fixture({ hosting: 'none' })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, f.clock),
    new DrizzleEntitlementRepository(connection.db),
  )
  for (const item of f.fulfillment.items) {
    const row = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
      `payment:${f.source.id}:${item.productId}`,
    )
    if (!row) throw new Error('Missing controlled entitlement')
    expect(await sqlRejection(legacyAuditedRevoke(f, row.id))).toMatchObject({
      constraint: 'entitlement_access_reconciliation_current',
    })
    await admin.execute({ id: row.id, actorId: randomUUID(), action: 'revoke' })
  }
  const decision = await new DrizzleStudioHostingPolicyRepository(connection.db).resolve(
    executionBinding(f.accountId),
    f.clock,
  )
  expect(decision.individual.reason).toBe('HOSTING_UNAVAILABLE')
  expect(decision.multiplayer.reason).toBe('HOSTING_UNAVAILABLE')
})

test('an Admin restoration immediately publishes its own finite authority while the stored financial proof remains expired', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, f.clock),
    new DrizzleEntitlementRepository(connection.db),
  )
  const ids: string[] = []
  for (const item of f.fulfillment.items) {
    const entitlement = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
      `payment:${f.source.id}:${item.productId}`,
    )
    if (!entitlement) throw new Error('Missing controlled purchased entitlement')
    ids.push(entitlement.id)
    await admin.execute({ id: entitlement.id, actorId: randomUUID(), action: 'revoke' })
  }
  f.setClock(Date.parse(f.input.observation.observedAt) + 15000)
  const monetaryBefore = await rig.db
    .sql`select source_version,source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`
  const requested = new Date(f.clock().getTime() + 6 * 3600000)
  await admin.execute({
    id: ids[0]!,
    actorId: randomUUID(),
    action: 'extend',
    expiresAt: requested,
  })
  const decision = await new DrizzleStudioHostingPolicyRepository(connection.db).resolve(
    executionBinding(f.accountId),
    f.clock,
  )
  expect(decision.multiplayer.allowed).toBe(true)
  expect(decision.multiplayer.effectiveEnd).toBe(requested.toISOString())
  expect(
    await rig.db
      .sql`select source_version,source_observed_at from members.financial_entitlement_source_heads where source_id=${f.source.id}`,
  ).toEqual(monetaryBefore)
})

test('Admin hosting reaction rolls back entitlement, audit, source heads and epoch when its policy outbox fails', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const binding = executionBinding(f.accountId)
  const policies = new DrizzleStudioHostingPolicyRepository(connection.db)
  await policies.resolve(binding, f.clock)
  const repository = new DrizzleEntitlementRepository(connection.db)
  const row = await repository.findByIdempotencyKey(
    `payment:${f.source.id}:${f.fulfillment.items[0]!.productId}`,
  )
  if (!row) throw new Error('Missing controlled entitlement')
  const sourcesBefore = await rig.db
    .sql`select source_kind,source_id,source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_kind,source_id`
  const projectionBefore = await rig.db
    .sql`select rights_epoch,projection_hash,single_player_allowed,multiplayer_allowed from members.studio_hosting_projection where profile_id=${binding.profileId}`
  const outboxBefore = await rig.db
    .sql`select event_id from members.hosting_outbox where aggregate_id=${binding.profileId} order by aggregate_version`
  await rig.db.sql.unsafe(`create table members.test_admin_policy_failures(profile_id uuid primary key);
    create function members.test_reject_admin_policy() returns trigger language plpgsql as $$
      begin if NEW.kind='studio.hosting-policy-changed' and exists(select 1 from members.test_admin_policy_failures where profile_id=NEW.aggregate_id) then
        raise exception 'controlled admin policy outbox failure' using errcode='23514',constraint='test_admin_policy_outbox_failure'; end if; return NEW; end; $$;
    create trigger test_reject_admin_policy before insert on members.hosting_outbox for each row execute function members.test_reject_admin_policy();`)
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, f.clock),
    new DrizzleEntitlementRepository(connection.db),
  )
  try {
    await rig.db.sql`insert into members.test_admin_policy_failures values (${binding.profileId})`
    expect(
      await sqlRejection(admin.execute({ id: row.id, actorId: randomUUID(), action: 'revoke' })),
    ).toEqual({ code: '23514', constraint: 'test_admin_policy_outbox_failure' })
    const retained = await repository.findById(row.id)
    expect(retained?.status).toBe('active')
    expect(retained?.version).toBe(row.version)
    expect(
      await rig.db
        .sql`select id from members.entitlement_admin_actions where entitlement_id=${row.id}`,
    ).toHaveLength(0)
    expect(
      await rig.db
        .sql`select source_kind,source_id,source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_kind,source_id`,
    ).toEqual(sourcesBefore)
    expect(
      await rig.db
        .sql`select rights_epoch,projection_hash,single_player_allowed,multiplayer_allowed from members.studio_hosting_projection where profile_id=${binding.profileId}`,
    ).toEqual(projectionBefore)
    expect(
      await rig.db
        .sql`select event_id from members.hosting_outbox where aggregate_id=${binding.profileId} order by aggregate_version`,
    ).toEqual(outboxBefore)
  } finally {
    await rig.db.sql.unsafe(`drop trigger if exists test_reject_admin_policy on members.hosting_outbox;
      drop function if exists members.test_reject_admin_policy(); drop table if exists members.test_admin_policy_failures;`)
  }
  await admin.execute({ id: row.id, actorId: randomUUID(), action: 'revoke' })
  expect((await repository.findById(row.id))?.status).toBe('revoked')
  const [invalidated] = await rig.db
    .sql`select rights_epoch,multiplayer_allowed,recheck_at from members.studio_hosting_projection where profile_id=${binding.profileId}`
  expect(invalidated?.multiplayer_allowed).toBe(false)
  expect(new Date(invalidated!.recheck_at).getTime()).toBe(f.clock().getTime())
  // The untouched product is an independent, actual purchased authority. Cache invalidation
  // must cause a new calculation, never suppress that valid source.
  expect((await policies.resolve(binding, f.clock)).multiplayer.allowed).toBe(true)
})

test('actual financial snapshot, head, receipt and prepared grant commit together; fresh replay keeps the version', async () => {
  const f = await fixture()
  const first = await f.unit.run(f.input, (scope) => f.apply(scope))
  expect(first.outcome).toBe('applied')
  expect(first.value?.granted).toBe(2)
  const replay = await f.unit.run(f.input, (scope) => f.apply(scope))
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
    (await f.unit.run({ ...f.input, observation: fresh }, (scope) => f.apply(scope))).outcome,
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
  expect((await f.unit.run(f.input, (scope) => f.apply(scope))).value?.granted).toBe(2)
})

test('a later fulfillment marker cannot bypass access completeness when the financial head was already registered', async () => {
  const f = await fixture()
  // Historical partial writer: real original SQL receipts, but its completion marker was omitted.
  // Financial evidence is still supplied by the actual Payments journal, never by this fixture.
  await new DrizzleGrantEntitlementUnitOfWork(connection.db).run(f.accountId, (scope) =>
    f.prepared.apply({
      ...scope,
      contracts: {
        find: scope.contracts.find.bind(scope.contracts),
        capture: scope.contracts.capture.bind(scope.contracts),
        async markFulfilled() {},
      },
    }),
  )
  const unregistered = await rig.db.sql`select p.* from members.entitlements e
    cross join lateral members.inspect_entitlement_access_projection(e.user_id,e.id,${new Date().toISOString()}::timestamptz) p
    where e.user_id=${f.accountId}`
  expect(unregistered).toHaveLength(2)
  expect(
    unregistered.every(
      (p) => p.classification === 'unregistered' && !p.licensed_current && !p.manual_current,
    ),
  ).toBe(true)
  await f.unit.run(f.input, async (scope) => {
    await scope.contracts.capture(f.contract.proposal)
  })
  expect(
    await rig.db
      .sql`select 1 from members.financial_entitlement_source_heads where source_id=${f.source.id}`,
  ).toHaveLength(1)
  const missingProjections = await rig.db.sql`select p.* from members.entitlements e
    cross join lateral members.inspect_entitlement_access_projection(e.user_id,e.id,${new Date().toISOString()}::timestamptz) p
    where e.user_id=${f.accountId}`
  expect(missingProjections).toHaveLength(2)
  const unavailable = await rig.db.sql`select w.*,
    members.projected_entitlement_access_active(e.user_id,e.id,${new Date().toISOString()}::timestamptz) as active
    from members.entitlements e cross join lateral members.projected_entitlement_access_window(
      e.user_id,e.id,${new Date().toISOString()}::timestamptz) w where e.user_id=${f.accountId}`
  expect(unavailable).toHaveLength(2)
  expect(
    unavailable.every(
      (w) => w.status === 'review' && !w.active && w.starts_at === null && w.ends_at === null,
    ),
  ).toBe(true)
  expect(
    missingProjections.every(
      (p) =>
        p.classification === 'financial' &&
        !p.licensed_current &&
        !p.manual_current &&
        p.reason === 'access-projection-unavailable',
    ),
  ).toBe(true)
  expect(
    await rig.db.sql`select 1 from members.entitlements where user_id=${f.accountId}`,
  ).toHaveLength(2)
  expect(
    await sqlRejection(
      new DrizzlePurchaseContractRepository(connection.db).markFulfilled(
        f.accountId,
        f.source,
        f.contract.contractHash,
      ),
    ),
  ).toMatchObject({ code: '23514', constraint: 'entitlement_access_reconciliation_required' })
  const contract = await new DrizzlePurchaseContractRepository(connection.db).find(
    f.accountId,
    f.source,
  )
  expect(contract?.fulfilledAt).toBeNull()
  expect((await f.unit.run(f.input, (scope) => f.apply(scope))).value?.granted).toBe(0)
  expect(
    await rig.db
      .sql`select 1 from members.entitlement_access_reconciliations where account_id=${f.accountId}`,
  ).toHaveLength(2)
})

test('real Payments evidence and a stored stacked purchase anchor produce the original six-month window', async () => {
  const first = await fixture()
  await first.unit.run(first.input, (scope) => first.apply(scope))
  const second = await fixture({
    accountId: first.accountId,
    fulfillment: { ...first.fulfillment, stackOnActiveSameOffer: true },
  })
  const result = await second.unit.run(second.input, async (scope) => {
    await second.prepared.apply(scope)
    await scope.normalizeRights()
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
  const third = await fixture({
    accountId: first.accountId,
    fulfillment: { ...first.fulfillment, stackOnActiveSameOffer: true },
  })
  await third.unit.run(third.input, (scope) => third.apply(scope))
  // The unit deliberately records at observation +100ms. The wall clock can still precede that
  // receipt on a fast runner; all readers use the same controlled, already-recorded instant.
  const readAt = new Date(
    Math.max(first.clock().getTime(), second.clock().getTime(), third.clock().getTime()),
  )
  const beforeRecord = await rig.db.sql`select p.reason from members.entitlements e
    cross join lateral members.inspect_entitlement_access_projection(e.user_id,e.id,${new Date(third.clock().getTime() - 1).toISOString()}::timestamptz) p
    where e.user_id=${first.accountId} and e.source_id=${third.source.id}`
  expect(beforeRecord).toHaveLength(2)
  expect(beforeRecord.every((p) => p.reason === 'access-observation-unavailable')).toBe(true)
  const future = await rig.db.sql`select e.snapshot,w.*,
    members.projected_entitlement_access_active(e.user_id,e.id,${readAt.toISOString()}::timestamptz) as active
    from members.entitlements e cross join lateral members.projected_entitlement_access_window(
      e.user_id,e.id,${readAt.toISOString()}::timestamptz) w
    where e.user_id=${first.accountId} and e.source_id in (${second.source.id},${third.source.id})
    and e.product_id=${first.fulfillment.items[0]!.productId} order by e.snapshot->>'accessStartsAt'`
  expect(future).toHaveLength(2)
  expect(future.map((w) => w.snapshot.accessStartsAt)).toEqual([
    '2027-05-29T10:00:00.000Z',
    '2027-11-29T10:00:00.000Z',
  ])
  expect(
    future.every(
      (w) => w.status === 'inactive' && !w.active && w.starts_at === null && w.ends_at === null,
    ),
  ).toBe(true)
  const reader = new DrizzleEntitlementAccessReader(connection.db, first.accountId),
    course = await reader.resolveCourse('studio-0', readAt)
  expect(course.status).toBe('active')
  if (course.status !== 'active') throw new Error('Actual paid course must remain active')
  expect(course.window).toEqual({
    startsAt: '2026-11-29T10:00:00.000Z',
    endsAt: '2028-05-29T10:00:00.000Z',
  })
  expect(course.entitlement.toSnapshot().sourceId).toBe(first.source.id)
  expect(course.entitlement.expiresAt?.toISOString()).toBe('2027-05-29T10:00:00.000Z')
  expect(course.entitlement.resolution).toMatchObject({
    status: 'active',
    window: { endsAt: '2027-05-29T10:00:00.000Z' },
  })
  const courseHttp = buildApp({
    now: readAt,
    courseAccessEntitlements: new DrizzleEntitlementRepository(connection.db),
    courseCardEntitlements: new DrizzleEntitlementRepository(connection.db),
  })
  seedSampleCourse(courseHttp.courses, 'studio-0', 'published', 'kids')
  const parentCourse = courseHttp.courses.courses.find((item) => item.slug === 'studio-0')
  if (!parentCourse) throw new Error('Expected the recorded course fixture')
  parentCourse.learner = 'parents'
  const courseResponse = await courseHttp.app.handle(
    new Request('http://local/members/courses/studio-0?audience=kids', {
      headers: { 'x-auth-user-id': first.accountId },
    }),
  )
  expect(courseResponse.status).toBe(200)
  expect((await courseResponse.json()).access.expiresAt).toBe('2028-05-29T10:00:00.000Z')
  const cardResponse = await courseHttp.app.handle(
    new Request('http://local/members/courses?audience=kids&learner=parents', {
      headers: { 'x-auth-user-id': first.accountId },
    }),
  )
  expect(cardResponse.status).toBe(200)
  const cards = await cardResponse.json()
  expect(cards.courses).toHaveLength(1)
  expect(cards.courses[0].access.expiresAt).toBe('2028-05-29T10:00:00.000Z')
  const batch = await reader.resolveCourses(['studio-0', 'studio-0', 'absent-course'], readAt)
  expect(batch.size).toBe(2)
  const batchedCourse = batch.get('studio-0')
  expect(batchedCourse?.status).toBe('active')
  if (batchedCourse?.status !== 'active') throw new Error('Expected the proved batched course')
  expect(batchedCourse.window).toEqual(course.window)
  expect(batchedCourse.entitlement.id).toBe(course.entitlement.id)
  expect(batch.get('absent-course')).toEqual({
    status: 'inactive',
    reason: 'no-course-entitlement',
  })
  await expect(reader.resolveCourses(['invalid\0slug'], readAt)).rejects.toMatchObject({
    code: 'ENTITLEMENT_ACCESS_UNAVAILABLE',
  })
  await expect(
    reader.resolveCourses(
      Array.from({ length: 4097 }, (_, index) => `course-${index}`),
      readAt,
    ),
  ).rejects.toMatchObject({ code: 'ENTITLEMENT_ACCESS_UNAVAILABLE' })

  expect(
    (
      await new DrizzleEntitlementRepository(connection.db).findById(course.entitlement.id)
    )?.expiresAt?.toISOString(),
  ).toBe('2027-05-29T10:00:00.000Z')
  const continuation = await reader.resolveCourse('studio-0', new Date('2027-11-29T10:00:00.000Z'))
  expect(continuation.status).toBe('active')
  if (continuation.status !== 'active')
    throw new Error('Future paid continuation must reopen at its actual start')
  expect(continuation.entitlement.toSnapshot().sourceId).toBe(third.source.id)
  expect(continuation.window).toEqual(course.window)
  expect(await reader.resolveCourse('studio-0', new Date('2028-05-29T10:00:00.000Z'))).toEqual({
    status: 'inactive',
    reason: 'outside-current-window',
  })
})

test('grant, financial inbox and hosting projection share one transaction with rollback of the rights epoch and outbox', async () => {
  const f = await fixture({ multiplayer: true })
  const binding: PublicationBinding = {
    publicationId: randomUUID(),
    revision: 'a'.repeat(64),
    accountId: f.accountId,
    profileId: randomUUID(),
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'public', id: null },
  }
  const rejected = await applicationRejection(
    f.unit.run(f.input, async (scope) => {
      await f.prepared.apply(scope)
      expect((await scope.normalizeRights()).hosting).toHaveLength(2)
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
      .sql`select source_id from members.studio_hosting_source_heads where account_id=${f.accountId}`,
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
    await scope.normalizeRights()
    return scope.hosting.project(binding)
  })
  expect(committed.value?.multiplayer.rightsEpoch).toBe(1)
  expect(
    await rig.db
      .sql`select event_id from members.hosting_outbox where aggregate_id=${binding.profileId}`,
  ).toHaveLength(1)
  const replay = await f.unit.run(f.input, async (scope) => {
    await scope.normalizeRights()
    return scope.hosting.project(binding)
  })
  expect(replay.value?.multiplayer.rightsEpoch).toBe(1)
  const heads = await rig.db
    .sql`select source_kind,source_version,status from members.studio_hosting_source_heads where account_id=${f.accountId}`
  expect(heads).toHaveLength(2)
  expect(
    heads.every(
      (head) =>
        head.source_kind === 'purchase' &&
        Number(head.source_version) === 1 &&
        head.status === 'resolved',
    ),
  ).toBe(true)
})

test('actual financial normalization preserves the explicit false benefit and records missing benefits as review', async () => {
  for (const hosting of ['none', 'missing'] as const) {
    const f = await fixture({ hosting })
    const result = await f.unit.run(f.input, async (scope) => {
      await f.prepared.apply(scope)
      return scope.normalizeRights()
    })
    expect(result.value?.hosting).toHaveLength(2)
    expect(result.value?.access).toHaveLength(2)
    expect(
      result.value?.access.every(
        (entry) => entry.licensed === 'resolved' && entry.manual === 'none',
      ),
    ).toBe(true)
    expect(
      result.value?.hosting.every(
        (source) => source.status === (hosting === 'none' ? 'resolved' : 'review'),
      ),
    ).toBe(true)
    const rows = await rig.db
      .sql`select snapshot from members.studio_hosting_source_snapshots where account_id=${f.accountId}`
    expect(rows).toHaveLength(2)
    if (hosting === 'none')
      expect(rows.every((row) => row.snapshot.resolution.intervals.length === 0)).toBe(true)
    else
      expect(
        rows.every(
          (row) =>
            row.snapshot.resolution.reason === 'benefits-unresolved' &&
            !('intervals' in row.snapshot.resolution),
        ),
      ).toBe(true)
    const actual = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
      `payment:${f.source.id}:${f.fulfillment.items[0]!.productId}`,
    )
    if (!actual) throw new Error('Actual course receipt missing')
    const until = new Date(f.clock().getTime() + 3_600_000)
    await new ManageEntitlementService(
      new DrizzleEntitlementAdminUnitOfWork(connection.db, f.clock),
      new DrizzleEntitlementRepository(connection.db),
    ).execute({ id: actual.id, actorId: randomUUID(), action: 'extend', expiresAt: until })
    const [projected] = await rig.db
      .sql`select h.admin_version,l.status as licensed,m.status as manual,m.interval_count as manual_count,
        (select max(ends_at) from members.entitlement_access_intervals where definition_hash=h.licensed_definition_hash) as licensed_end
      from members.entitlement_access_heads h
      join members.entitlement_access_definitions l on l.definition_hash=h.licensed_definition_hash
      join members.entitlement_access_definitions m on m.definition_hash=h.manual_definition_hash where h.entitlement_id=${actual.id}`
    expect(Number(projected?.admin_version)).toBe(1)
    expect(projected).toMatchObject({ licensed: 'resolved', manual: 'resolved', manual_count: 1 })
    expect(new Date(String(projected?.licensed_end)).getTime()).toBeGreaterThan(until.getTime())
  }
})

test('derived Kids and adult permanent Mural visitors do not become hosting rights or invalidate a complete contract', async () => {
  for (const visitorAudience of ['kids', 'adult'] as const) {
    const f = await fixture({ visitorAudience })
    const result = await f.unit.run(f.input, async (scope) => {
      await f.prepared.apply(scope)
      return scope.normalizeRights()
    })
    expect(result.value?.hosting).toHaveLength(3)
    const ent = await rig.db
      .sql`select product_id from members.entitlements where user_id=${f.accountId}`
    expect(ent).toHaveLength(4)
    expect(
      ent.some((row) => row.product_id === MURAL_GIFT_ACCESS[visitorAudience].visitorProductId),
    ).toBe(true)
    const snapshots = await rig.db
      .sql`select snapshot from members.studio_hosting_source_snapshots where account_id=${f.accountId}`
    expect(snapshots.filter((row) => row.snapshot.resolution.intervals.length === 0)).toHaveLength(
      1,
    )
  }
})

test('real Admin revocation and shorter restoration produce separate manual authority that survives a real recorded refund', async () => {
  const f = await fixture({ multiplayer: true, offerSlug: 'plano-familia-codigo-6-meses' }),
    cut = f.clock().getTime(),
    release = cut + 1,
    requested = new Date(release + 86400000)
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    await scope.normalizeRights()
  })
  const payerRepository = new DrizzleEntitlementRepository(connection.db)
  expect(await payerRepository.listCodePlanPayerAccounts([f.accountId], f.clock())).toEqual([
    f.accountId,
  ])
  const item = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
    `payment:${f.source.id}:${f.fulfillment.items[0]?.productId}`,
  )
  if (!item) throw new Error('Controlled actual entitlement missing')
  let adminTime = new Date(cut)
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, () => adminTime),
    new DrizzleEntitlementRepository(connection.db),
  )
  const actorId = randomUUID()
  await admin.execute({ id: item.id, actorId, action: 'revoke' })
  adminTime = new Date(release)
  await admin.execute({ id: item.id, actorId, action: 'extend', expiresAt: requested })
  // These explicit controlled Admin instants follow the prior normalization. Wait only
  // until the actual money authority reaches them before asking for its next observation.
  await moneyConnection.sql`select pg_sleep(greatest(0,extract(epoch from (${new Date(release).toISOString()}::timestamptz-clock_timestamp()))))`
  const fresh = await f.journal.resolveCurrent(f.input.requested, f.input.expectedConsumerId)
  f.setClock(Date.parse(fresh.observedAt) + 100)
  await f.unit.run({ ...f.input, observation: fresh }, (scope) => scope.normalizeRights())
  const manualId = `entitlement-admin:${item.id}`,
    financialId = `${f.source.id}:entitlement:${item.id}`
  const [money] = await rig.db
    .sql`select s.snapshot from members.studio_hosting_source_heads h join members.studio_hosting_source_snapshots s using(source_kind,source_id,source_version) where h.source_id=${financialId}`
  expect(money?.snapshot.resolution.intervals[0].endsAt).toBe(new Date(cut).toISOString())
  const [manualBefore] = await rig.db
    .sql`select s.snapshot from members.studio_hosting_source_heads h join members.studio_hosting_source_snapshots s using(source_kind,source_id,source_version) where h.source_id=${manualId}`
  expect(manualBefore?.snapshot.resolution.intervals[0].endsAt).toBe(requested.toISOString())
  const payment = await f.payments.findById(f.source.id)
  if (!payment) throw new Error('Controlled actual payment missing')
  payment.refund({ refundedAt: await financialInstant(f) })
  await f.payments.save(payment)
  const current = await f.journal.observe(f.source, f.input.expectedConsumerId),
    observation = await f.journal.resolveCurrent(current.reference, f.input.expectedConsumerId)
  f.setClock(Date.parse(observation.observedAt) + 100)
  await f.unit.run({ ...f.input, requested: current.reference, observation }, (scope) =>
    scope.normalizeRights(),
  )
  const [manualAfter] = await rig.db
    .sql`select s.snapshot from members.studio_hosting_source_heads h join members.studio_hosting_source_snapshots s using(source_kind,source_id,source_version) where h.source_id=${manualId}`
  expect(manualAfter?.snapshot).toEqual(manualBefore?.snapshot)
  expect(await payerRepository.listCodePlanPayerAccounts([f.accountId], f.clock())).toEqual([])
  expect(
    await payerRepository.latestActiveFixedExpiry(f.accountId, f.fulfillment.offerSlug, f.clock()),
  ).toBeNull()
  expect(
    (await payerRepository.readAccessByIds(f.accountId, [item.id], f.clock()))
      .get(item.id)
      ?.isActiveAt(f.clock()),
  ).toBe(true)
  const binding: PublicationBinding = {
    publicationId: randomUUID(),
    revision: 'a'.repeat(64),
    accountId: f.accountId,
    profileId: randomUUID(),
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'public', id: null },
  }
  const decision = await new DrizzleStudioHostingPolicyRepository(connection.db).resolve(
    binding,
    f.clock,
  )
  expect(decision.multiplayer.allowed).toBe(true)
  expect(decision.multiplayer.effectiveEnd).toBe(requested.toISOString())
})

test('a currently revoked row without actual Admin or matching financial revoke proof is review, not paid permission', async () => {
  const f = await fixture({ multiplayer: true })
  const result = await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    for (const item of f.fulfillment.items) {
      const row = await scope.entitlements.findByIdempotencyKey(
        `payment:${f.source.id}:${item.productId}`,
      )
      if (!row) throw new Error('Controlled entitlement missing')
      row.revoke(f.clock())
      await scope.entitlements.update(row)
    }
    return scope.normalizeRights()
  })
  expect(result.value?.hosting.every((source) => source.status === 'review')).toBe(true)
})

test('a status-only reactivation cannot clear an unexplained administrative history or revive old money', async () => {
  const f = await fixture({ multiplayer: true })
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    for (const item of f.fulfillment.items) {
      const row = await scope.entitlements.findByIdempotencyKey(
        `payment:${f.source.id}:${item.productId}`,
      )
      if (!row) throw new Error('Controlled entitlement missing')
      row.revoke(new Date(Date.parse(f.input.observation.observedAt) - 500))
      await scope.entitlements.update(row)
    }
    await scope.normalizeRights()
  })
  const result = await f.unit.run(f.input, async (scope) => {
    for (const item of f.fulfillment.items) {
      const row = await scope.entitlements.findByIdempotencyKey(
        `payment:${f.source.id}:${item.productId}`,
      )
      if (!row) throw new Error('Controlled entitlement missing')
      row.reactivate(new Date(f.clock().getTime() + 86400000), f.clock())
      await scope.entitlements.update(row)
    }
    return scope.normalizeRights()
  })
  expect(result.value?.hosting.every((source) => source.status === 'review')).toBe(true)
  // A different later refund cannot retroactively explain an earlier unknown interruption.
  const requested = new Date(f.clock().getTime() + 6 * 3600000),
    admin = new ManageEntitlementService(
      new DrizzleEntitlementAdminUnitOfWork(connection.db, f.clock),
      new DrizzleEntitlementRepository(connection.db),
    )
  for (const item of f.fulfillment.items) {
    const row = await new DrizzleEntitlementRepository(connection.db).findByIdempotencyKey(
      `payment:${f.source.id}:${item.productId}`,
    )
    if (!row) throw new Error('Controlled entitlement missing')
    await admin.execute({
      id: row.id,
      actorId: randomUUID(),
      action: 'extend',
      expiresAt: requested,
    })
  }
  const manual = await f.unit.run(f.input, (scope) => scope.normalizeRights())
  expect(
    manual.value?.hosting
      .filter((source) => source.source.kind === 'purchase')
      .every((source) => source.status === 'review'),
  ).toBe(true)
  expect(manual.value?.hosting.filter((source) => source.source.kind === 'manual')).toHaveLength(2)
  const binding: PublicationBinding = {
    publicationId: randomUUID(),
    revision: 'a'.repeat(64),
    accountId: f.accountId,
    profileId: randomUUID(),
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'public', id: null },
  }
  const decision = await new DrizzleStudioHostingPolicyRepository(connection.db).resolve(
    binding,
    f.clock,
  )
  expect(decision.multiplayer.effectiveEnd).toBe(requested.toISOString())
  const payment = await f.payments.findById(f.source.id),
    refundedAt = await financialInstant(f)
  if (!payment) throw new Error('Controlled actual payment missing')
  payment.refund({ refundedAt })
  await f.payments.save(payment)
  const latest = await f.journal.observe(f.source, f.input.expectedConsumerId),
    observation = await f.journal.resolveCurrent(latest.reference, f.input.expectedConsumerId)
  f.setClock(Date.parse(observation.observedAt) + 100)
  const afterRefund = await f.unit.run(
    { ...f.input, requested: latest.reference, observation },
    async (scope) => {
      for (const item of f.fulfillment.items) {
        const row = await scope.entitlements.findByIdempotencyKey(
          `payment:${f.source.id}:${item.productId}`,
        )
        if (!row) throw new Error('Controlled entitlement missing')
        row.revoke(refundedAt)
        await scope.entitlements.update(row)
      }
      return scope.normalizeRights()
    },
  )
  expect(
    afterRefund.value?.hosting
      .filter((source) => source.source.kind === 'purchase')
      .every((source) => source.status === 'review'),
  ).toBe(true)
})

test('a fresh financial refund can explain the same recorded interruption without inventing an Admin action', async () => {
  const f = await fixture(),
    refundedAt = new Date(Date.parse(f.input.observation.observedAt) - 500)
  await f.unit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    for (const item of f.fulfillment.items) {
      const row = await scope.entitlements.findByIdempotencyKey(
        `payment:${f.source.id}:${item.productId}`,
      )
      if (!row) throw new Error('Controlled entitlement missing')
      row.revoke(refundedAt)
      await scope.entitlements.update(row)
    }
    const pending = await scope.normalizeRights()
    expect(pending.hosting.every((source) => source.status === 'review')).toBe(true)
  })
  const payment = await f.payments.findById(f.source.id)
  if (!payment) throw new Error('Controlled actual payment missing')
  payment.refund({ refundedAt })
  await f.payments.save(payment)
  const latest = await f.journal.observe(f.source, f.input.expectedConsumerId),
    observation = await f.journal.resolveCurrent(latest.reference, f.input.expectedConsumerId)
  f.setClock(Date.parse(observation.observedAt) + 100)
  const resolved = await f.unit.run(
    { ...f.input, requested: latest.reference, observation },
    (scope) => scope.normalizeRights(),
  )
  expect(resolved.value?.hosting.every((source) => source.status === 'resolved')).toBe(true)
  expect(
    await rig.db
      .sql`select id from members.entitlement_admin_actions where owner_id=${f.accountId}`,
  ).toHaveLength(0)
})

test('all 128 frozen products normalize and project without truncation inside the actual fifteen-second proof lease', async () => {
  const fulfillment: PurchaseFulfillmentSnapshot = {
      version: 1,
      offerId: randomUUID(),
      offerSlug: `large-${randomUUID()}`,
      advertisedAccessDays: null,
      items: Array.from({ length: 128 }, (_, index) => ({
        productId: randomUUID(),
        sku: `large-${index}`,
        name: 'Controlled product',
        kind: 'tool',
        isPrimary: index === 0,
        fulfillment: {
          accessType: 'course',
          courseRef: `large-${index}`,
          studioHosting: { version: 1, singlePlayer: true, multiplayer: false },
        },
      })),
    },
    f = await fixture({ fulfillment })
  const actualClockUnit = new DrizzleFinancialSourceUnitOfWork(connection.db, () => new Date())
  const result = await actualClockUnit.run(f.input, async (scope) => {
    await f.prepared.apply(scope)
    const sources = await scope.normalizeRights()
    return { sources, policy: await scope.hosting.project(executionBinding(f.accountId)) }
  })
  const elapsedFromObservation = Date.now() - Date.parse(f.input.observation.observedAt)
  expect(elapsedFromObservation).toBeLessThan(15000)
  console.info(
    `financial-capacity: 128 products committed ${elapsedFromObservation}ms after the original observation`,
  )
  expect(result.value?.sources.hosting).toHaveLength(128)
  expect(result.value?.policy.individual.allowed).toBe(true)
  expect(result.value?.policy.multiplayer.allowed).toBe(false)
  expect(result.value?.policy.individual.recheckAt).toBe(
    new Date(Date.parse(f.input.observation.observedAt) + 15000).toISOString(),
  )
  const [count] = await rig.db
    .sql`select count(*)::int as total from members.studio_hosting_source_heads where account_id=${f.accountId}`
  expect(count?.total).toBe(128)
}, 20_000)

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
  await f.unit.run(f.input, (scope) => f.apply(scope))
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
  expect((await f.unit.run(f.input, (scope) => f.apply(scope))).value?.granted).toBe(2)
})

test('newer refunded source prevents an old paid callback; an unseen pending version is recorded obsolete', async () => {
  const f = await fixture()
  await f.unit.run(f.input, (scope) => f.apply(scope))
  const payment = await f.payments.findById(f.source.id)
  if (!payment) throw new Error('Controlled payment missing')
  payment.refund({ refundedAt: await financialInstant(f) })
  await f.payments.save(payment)
  const current = await f.journal.observe(f.source, f.input.expectedConsumerId)
  const observation = await f.journal.resolveCurrent(current.reference, f.input.expectedConsumerId)
  f.setClock(Date.parse(observation.observedAt) + 100)
  await f.unit.run({ ...f.input, requested: current.reference, observation }, async (scope) => {
    // Apply the actual original refund and normalize both rights in this same commit.
    for (const item of f.fulfillment.items) {
      const row = await scope.entitlements.findByIdempotencyKey(
        `payment:${f.source.id}:${item.productId}`,
      )
      if (!row) throw new Error('Controlled entitlement missing')
      row.revoke(new Date(observation.snapshot.facts.captures[0]!.refundedAt!))
      expect(await scope.entitlements.update(row)).toBe(true)
    }
    await scope.normalizeRights()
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
    f.unit.run(f.input, (scope) => f.apply(scope)),
    new DrizzleFinancialSourceUnitOfWork(other.db, f.clock).run(f.input, (scope) => f.apply(scope)),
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
  await f.unit.run(f.input, (scope) => f.apply(scope))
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
        await scope.normalizeRights()
        f.setClock(Date.parse(f.input.observation.observedAt) + 15_000)
      }),
    ),
  ).not.toBeNull()
  expect(
    await rig.db.sql`select id from members.entitlements where user_id=${f.accountId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select source_id from members.studio_hosting_source_heads where account_id=${f.accountId}`,
  ).toHaveLength(0)
  expect(
    await rig.db.sql`select event_id from members.hosting_outbox where aggregate_id=${f.accountId}`,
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
    return f.apply(scope)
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
  await f.unit.run(f.input, (scope) => f.apply(scope))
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
  // Isolate the financial inbox guard before fulfillment creates dependent access-head FKs.
  await f.unit.run(f.input, async (scope) => {
    await scope.contracts.capture(f.contract.proposal)
  })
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
  await f.unit.run(f.input, (scope) => f.apply(scope))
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
  await f.unit.run(f.input, (scope) => f.apply(scope))
  const repo = new DrizzleEntitlementRepository(connection.db)
  const item = await repo.findByIdempotencyKey(
    `payment:${f.source.id}:${f.fulfillment.items[0]!.productId}`,
  )
  if (!item) throw new Error('Controlled entitlement missing')
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(connection.db, f.clock),
    new DrizzleEntitlementRepository(connection.db),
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
    expect(rejected.constraint).toBe('entitlement_access_reconciliation_current')
  }
  expect((await repo.findById(item.id))?.expiresAt?.toISOString()).toBe('2028-01-01T00:00:00.000Z')
})

test('natural expiry needs no fake admin action and fenced deletion retains the financial head', async () => {
  const f = await fixture({ paidAt: new Date(Date.now() - 2 * 366 * 86_400_000) })
  await f.unit.run(f.input, (scope) => f.apply(scope))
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
