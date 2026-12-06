import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import {
  canonicalEarlyExitAcceptance,
  canonicalEarlyExitIntentSource,
  EarlyExitAcceptanceRecordSchema,
  type LicenseEarlyEndCommand,
} from '@sistemazero/core/commerce/family-order'
import { PurchasedOfferComponentSchema } from '@sistemazero/core/family-commerce'
import { sha256Hex } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { AcceptedEarlyExit } from '../../src/domain/commerce/accepted-early-exit'
import { purchaseSourceId } from '../../src/domain/commerce/purchase-delivery'
import { DrizzlePurchaseFulfillmentRepository } from '../../src/infrastructure/persistence/drizzle/purchase-fulfillment.repository'
import {
  accessGrantSources,
  accessGrants,
  accessRightsOperations,
  purchaseSourcePeriods,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const start = '2026-12-01T12:00:00.000Z',
  end = '2027-12-01T12:00:00.000Z',
  now = new Date('2026-12-04T12:00:00.000Z')
function annualComponent() {
  return PurchasedOfferComponentSchema.parse({
    id: randomUUID(),
    description: 'Plano anual de prova',
    grossCents: 29700,
    discountCents: 0,
    netCents: 29700,
    sourceOffer: {
      productId: randomUUID(),
      offerId: randomUUID(),
      offerRevision: 1,
      termsVersion: 'synthetic-annual',
      termsSha256: 'a'.repeat(64),
      acceptanceRecordRef: randomUUID(),
      acceptedAt: start,
    },
    delivery: {
      kind: 'resource_access',
      resources: [{ kind: 'journey', audience: 'kids' }],
      actions: ['read', 'start', 'continue', 'execute'],
      profileCapacity: 2,
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: { kind: 'calendar_months', months: 12 },
    occurrencePriceAllocations: [],
    billingAgreementRef: null,
    autoRenew: false,
    guaranteeDays: 7,
    refundPolicyVersion: 'synthetic-refund',
    profileAllocationPolicyVersion: 'synthetic-allocation',
    fulfillmentPolicyVersion: 'synthetic-fulfillment',
  })
}
function command(component = annualComponent()): ComponentFulfillmentCommand {
  return {
    operationId: randomUUID(),
    orderId: randomUUID(),
    componentId: component.id,
    generation: 1,
    snapshotSha256: 'b'.repeat(64),
    component,
    parentComponent: null,
    beneficiary: { kind: 'family', familyId: randomUUID() },
    fundedAt: start,
    period: { startsAt: start, endsAt: end },
  }
}
/** Fonte de intenção explicitamente sintética para isolar guards SQL; actual3DB prova o produtor real. */
async function acceptedFor(
  command: LicenseEarlyEndCommand,
  base: ComponentFulfillmentCommand,
  sourceVersion: number,
  clock: () => Date,
) {
  if (base.beneficiary.kind !== 'family' || !base.period.endsAt)
    throw new Error('Base familiar finita ausente')
  const at = Date.parse(command.endsAt),
    raw = EarlyExitAcceptanceRecordSchema.parse({
      kind: 'family_early_exit_acceptance_v2',
      command: {
        operationId: command.operationId,
        orderId: command.orderId,
        componentId: command.componentId,
        reason: 'Saída sintética para prova SQL.',
      },
      familyId: base.beneficiary.familyId,
      endsAt: command.endsAt,
      acceptedAt: command.endsAt,
      basis: {
        sourceId: purchaseSourceId(base.orderId, base.componentId),
        sourceVersion,
        fulfillmentOperationId: base.operationId,
        componentHash: sha256Hex(JSON.stringify(base.component)),
        period: base.period,
      },
      operator: {
        accountId: randomUUID(),
        role: 'admin',
        userVersion: 1,
        checkedAt: command.endsAt,
        validUntil: new Date(at + 2000).toISOString(),
        sourceHash: 'c'.repeat(64),
      },
      recordHash: '0'.repeat(64),
    })
  const record = { ...raw, recordHash: sha256Hex(canonicalEarlyExitAcceptance(raw)) }
  return AcceptedEarlyExit.capture(
    { protocol: 'family_early_exit_v2', command, acceptanceHash: record.recordHash },
    {
      async read(request) {
        const source = {
          source: 'funnel-family-early-exit-intent-v2' as const,
          request,
          decision: { state: 'accepted' as const, record },
          checkedAt: clock().toISOString(),
          validUntil: request.window.validUntil,
        }
        return { ...source, snapshotHash: sha256Hex(canonicalEarlyExitIntentSource(source)) }
      },
    },
    clock,
  )
}
const rejection = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (error) => error,
  )
describe.skipIf(!accessRightsDatabaseUrl)(
  'FAM34: encerramento completo não usa prefixo inativo como população',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 120000)
    afterAll(async () => {
      await database?.close()
    }, 30000)
    test('100 fontes históricas anteriores não escondem a extra vigente101', async () => {
      const repo = new DrizzlePurchaseFulfillmentRepository(database.connection.db),
        base = command(),
        baseId = purchaseSourceId(base.orderId, base.componentId)
      expect((await repo.fulfill(base, now)).status).toBe('completed')
      let extra = command()
      while (
        purchaseSourceId(extra.orderId, extra.componentId) < '10000000-0000-0000-0000-000000000000'
      )
        extra = command()
      extra = {
        ...extra,
        beneficiary: base.beneficiary,
        parentComponent: base.component,
        component: PurchasedOfferComponentSchema.parse({
          ...extra.component,
          delivery: {
            kind: 'family_profile_extension',
            parent: { kind: 'purchase_component', componentId: base.componentId },
            additionalProfiles: 1,
            allocation: { kind: 'pending_selection' },
          },
        }),
        orderId: base.orderId,
      }
      // Choose its component so the real source follows the explicit historical prefix.
      while (
        purchaseSourceId(extra.orderId, extra.componentId) < '10000000-0000-0000-0000-000000000000'
      ) {
        const id = randomUUID()
        extra = { ...extra, componentId: id, component: { ...extra.component, id } }
      }
      const delivered = await repo.fulfill(extra, now)
      expect(delivered.status).toBe('completed')
      const extraId = purchaseSourceId(extra.orderId, extra.componentId),
        db = database.connection.db
      const [template] = await db
        .select()
        .from(accessGrantSources)
        .where(eq(accessGrantSources.id, extraId))
      if (!template) throw new Error('Fonte real ausente')
      // Explicit historical metadata fixtures, not current entitlements/acceptance/source authority.
      const ids = Array.from(
        { length: 100 },
        (_, i) => `00000000-0000-4000-8000-${(i + 1).toString(16).padStart(12, '0')}`,
      )
      await db.insert(accessGrantSources).values(ids.map((id) => ({ ...template, id })))
      await db.insert(purchaseSourcePeriods).values(
        ids.map((id) => ({
          sourceKind: 'purchase',
          sourceId: id,
          periodStartsAt: new Date('2025-01-01T00:00:00.000Z'),
          periodEndsAt: new Date('2025-02-01T00:00:00.000Z'),
          pricingMode: 'one_time',
          baseSourceId: baseId,
          additionalProfiles: 1,
          operationId: randomUUID(),
          recordedAt: now,
        })),
      )
      const receipt = await repo.endLicenseEarly(
        {
          operationId: randomUUID(),
          orderId: base.orderId,
          componentId: base.componentId,
          endsAt: now.toISOString(),
        },
        now,
      )
      expect(receipt.status).toBe('completed')
      if (receipt.status !== 'completed') throw new Error('Encerramento não concluído')
      expect(receipt.sources.map((s) => s.id).sort()).toEqual([baseId, extraId].sort())
      const [period] = await db
        .select()
        .from(purchaseSourcePeriods)
        .where(eq(purchaseSourcePeriods.sourceId, extraId))
      expect(period?.periodEndsAt.toISOString()).toBe(now.toISOString())
    }, 30000)
    test('primeira entrega após 10min exige intenção exata; recibo histórico conserva hash V1', async () => {
      const repo = new DrizzlePurchaseFulfillmentRepository(database.connection.db),
        base = command(),
        db = database.connection.db
      const delivered = await repo.fulfill(base, now)
      if (delivered.status !== 'completed') throw new Error('Entrega ausente')
      const exit = {
          operationId: randomUUID(),
          orderId: base.orderId,
          componentId: base.componentId,
          endsAt: now.toISOString(),
        },
        later = new Date(+now + 10 * 60_000)
      expect(await rejection(repo.endLicenseEarly(exit, later))).toMatchObject({
        code: 'ENTITLEMENT_CONFLICT',
      })
      const receipt = await repo.endLicenseEarly(
        exit,
        later,
        await acceptedFor(exit, base, delivered.source.version, () => later),
      )
      expect(receipt.status).toBe('completed')
      expect(
        await repo.endLicenseEarly(
          exit,
          later,
          await acceptedFor(exit, base, delivered.source.version, () => later),
        ),
      ).toEqual(receipt)
      const [operation] = await db
        .select()
        .from(accessRightsOperations)
        .where(eq(accessRightsOperations.id, exit.operationId))
      expect(operation?.requestHash).toBe(
        sha256Hex(JSON.stringify({ kind: 'purchase-license-early-end-v1', command: exit })),
      )
      // Alterar o comando exige outra prova; o ACK não abre outro período.
      expect(
        await rejection(
          repo.endLicenseEarly(
            { ...exit, endsAt: new Date(+now + 1).toISOString() },
            later,
            await acceptedFor(exit, base, delivered.source.version, () => later),
          ),
        ),
      ).toMatchObject({ code: 'ENTITLEMENT_CONFLICT' })
    })
    test.each([
      'before',
      'deferred',
    ] as const)('expiração no recibo (%s) reverte fontes, períodos, grants e ledger', async (triggerMode) => {
      const repo = new DrizzlePurchaseFulfillmentRepository(database.connection.db),
        base = command(),
        db = database.connection.db,
        connection = database.connection.sql
      const delivered = await repo.fulfill(base, now)
      if (delivered.status !== 'completed') throw new Error('Entrega ausente')
      const exit = {
        operationId: randomUUID(),
        orderId: base.orderId,
        componentId: base.componentId,
        endsAt: now.toISOString(),
      }
      let at = new Date(+now + 10 * 60_000)
      const originalGrants = await db
        .select()
        .from(accessGrants)
        .where(eq(accessGrants.sourceId, delivered.source.id))
      const accepted = await acceptedFor(exit, base, delivered.source.version, () => at),
        key = `fam35-receipt:${exit.operationId}`
      const triggerDefinition =
        triggerMode === 'before'
          ? 'create trigger fam35_wait_receipt before insert'
          : 'create constraint trigger fam35_wait_receipt after insert'
      const deferred = triggerMode === 'deferred' ? 'deferrable initially deferred' : ''
      await connection.unsafe(
        `create function members.fam35_wait_receipt() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('${key}',0)); return NEW; end $$; ${triggerDefinition} on members.access_rights_operations ${deferred} for each row when (NEW.id='${exit.operationId}'::uuid) execute function members.fam35_wait_receipt()`,
      )
      let release = () => {},
        ready = () => {}
      const gate = new Promise<void>((resolve) => {
          release = resolve
        }),
        arrived = new Promise<void>((resolve) => {
          ready = resolve
        }),
        blocker = connection.begin(async (tx) => {
          await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`
          ready()
          await gate
        })
      await arrived
      const pending = rejection(repo.endLicenseEarly(exit, at, accepted))
      try {
        let seen = false
        for (let i = 0; i < 200; i++) {
          const [row] =
            await connection`select exists(select 1 from pg_locks where locktype='advisory' and not granted and database=(select oid from pg_database where datname=current_database())) blocked`
          if (row?.blocked) {
            seen = true
            break
          }
          await Bun.sleep(5)
        }
        expect(seen).toBe(true)
        at = new Date(+at + 2001)
        release()
        await blocker
        expect(await pending).toMatchObject({ code: 'EARLY_EXIT_INTENT_UNAVAILABLE' })
        const [source] = await db
            .select()
            .from(accessGrantSources)
            .where(eq(accessGrantSources.id, delivered.source.id)),
          [period] = await db
            .select()
            .from(purchaseSourcePeriods)
            .where(eq(purchaseSourcePeriods.sourceId, delivered.source.id)),
          receipts = await db
            .select()
            .from(accessRightsOperations)
            .where(eq(accessRightsOperations.id, exit.operationId))
        expect(source?.version).toBe(delivered.source.version)
        expect(period?.periodEndsAt.toISOString()).toBe(end)
        expect(receipts).toEqual([])
        expect(
          await db
            .select()
            .from(accessGrants)
            .where(eq(accessGrants.sourceId, delivered.source.id)),
        ).toEqual(originalGrants)
      } finally {
        release()
        await blocker
        await pending
        await connection.unsafe(
          'drop trigger fam35_wait_receipt on members.access_rights_operations; drop function members.fam35_wait_receipt()',
        )
      }
    }, 15000)
    test('timeout SQL nativo sob a primeira trava é503 tipado sem recibo ou mudança de fonte', async () => {
      const repo = new DrizzlePurchaseFulfillmentRepository(database.connection.db),
        base = command(),
        db = database.connection.db,
        connection = database.connection.sql
      const delivered = await repo.fulfill(base, now)
      if (delivered.status !== 'completed') throw new Error('Entrega ausente')
      const exit = {
        operationId: randomUUID(),
        orderId: base.orderId,
        componentId: base.componentId,
        endsAt: now.toISOString(),
      }
      let release = () => {},
        ready = () => {}
      const gate = new Promise<void>((resolve) => {
          release = resolve
        }),
        arrived = new Promise<void>((resolve) => {
          ready = resolve
        }),
        blocker = connection.begin(async (tx) => {
          await tx`select pg_advisory_xact_lock(hashtextextended(${`access-operation:${exit.operationId}`},0))`
          ready()
          await gate
        })
      await arrived
      try {
        const accepted = await acceptedFor(exit, base, delivered.source.version, () => new Date())
        const error = await rejection(repo.endLicenseEarly(exit, new Date(), accepted))
        expect(error).toMatchObject({ code: 'EARLY_EXIT_INTENT_UNAVAILABLE' })
        expect(error).not.toHaveProperty('cause')
        expect(
          await db
            .select()
            .from(accessRightsOperations)
            .where(eq(accessRightsOperations.id, exit.operationId)),
        ).toEqual([])
        const [source] = await db
          .select()
          .from(accessGrantSources)
          .where(eq(accessGrantSources.id, delivered.source.id))
        expect(source?.version).toBe(delivered.source.version)
      } finally {
        release()
        await blocker
      }
    }, 10000)
  },
)
