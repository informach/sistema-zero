import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'
import type { PurchaseFulfillmentSnapshot } from '@sistemazero/core/commerce'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { collectCatalogBenefitsPlan } from '../../../../scripts/multiplayer/catalog-benefits-plan'
import {
  assertDisposableEnvironment,
  buildVerifiedChildEnvironment,
} from '../../../../scripts/multiplayer/test-env'
import { createPurchaseCatalogRig } from '../../../catalog/tests/helpers/purchase-catalog'
import { resolveCharge } from '../../../funnel/src/server/catalog'
import { createPurchasedOfferSnapshot } from '../../../funnel/src/server/purchased-offer-snapshot'
import {
  type GrantEntitlementCommand,
  GrantEntitlementService,
} from '../../../members/src/application/grant-entitlement/grant-entitlement.service'
import { EntitlementAggregate } from '../../../members/src/domain/entitlement/entitlement.aggregate'
import { readPurchasedHostingBenefits } from '../../../members/src/domain/entitlement/hosting-snapshot-benefits'
import {
  capturePurchaseContract,
  PurchaseContractConflictError,
  PurchaseContractInvalidError,
} from '../../../members/src/domain/entitlement/purchase-contract'
import type { PurchaseContractProposal } from '../../../members/src/domain/ports/purchase-contract.port'
import { lockBillingAccount } from '../../../members/src/infrastructure/persistence/drizzle/billing-owner-lock'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleGrantEntitlementUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/grant-entitlement.transaction'
import { createHostingBenefitsAuditConnection } from '../../../members/src/infrastructure/persistence/drizzle/hosting-benefits-audit'
import { hostingInbox } from '../../../members/src/infrastructure/persistence/drizzle/hosting-schema'
import { DrizzlePurchaseContractRepository } from '../../../members/src/infrastructure/persistence/drizzle/purchase-contract.repository'
import { grantProvedFinancialFixture } from '../../../members/tests/fixtures/proved-financial-purchase'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>
let connection: ReturnType<typeof createDbConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    connection = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, {
      max: 4,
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

function fixture(count = 1) {
  const fulfillment: PurchaseFulfillmentSnapshot = {
    version: 1,
    offerId: randomUUID(),
    offerSlug: `mp12-${randomUUID()}`,
    advertisedAccessDays: null,
    items: Array.from({ length: count }, (_, index) => ({
      productId: randomUUID(),
      sku: `studio-${index}`,
      name: `Estúdio ${index}`,
      kind: 'tool',
      isPrimary: index === 0,
      fulfillment: {
        accessType: 'course',
        courseRef: `studio-${index}`,
        studioHosting: { version: 1, singlePlayer: true, multiplayer: false },
      },
    })),
  }
  const command: GrantEntitlementCommand = {
    userId: randomUUID(),
    offerRef: fulfillment.offerSlug,
    paymentId: randomUUID(),
    grantedAt: new Date('2027-01-31T12:00:00Z'),
    purchaseFulfillment: fulfillment,
    purchaseTermsVersion: 'mp12-test-v1',
    accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
  }
  const proposal: PurchaseContractProposal = {
    accountId: command.userId,
    source: { kind: 'payment', id: command.paymentId },
    fulfillment,
    accessPolicy: command.accessPolicy!,
    termsVersion: command.purchaseTermsVersion!,
    billingIntervalMonths: null,
    purchasedAt: command.grantedAt,
  }
  return { command, fulfillment, proposal }
}

function service(newId = randomUUID) {
  return new GrantEntitlementService({
    // A new frozen contract must never consult a live catalog, including while holding locks.
    catalog: {
      async resolveOfferEntitlements() {
        throw new Error('live catalog consulted')
      },
    },
    entitlements: new DrizzleEntitlementRepository(connection.db),
    purchaseContracts: new DrizzlePurchaseContractRepository(connection.db),
    unitOfWork: new DrizzleGrantEntitlementUnitOfWork(connection.db),
    graceDays: 0,
    newId,
  })
}
async function failure(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    return error
  }
  throw new Error('Expected rejection')
}

