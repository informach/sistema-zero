import { AccessGrantSchema } from '@sistemazero/core/access-rights'
import {
  type ComponentFulfillmentCommand,
  ComponentFulfillmentCommandSchema,
  ComponentFulfillmentReceiptSchema,
  type ProfileSelectionCommand,
  ProfileSelectionCommandSchema,
  ProfileSelectionReceiptSchema,
} from '@sistemazero/core/commerce/family-order'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, gt, inArray, isNull, lte, sql } from 'drizzle-orm'
import type { z } from 'zod'
import { stableAccessId } from '../../../domain/access-rights/stable-id'
import {
  type ExistingFamilyBase,
  fundedPurchaseGrants,
  type PurchaseSourceTerm,
  purchaseDeliveryPlan,
  purchaseSourceId,
  purchaseSourceTerm,
} from '../../../domain/commerce/purchase-delivery'
import { EntitlementConflictError } from '../../../domain/entitlement/entitlement.errors'
import type { PurchaseFulfillment } from '../../../domain/ports/purchase-fulfillment.port'
import { applyAccessSourceInTransaction } from './access-rights.repository'
import {
  type AccessSourceTransaction,
  lockAccessOperations,
  lockSource,
  readAccessOperation,
  replay,
  sourceKey,
} from './access-source-ledger'
import { lockPublishableActivityLibraries } from './activity-library.repository'
import type { Database } from './db'
import { allocateProfileInSource } from './profile-allocation-state'
import {
  accessGrantSources,
  accessGrants,
  accessRightsOperations,
  profileAllocations,
  purchaseSourcePeriods,
} from './schema'

/** Mesmo período repetido é idempotente; outro conteúdo no mesmo início exige revisão. */
async function recordPurchaseSourcePeriod(
  tx: AccessSourceTransaction,
  term: PurchaseSourceTerm,
  operationId: string,
  now: Date,
) {
  const startsAt = new Date(term.periodStartsAt)
  const inserted = await tx
    .insert(purchaseSourcePeriods)
    .values({
      sourceKind: 'purchase',
      sourceId: term.sourceId,
      periodStartsAt: startsAt,
      periodEndsAt: new Date(term.periodEndsAt),
      pricingMode: term.pricingMode,
      baseSourceId: term.baseSourceId,
      additionalProfiles: term.additionalProfiles,
      operationId,
      recordedAt: now,
    })
    .onConflictDoNothing()
    .returning({ sourceId: purchaseSourcePeriods.sourceId })
  if (inserted.length) return
  const [existing] = await tx
    .select()
    .from(purchaseSourcePeriods)
    .where(
      and(
        eq(purchaseSourcePeriods.sourceKind, 'purchase'),
        eq(purchaseSourcePeriods.sourceId, term.sourceId),
        eq(purchaseSourcePeriods.periodStartsAt, startsAt),
      ),
    )
  if (
    !existing ||
    existing.periodEndsAt.getTime() !== Date.parse(term.periodEndsAt) ||
    existing.pricingMode !== term.pricingMode ||
    existing.baseSourceId !== term.baseSourceId ||
    existing.additionalProfiles !== term.additionalProfiles
  )
    throw new EntitlementConflictError(
      'Período já registrado com outro conteúdo; revisão necessária.',
    )
}

/**
 * Criança extra numa base vigente: trava a fonte da base (antes da própria, sempre nessa ordem) e
 * lê, no mesmo snapshot, a versão, as concessões ativas, o período pago que contém o início da
 * extra e as extras já ligadas a ele. Duas extras da mesma base entram uma de cada vez, então o
 * teto não é furado por concorrência.
 */