test('compra congela o conjunto inteiro e false permanece false após edição e reenvio', async () => {
  const { command, fulfillment } = fixture(2)
  const first = await service().execute(command)
  expect(first).toEqual({ offerFound: true, itemsResolved: 2, granted: 2 })
  const contracts = new DrizzlePurchaseContractRepository(connection.db)
  const before = await contracts.find(command.userId, { kind: 'payment', id: command.paymentId })
  fulfillment.items[0]!.fulfillment.studioHosting!.multiplayer = true
  fulfillment.items.push({ ...fulfillment.items[1]!, productId: randomUUID() })
  expect(await failure(service().execute(command))).toBeInstanceOf(PurchaseContractConflictError)
  const replay = await service().execute({
    ...command,
    purchaseFulfillment: undefined,
    purchaseTermsVersion: undefined,
    grantedAt: new Date('2027-02-28T12:00:00Z'),
  })
  expect(replay.granted).toBe(0)
  const after = await contracts.find(command.userId, { kind: 'payment', id: command.paymentId })
  expect(after).toEqual(before)
  expect(after?.fulfilledAt).toBeInstanceOf(Date)
  const rows = await rig.db
    .sql`select snapshot,expires_at from members.entitlements where user_id=${command.userId}`
  expect(rows).toHaveLength(2)
  for (const row of rows) {
    expect(row.snapshot.fulfillment.studioHosting.multiplayer).toBe(false)
    expect(row.snapshot.purchaseContract.contractHash).toBe(before!.contractHash)
    expect(new Date(row.expires_at).toISOString()).toBe('2027-07-31T12:00:00.000Z')
  }
})

test('preparação executa a concessão na mesma transação de uma inbox e conserva a definição após rollback', async () => {
  const { command, fulfillment } = fixture(2),
    eventId = randomUUID()
  const prepared = await service().prepare(command)
  expect(prepared.accountId).toBe(command.userId)
  const source = { kind: 'payment' as const, id: command.paymentId }
  expect(prepared.source).toEqual(source)
  command.grantedAt.setUTCFullYear(2030)
  command.accessPolicy = { mode: 'lifetime', durationValue: null, durationUnit: null }
  fulfillment.items[0]!.fulfillment.studioHosting!.multiplayer = true
  const apply = (interrupt: boolean) =>
    connection.db.transaction(async (tx) => {
      const accountId = await lockBillingAccount(tx, command.userId)
      const result = await prepared.apply({
        accountId,
        clock: () => new Date(),
        entitlements: new DrizzleEntitlementRepository(tx),
        contracts: new DrizzlePurchaseContractRepository(tx),
      })
      await tx.insert(hostingInbox).values({
        eventId,
        source: 'test.prepared-grant',
        aggregateId: command.paymentId,
        sourceVersion: 1,
        payloadHash: 'a'.repeat(64),
        receivedAt: new Date(),
        processedAt: new Date(),
        outcome: 'applied',
      })
      if (interrupt) throw new Error('Controlled interruption after grant and inbox')
      return result
    })
  expect(String(await failure(apply(true)))).toContain(
    'Controlled interruption after grant and inbox',
  )
  expect(
    await rig.db.sql`select id from members.entitlements where user_id=${command.userId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select source_id from members.purchase_fulfillment_contracts where account_id=${command.userId}`,
  ).toHaveLength(0)
  expect(
    await rig.db.sql`select event_id from members.hosting_inbox where event_id=${eventId}`,
  ).toHaveLength(0)
  expect((await apply(false)).granted).toBe(2)
  const rows = await rig.db
    .sql`select snapshot,expires_at from members.entitlements where user_id=${command.userId}`
  expect(rows).toHaveLength(2)
  for (const row of rows) {
    expect(new Date(row.expires_at).toISOString()).toBe('2027-07-31T12:00:00.000Z')
    expect(row.snapshot.fulfillment.studioHosting.multiplayer).toBe(false)
  }
  expect(
    await rig.db.sql`select event_id from members.hosting_inbox where event_id=${eventId}`,
  ).toHaveLength(1)
})

test('operação preparada recusa escopo de outra conta antes de qualquer concessão', async () => {
  const { command } = fixture(),
    prepared = await service().prepare(command)
  const otherAccount = randomUUID()
  const result = await failure(
    new DrizzleGrantEntitlementUnitOfWork(connection.db).run(otherAccount, (scope) =>
      prepared.apply(scope),
    ),
  )
  expect(result).toBeInstanceOf(PurchaseContractConflictError)
  expect(
    await rig.db
      .sql`select id from members.entitlements where user_id in (${command.userId},${otherAccount})`,
  ).toHaveLength(0)
})