async function readExistingFamilyBase(
  tx: AccessSourceTransaction,
  command: ComponentFulfillmentCommand,
): Promise<ExistingFamilyBase | undefined> {
  const delivery = command.component.delivery
  if (
    delivery.kind !== 'family_profile_extension' ||
    delivery.parent.kind !== 'existing_family_license'
  )
    return undefined
  const baseId = delivery.parent.licenseId
  await lockSource(tx, { kind: 'purchase', id: baseId })
  const [source] = await tx
    .select()
    .from(accessGrantSources)
    .where(and(eq(accessGrantSources.kind, 'purchase'), eq(accessGrantSources.id, baseId)))
  if (!source) return { source: null, period: null, grants: [], extraProfiles: 0 }
  const startsAt = new Date(command.period.startsAt)
  const containing = and(
    eq(purchaseSourcePeriods.sourceKind, 'purchase'),
    lte(purchaseSourcePeriods.periodStartsAt, startsAt),
    gt(purchaseSourcePeriods.periodEndsAt, startsAt),
  )
  const periods = await tx
    .select()
    .from(purchaseSourcePeriods)
    .where(
      and(
        containing,
        eq(purchaseSourcePeriods.sourceId, baseId),
        isNull(purchaseSourcePeriods.baseSourceId),
      ),
    )
    .limit(2)
  const [period] = periods
  const grants = await tx
    .select()
    .from(accessGrants)
    .where(
      and(
        eq(accessGrants.sourceKind, 'purchase'),
        eq(accessGrants.sourceId, baseId),
        eq(accessGrants.sourceVersion, source.version),
        eq(accessGrants.status, 'active'),
      ),
    )
    .limit(1_001)
  if (grants.length > 1_000)
    throw new EntitlementConflictError('Cobertura da base excede o limite; revisão necessária.')
  const [extras] = await tx
    .select({
      total: sql<number>`coalesce(sum(${purchaseSourcePeriods.additionalProfiles}), 0)::int`,
    })
    .from(purchaseSourcePeriods)
    .innerJoin(
      accessGrantSources,
      and(
        eq(accessGrantSources.kind, purchaseSourcePeriods.sourceKind),
        eq(accessGrantSources.id, purchaseSourcePeriods.sourceId),
        eq(accessGrantSources.state, 'confirmed'),
      ),
    )
    .where(and(containing, eq(purchaseSourcePeriods.baseSourceId, baseId)))
  return {
    source: {
      version: source.version,
      state: source.state,
      beneficiaryKind: source.beneficiaryKind,
      beneficiaryId: source.beneficiaryId,
    },
    period:
      periods.length === 1 && period
        ? {
            startsAt: period.periodStartsAt.toISOString(),
            endsAt: period.periodEndsAt.toISOString(),
          }
        : null,
    grants: grants.map((row) => ({
      resource: row.resource,
      actions: row.actions,
      startsAt: row.startsAt.toISOString(),
      endsAt: row.endsAt?.toISOString() ?? null,
    })),
    extraProfiles: Number(extras?.total ?? 0),
  }
}

function validClock(now: Date) {
  if (!Number.isFinite(now.getTime())) throw new Error('Relógio comercial inválido.')
}

async function commercialReplay<T extends { operationId: string }>(
  tx: AccessSourceTransaction,
  operationId: string,
  hash: string,
  schema: z.ZodType<T>,
): Promise<T | null> {
  if (!(await replay(tx, operationId, hash))) return null
  const row = await readAccessOperation(tx, operationId)
  const stored = schema.safeParse(row?.result)
  if (!stored.success || stored.data.operationId !== operationId)
    throw new EntitlementConflictError('Recibo histórico indisponível; revisão necessária.')
  return stored.data
}

async function recordReceipt(
  tx: AccessSourceTransaction,
  operationId: string,
  hash: string,
  version: number,
  receipt: unknown,
  now: Date,
) {
  await tx.insert(accessRightsOperations).values({
    id: operationId,
    requestHash: hash,
    resultVersion: version,
    result: receipt,
    createdAt: now,
  })
}

/** Reuses the rights ledger/locks and projection; no provider call or identity lookup under locks. */
export class DrizzlePurchaseFulfillmentRepository implements PurchaseFulfillment {
  constructor(private readonly db: Database) {}

  async fulfill(input: ComponentFulfillmentCommand, now: Date) {
    const command = ComponentFulfillmentCommandSchema.parse(input)
    validClock(now)
    const hash = sha256Hex(JSON.stringify({ kind: 'purchase-fulfillment-v2', command }))
    const sourceOperationId = stableAccessId('purchase-source-operation', command.operationId)
    return this.db.transaction(async (tx) => {
      await lockAccessOperations(tx, [command.operationId, sourceOperationId])
      const prior = await commercialReplay(
        tx,
        command.operationId,
        hash,
        ComponentFulfillmentReceiptSchema,
      )
      if (prior) return prior
      const plan = purchaseDeliveryPlan(command, await readExistingFamilyBase(tx, command))
      if (plan.status !== 'ready') return plan
      await lockSource(tx, plan.source)
      const [current] = await tx.select().from(accessGrantSources).where(sourceKey(plan.source))
      if ((current?.version ?? 0) !== command.generation - 1)
        throw new EntitlementConflictError(
          'A fonte foi alterada; atualize a revisão antes de tentar novamente.',
        )
      const acquired = current
        ? await tx
            .select()
            .from(accessGrants)
            .where(
              and(
                eq(accessGrants.sourceKind, 'purchase'),
                eq(accessGrants.sourceId, plan.source.id),
                eq(accessGrants.sourceVersion, current.version),
                eq(accessGrants.status, 'active'),
              ),
            )
            .limit(1_001)
        : []
      if (acquired.length > 1_000)
        throw new EntitlementConflictError(
          'Cobertura adquirida excede o limite; revisão necessária.',
        )
      const grants = fundedPurchaseGrants(
        plan,
        acquired.map((row) =>
          AccessGrantSchema.parse({
            id: row.id,
            source: { kind: row.sourceKind, id: row.sourceId, version: row.sourceVersion },
            beneficiary: plan.beneficiary,
            resource: row.resource,
            actions: row.actions,
            startsAt: row.startsAt.toISOString(),
            endsAt: row.endsAt?.toISOString() ?? null,
            policyVersion: row.policyVersion,
            status: row.status,
          }),
        ),
      )
      // P1-10: o recurso de biblioteca só nasce de biblioteca publicada e vigente; um UUID qualquer
      // no comando não vira acesso. O replay acima preserva recibos já entregues.
      const libraryIds = grants.flatMap((grant) =>
        grant.resource.kind === 'activity_library' ? [grant.resource.libraryId] : [],
      )
      const publishable = await lockPublishableActivityLibraries(tx, libraryIds)
      if (libraryIds.some((id) => !publishable.has(id.toLowerCase())))
        throw new EntitlementConflictError(
          'A biblioteca desta compra não está publicada; a entrega precisa de revisão.',
        )
      await applyAccessSourceInTransaction(
        tx,
        {
          operationId: sourceOperationId,
          expectedVersion: command.generation - 1,
          source: plan.source,
          beneficiary: plan.beneficiary,
          profileCapacity: plan.capacity,
          state: 'confirmed',
          grants,
        },
        now,
      )
      const term = purchaseSourceTerm(command, plan.source.id)
      if (term) await recordPurchaseSourcePeriod(tx, term, command.operationId, now)
      const allocationIds: string[] = []
      if (command.generation === 1)
        for (const profileId of [...plan.preselected].sort()) {
          const allocationId = stableAccessId(
            'purchase-allocation',
            plan.source.id,
            command.operationId,
            profileId,
          )
          await allocateProfileInSource(
            tx,
            {
              operationId: command.operationId,
              allocationId,
              source: plan.source,
              profileId,
            },
            now,
          )
          allocationIds.push(allocationId)
        }
      const receipt = ComponentFulfillmentReceiptSchema.parse({
        status: 'completed',
        operationId: command.operationId,
        source: plan.source,
        grantIds: grants.map((grant) => grant.id),
        allocationIds,
      })
      await recordReceipt(tx, command.operationId, hash, plan.source.version, receipt, now)
      return receipt
    })
  }