test('falha no segundo item reverte contrato, itens e recibo, permitindo nova entrega inteira', async () => {
  const { command } = fixture(2)
  let ids = 0
  const error = await failure(
    service(() => {
      if (++ids === 2) throw new Error('interruption after first item')
      return randomUUID()
    }).execute(command),
  )
  expect(String(error)).toContain('interruption after first item')
  expect(
    await rig.db.sql`select id from members.entitlements where user_id=${command.userId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select source_id from members.purchase_fulfillment_contracts where account_id=${command.userId}`,
  ).toHaveLength(0)
  expect((await service().execute(command)).granted).toBe(2)
})

test('duas renovações antecipadas concorrentes empilham seis meses sem perder dias', async () => {
  const { command, fulfillment } = fixture()
  fulfillment.stackOnActiveSameOffer = true
  command.grantedAt = new Date('2026-01-31T12:00:00.000Z')
  const second = { ...command, paymentId: randomUUID() }
  const catalog = {
    async resolveOfferEntitlements() {
      throw new Error('Frozen purchase must not consult catalog')
    },
  }
  // Each contender normalizes the original paid source before releasing the account lock.
  // An unnormalized legacy receipt cannot be used as the next paid allocation.
  const deliver = (input: GrantEntitlementCommand) =>
    grantProvedFinancialFixture(connection.db, input, catalog)
  const results = await Promise.all([deliver(command), deliver(second)])
  expect(results.map((result) => result.granted)).toEqual([1, 1])
  const rows = await rig.db
    .sql`select snapshot,expires_at from members.entitlements where user_id=${command.userId} order by expires_at`
  expect(rows.map((row) => new Date(row.expires_at).toISOString())).toEqual([
    addUtcCalendarMonths(command.grantedAt, 6).toISOString(),
    addUtcCalendarMonths(command.grantedAt, 12).toISOString(),
  ])
  expect(rows[1]!.snapshot.accessStartsAt).toBe(
    addUtcCalendarMonths(command.grantedAt, 6).toISOString(),
  )
  expect((await service().execute(command)).granted).toBe(0)
})

test('ciclo seguinte recupera itens originais sem usar catálogo e preserva período confirmado', async () => {
  const { command, fulfillment } = fixture(2)
  command.subscription = {
    subscriptionId: randomUUID(),
    intervalMonths: 1,
    billingPeriod: { startsAt: '2027-01-31T12:00:00.000Z', endsAt: '2027-02-28T12:00:00.000Z' },
  }
  command.accessPolicy = { mode: 'billing_cycle', durationValue: null, durationUnit: null }
  await service().execute(command)
  fulfillment.items[0]!.fulfillment.studioHosting!.multiplayer = true
  fulfillment.items.push({ ...fulfillment.items[1]!, productId: randomUUID() })
  const next = {
    ...command,
    paymentId: randomUUID(),
    purchaseFulfillment: undefined,
    purchaseTermsVersion: undefined,
    grantedAt: new Date('2027-02-28T12:00:00Z'),
    subscription: {
      ...command.subscription,
      billingPeriod: { startsAt: '2027-02-28T12:00:00.000Z', endsAt: '2027-03-28T12:00:00.000Z' },
    },
  }
  expect((await service().execute(next)).granted).toBe(2)
  const rows = await rig.db
    .sql`select snapshot,expires_at from members.entitlements where user_id=${command.userId}`
  expect(rows).toHaveLength(2)
  for (const row of rows) {
    expect(row.snapshot.fulfillment.studioHosting.multiplayer).toBe(false)
    expect(new Date(row.expires_at).toISOString()).toBe('2027-03-28T12:00:00.000Z')
  }
})

test('SQL recusa alteração comercial, recibo incompleto e captura sobre fonte legada', async () => {
  const { command, proposal } = fixture()
  const repository = new DrizzlePurchaseContractRepository(connection.db)
  const stored = await repository.capture(proposal)
  expect(
    await sqlRejection(
      rig.db
        .sql`update members.purchase_fulfillment_contracts set terms_version='changed' where source_id=${command.paymentId}`,
    ),
  ).toEqual({ code: '23514', constraint: 'purchase_contract_immutable' })
  expect(
    await sqlRejection(
      repository.markFulfilled(command.userId, proposal.source, stored.contractHash),
    ),
  ).toEqual({ code: '23514', constraint: 'purchase_contract_items_missing' })
  const legacy = fixture()
  const original = new GrantEntitlementService({
    catalog: {
      async resolveOfferEntitlements() {
        return {
          ...legacy.fulfillment,
          advertisedAccessDays: legacy.fulfillment.advertisedAccessDays ?? undefined,
          accessPolicy: legacy.proposal.accessPolicy,
        }
      },
    },
    entitlements: new DrizzleEntitlementRepository(connection.db),
    graceDays: 0,
    newId: randomUUID,
  })
  await original.execute({
    ...legacy.command,
    purchaseFulfillment: undefined,
    purchaseTermsVersion: undefined,
  })
  expect(await sqlRejection(repository.capture(legacy.proposal))).toEqual({
    code: '23514',
    constraint: 'purchase_contract_legacy_source',
  })
})

test('origem global não muda de dono e contrato inválido não produz escrita', async () => {
  const { command, proposal } = fixture()
  const repository = new DrizzlePurchaseContractRepository(connection.db)
  await repository.capture(proposal)
  expect(await failure(repository.find(randomUUID(), proposal.source))).toBeInstanceOf(
    PurchaseContractConflictError,
  )
  expect(
    await failure(repository.capture({ ...proposal, accountId: randomUUID() })),
  ).toBeInstanceOf(PurchaseContractConflictError)
  const invalid = fixture()
  expect(
    await failure(service().execute({ ...invalid.command, purchaseFulfillment: { version: 2 } })),
  ).toBeInstanceOf(PurchaseContractInvalidError)
  expect(
    await rig.db
      .sql`select source_id from members.purchase_fulfillment_contracts where account_id=${invalid.command.userId}`,
  ).toHaveLength(0)
  expect(
    await repository.find(command.userId, {
      kind: 'subscription',
      id: 'old-provider-subscription',
    }),
  ).toBeNull()
})

test('recibo entregue é imutável e exclusão da conta impede ressurgimento da compra', async () => {
  const { command, proposal } = fixture()
  await service().execute(command)
  expect(
    await sqlRejection(
      rig.db
        .sql`update members.purchase_fulfillment_contracts set fulfilled_at=null where source_id=${command.paymentId}`,
    ),
  ).toEqual({ code: '23514', constraint: 'purchase_contract_receipt_immutable' })
  await rig.db
    .sql`insert into members.account_deletion_fences(account_id,created_at) values (${command.userId},now())`
  const blocked = await failure(service().execute(command))
  expect(String(blocked)).toContain('excluída')
  expect(
    await sqlRejection(
      rig.db
        .sql`update members.purchase_fulfillment_contracts set fulfilled_at=fulfilled_at where source_id=${command.paymentId}`,
    ),
  ).toEqual({ code: '23514', constraint: 'purchase_contract_account_fenced' })
  expect(capturePurchaseContract(proposal).contractHash).toMatch(/^[a-f0-9]{64}$/)
})