  async selectProfiles(
    input: ProfileSelectionCommand,
    now: Date,
    authorization?: { assertCurrent(): void; currentTime(): Date },
  ) {
    const command = ProfileSelectionCommandSchema.parse(input)
    validClock(now)
    const hash = sha256Hex(JSON.stringify({ kind: 'purchase-profile-selection-v2', command }))
    const source = {
      kind: 'purchase' as const,
      id: purchaseSourceId(command.orderId, command.componentId),
    }
    return this.db.transaction(async (tx) => {
      await lockAccessOperations(tx, [command.operationId])
      authorization?.assertCurrent()
      const prior = await commercialReplay(
        tx,
        command.operationId,
        hash,
        ProfileSelectionReceiptSchema,
      )
      if (prior) {
        authorization?.assertCurrent()
        return prior
      }
      await lockSource(tx, source)
      authorization?.assertCurrent()
      const [current] = await tx.select().from(accessGrantSources).where(sourceKey(source))
      const ownerId =
        command.beneficiary.kind === 'family'
          ? command.beneficiary.familyId
          : command.beneficiary.profileId
      if (
        current?.state !== 'confirmed' ||
        current.profileCapacity === null ||
        current.beneficiaryKind !== command.beneficiary.kind ||
        current.beneficiaryId !== ownerId
      )
        throw new EntitlementConflictError('A compra ainda não está entregue para esta família.')
      const allocationIds: string[] = []
      const assigned = await tx
        .select()
        .from(profileAllocations)
        .where(
          and(
            eq(profileAllocations.sourceKind, source.kind),
            eq(profileAllocations.sourceId, source.id),
            eq(profileAllocations.state, 'active'),
            inArray(profileAllocations.profileId, command.profileIds),
          ),
        )
      const activeByProfile = new Map(assigned.map((row) => [row.profileId, row.id]))
      for (const profileId of [...command.profileIds].sort()) {
        authorization?.assertCurrent()
        const existingId = activeByProfile.get(profileId)
        if (existingId) {
          allocationIds.push(existingId)
          continue
        }
        const allocationId = stableAccessId(
          'purchase-allocation',
          source.id,
          command.operationId,
          profileId,
        )
        await allocateProfileInSource(
          tx,
          {
            operationId: command.operationId,
            allocationId,
            source: { ...source, version: current.version },
            profileId,
          },
          authorization?.currentTime() ?? now,
        )
        allocationIds.push(allocationId)
      }
      const [allocated] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(profileAllocations)
        .where(
          and(
            eq(profileAllocations.sourceKind, source.kind),
            eq(profileAllocations.sourceId, source.id),
            eq(profileAllocations.state, 'active'),
          ),
        )
      const receipt = ProfileSelectionReceiptSchema.parse({
        operationId: command.operationId,
        allocationIds,
        capacity: current.profileCapacity,
        allocated: allocated?.count ?? 0,
      })
      await recordReceipt(
        tx,
        command.operationId,
        hash,
        current.version,
        receipt,
        authorization?.currentTime() ?? now,
      )
      authorization?.assertCurrent()
      return receipt
    })
  }
}