test('cotação HTTP real congela benefícios antes da edição e oferta avulsa não muda assinatura do mesmo produto', async () => {
  const catalog = await createPurchaseCatalogRig()
  try {
    const key = `studio-${randomUUID()}`
    const product = await catalog.createProduct.execute({
      audience: 'kids',
      sku: key,
      slug: key,
      name: 'Estúdio',
      kind: 'tool',
      status: 'active',
      fulfillment: {
        accessType: 'community',
        courseRef: key,
        studioHosting: { version: 1, singlePlayer: true, multiplayer: true },
      },
    })
    const offer = await catalog.createOffer.execute({
      productId: product.id,
      code: key,
      slug: key,
      name: 'Estúdio · 6 meses',
      priceCents: 9700,
      status: 'active',
      accessMode: 'fixed',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
      content: { studioHosting: { version: 1, singlePlayer: true, multiplayer: false } },
    })
    const subscription = await catalog.createOffer.execute({
      productId: product.id,
      code: `sub-${key}`,
      slug: `sub-${key}`,
      name: 'Assinatura',
      priceCents: 9700,
      status: 'active',
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      accessMode: 'billing_cycle',
    })
    const response = await catalog.request(key)
    expect(response.status).toBe(401)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const disabled = await catalog.appFor(undefined).handle(
      new Request(`http://localhost/catalog/internal/offers/${key}/purchase-quote`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      }),
    )
    expect(disabled.status).toBe(503)
    const publicResponse = await catalog.request(key, { public: true })
    expect(publicResponse.status).toBe(200)
    expect(await publicResponse.json()).not.toHaveProperty('purchaseFulfillment')
    const privateResponse = await catalog.request(key, { token: catalog.token })
    expect(privateResponse.status).toBe(200)
    expect(privateResponse.headers.get('cache-control')).toBe('private, no-store')
    const charge = await resolveCharge(catalog, key)
    if (!charge.ok) throw new Error(charge.code)
    const accepted = createPurchasedOfferSnapshot(charge, { termsVersion: 'mp12-test-v1' })
    expect(accepted.purchaseFulfillment.items[0]!.fulfillment.studioHosting?.multiplayer).toBe(
      false,
    )
    const recurring = await resolveCharge(catalog, subscription.slug)
    if (!recurring.ok) throw new Error(recurring.code)
    expect(recurring.purchaseFulfillment.items[0]!.fulfillment.studioHosting?.multiplayer).toBe(
      true,
    )
    await catalog.updateOffer.execute({
      id: offer.id,
      content: { studioHosting: { version: 1, singlePlayer: true, multiplayer: true } },
    })
    const edited = await resolveCharge(catalog, key)
    if (!edited.ok) throw new Error(edited.code)
    expect(edited.purchaseFulfillment.items[0]!.fulfillment.studioHosting?.multiplayer).toBe(true)
    const { command } = fixture()
    await service().execute({
      ...command,
      offerRef: key,
      purchaseFulfillment: accepted.purchaseFulfillment,
      purchaseTermsVersion: accepted.termsVersion,
    })
    const rows = await rig.db
      .sql`select snapshot from members.entitlements where user_id=${command.userId}`
    expect(rows).toHaveLength(1)
    expect(rows[0]!.snapshot.fulfillment.studioHosting.multiplayer).toBe(false)
    expect(await readPurchasedHostingBenefits(rows[0]!.snapshot)).toMatchObject({
      status: 'resolved',
      source: 'snapshot',
      benefits: { multiplayer: false },
    })

    // Synthetic institutional license is persisted through the real aggregate/repository.
    const entitlementId = randomUUID(),
      licenseProduct = randomUUID(),
      now = new Date('2027-01-01T00:00:00Z')
    const legacy = {
      offerId: offer.id,
      offerSlug: key,
      productId: licenseProduct,
      sku: key,
      name: 'Estúdio',
      kind: 'tool',
      accessType: 'community' as const,
      courseRef: key,
      fulfillment: { accessType: 'community' as const, courseRef: key },
      resolvedAt: now.toISOString(),
    }
    const repository = new DrizzleEntitlementRepository(connection.db)
    expect(
      await repository.save(
        EntitlementAggregate.grant({
          id: entitlementId,
          userId: randomUUID(),
          productId: licenseProduct,
          productKind: 'tool',
          accessType: 'community',
          courseRef: key,
          offerId: offer.id,
          snapshot: legacy,
          sourceKind: 'manual',
          sourceId: `institution:${randomUUID()}:test-license`,
          grantedAt: now,
          expiresAt: new Date('2027-07-01T00:00:00Z'),
          idempotencyKey: randomUUID(),
        }),
      ),
    ).toBe(true)
    const before = await catalog.connection
      .sql`select to_jsonb(o) as offer from catalog.offers o where id=${offer.id}`
    const old = await rig.db
      .sql`select to_jsonb(e) as entitlement from members.entitlements e where id=${entitlementId}`
    const proposed = { version: 1 as const, singlePlayer: true, multiplayer: true }
    const audit = createHostingBenefitsAuditConnection(
      assertDisposableEnvironment(process.env).databaseUrl,
    )
    let plan: Awaited<ReturnType<typeof collectCatalogBenefitsPlan>>
    try {
      expect(
        await sqlRejection(audit.sql`update catalog.offers set name=name where id=${offer.id}`),
      ).toEqual({
        code: '25006',
        constraint: undefined,
      })
      plan = await collectCatalogBenefitsPlan({
        catalog: audit.sql,
        members: audit.sql,
        now,
        selection: {
          version: 1,
          selectionRef: 'synthetic-local-review',
          offers: [{ id: offer.id, benefits: proposed }],
          institutionEntitlements: [{ id: entitlementId, benefits: proposed }],
        },
      })
    } finally {
      await audit.close()
    }
    expect(plan.activation).toBe('not-applied')
    expect(plan.mode).toBe('read-only')
    expect(plan.offers[0]?.decision).toBe('pending-commercial-review')
    expect(plan.institutionEntitlements[0]).toMatchObject({
      originEvidence: 'members-recorded-institution-source',
      requiresInstitutionAuthorityReview: true,
      decision: 'pending-commercial-review',
    })
    const candidate = plan.institutionEntitlements[0]?.legacyMapCandidate
    if (!candidate) throw new Error('Expected explicit legacy candidate')
    expect(
      await readPurchasedHostingBenefits(legacy, {
        version: 1,
        revision: 1,
        decisionRef: 'synthetic-local-review',
        entries: [candidate],
      }),
    ).toMatchObject({ status: 'resolved', source: 'approved-legacy-map' })
    expect(
      await catalog.connection
        .sql`select to_jsonb(o) as offer from catalog.offers o where id=${offer.id}`,
    ).toEqual(before)
    expect(
      await rig.db
        .sql`select to_jsonb(e) as entitlement from members.entitlements e where id=${entitlementId}`,
    ).toEqual(old)
    const workspace = resolve(import.meta.dir, '../../../..'),
      cache = resolve(workspace, '.cache'),
      directory = await mkdtemp(resolve(cache, 'mp12-benefits-plan-'))
    if (dirname(directory) !== cache || !basename(directory).startsWith('mp12-benefits-plan-'))
      throw new Error('Unexpected owned test directory')
    try {
      const selectionFile = resolve(directory, 'selection.json')
      await writeFile(
        selectionFile,
        JSON.stringify({
          version: 1,
          selectionRef: 'synthetic-cli-review',
          offers: [{ id: offer.id, benefits: proposed }],
          institutionEntitlements: [{ id: entitlementId, benefits: proposed }],
        }),
        'utf8',
      )
      const env = buildVerifiedChildEnvironment(process.env),
        database = assertDisposableEnvironment(env).databaseUrl
      const child = Bun.spawn(
        [process.execPath, '--no-env-file', 'scripts/multiplayer/plan-catalog-benefits.ts'],
        {
          cwd: workspace,
          env: {
            ...env,
            MP_BENEFITS_SELECTION_FILE: selectionFile,
            MP_BENEFITS_OUTPUT_DIRECTORY: directory,
            MP_BENEFITS_CATALOG_DATABASE_URL: database,
            MP_BENEFITS_MEMBERS_DATABASE_URL: database,
          },
          stdout: 'pipe',
          stderr: 'pipe',
        },
      )
      const [status, stdout, stderr] = await Promise.all([
        child.exited,
        new Response(child.stdout).text(),
        new Response(child.stderr).text(),
      ])
      if (status !== 0) throw new Error(`Read-only CLI failed: ${stderr}`)
      const receipt = JSON.parse(stdout),
        saved = JSON.parse(await readFile(receipt.path, 'utf8'))
      expect(saved.activation).toBe('not-applied')
      expect(saved.offers[0]?.offerId).toBe(offer.id)
      expect(saved.institutionEntitlements[0]?.entitlementId).toBe(entitlementId)
      expect(stdout).not.toContain(database)
      expect(
        await catalog.connection
          .sql`select to_jsonb(o) as offer from catalog.offers o where id=${offer.id}`,
      ).toEqual(before)
      expect(
        await rig.db
          .sql`select to_jsonb(e) as entitlement from members.entitlements e where id=${entitlementId}`,
      ).toEqual(old)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  } finally {
    await catalog.dispose()
  }
})
