import { AccessGrantSchema } from '@sistemazero/core/access-rights'
import {
  type ComponentFulfillmentCommand,
  ComponentFulfillmentCommandSchema,
  ComponentFulfillmentReceiptSchema,
  LICENSE_EARLY_END_MAX_SOURCES,
  type LicenseEarlyEndCommand,
  LicenseEarlyEndCommandSchema,
  LicenseEarlyEndReceiptSchema,
  type LicenseEarlyEndSource,
  type ProfileSelectionCommand,
  ProfileSelectionCommandSchema,
  ProfileSelectionReceiptSchema,
  SUBSCRIPTION_END_MAX_SOURCES,
  type SubscriptionEndCommand,
  SubscriptionEndCommandSchema,
  SubscriptionEndReceiptSchema,
} from '@sistemazero/core/commerce/family-order'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, gt, inArray, isNull, lt, lte, ne, sql } from 'drizzle-orm'
import type { z } from 'zod'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import type { PreparedFamilyDependency } from '../../../domain/access-rights/prepared-family-dependency'
import { stableAccessId } from '../../../domain/access-rights/stable-id'
import {
  type AcceptedEarlyExit,
  EarlyExitIntentUnavailableError,
} from '../../../domain/commerce/accepted-early-exit'
import {
  type ExistingFamilyBase,
  fundedPurchaseGrants,
  type PurchaseSourceTerm,
  paidEndRevisionGrants,
  purchaseDeliveryPlan,
  purchaseSourceId,
  purchaseSourceTerm,
  type RenewedFamilyBase,
  renewalReview,
} from '../../../domain/commerce/purchase-delivery'
import { EntitlementConflictError } from '../../../domain/entitlement/entitlement.errors'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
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
import { accessSqlBudget } from './access-sql-budget'
import { lockPublishableActivityLibraries } from './activity-library.repository'
import type { Database } from './db'
import {
  reconcileFamilyDependencyOn,
  reconcilePreparedFamilyDependencyOn,
} from './family-dependency-reconciliation'
import { requiresFamilyDependencyOn } from './family-dependency-source.reader'
import { familyDependencyRevisionFloorSql } from './family-dependency-state'
import { activeProfileAllocation, allocateProfileInSource } from './profile-allocation-state'
import {
  accessGrantSources,
  accessGrants,
  accessRightsOperations,
  profileAllocations,
  purchaseSourcePeriods,
} from './schema'
import { transientSqlFailure } from './transient-sql-failure'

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
 * Renovação do plano de 12 meses: trava a base renovada (antes da própria fonte, como a criança
 * extra) e lê no mesmo snapshot a fonte, o período que termina onde o novo começa e as outras
 * bases da família que já começam ali. Duas renovações da mesma base entram uma de cada vez.
 */
async function readRenewedFamilyBase(
  tx: AccessSourceTransaction,
  command: ComponentFulfillmentCommand,
  beforeSql: () => Promise<void> = async () => {},
): Promise<RenewedFamilyBase | undefined> {
  const acquisition = command.component.acquisition
  if (acquisition.kind !== 'renew_license' || command.beneficiary.kind !== 'family')
    return undefined
  const baseId = acquisition.targetLicenseId
  await lockSource(tx, { kind: 'purchase', id: baseId }, beforeSql)
  await beforeSql()
  const [source] = await tx
    .select()
    .from(accessGrantSources)
    .where(and(eq(accessGrantSources.kind, 'purchase'), eq(accessGrantSources.id, baseId)))
  if (!source) return { source: null, endsWhereRenewalStarts: false, otherSuccessors: 0 }
  const startsAt = new Date(acquisition.acquiredStartsAt)
  await beforeSql()
  const [ending] = await tx
    .select({ sourceId: purchaseSourcePeriods.sourceId })
    .from(purchaseSourcePeriods)
    .where(
      and(
        eq(purchaseSourcePeriods.sourceKind, 'purchase'),
        eq(purchaseSourcePeriods.sourceId, baseId),
        isNull(purchaseSourcePeriods.baseSourceId),
        eq(purchaseSourcePeriods.periodEndsAt, startsAt),
      ),
    )
    .limit(1)
  await beforeSql()
  const [successors] = await tx
    .select({ total: sql<number>`count(*)::int` })
    .from(purchaseSourcePeriods)
    .innerJoin(
      accessGrantSources,
      and(
        eq(accessGrantSources.kind, purchaseSourcePeriods.sourceKind),
        eq(accessGrantSources.id, purchaseSourcePeriods.sourceId),
        eq(accessGrantSources.state, 'confirmed'),
      ),
    )
    .where(
      and(
        eq(purchaseSourcePeriods.sourceKind, 'purchase'),
        isNull(purchaseSourcePeriods.baseSourceId),
        eq(purchaseSourcePeriods.periodStartsAt, startsAt),
        ne(purchaseSourcePeriods.sourceId, purchaseSourceId(command.orderId, command.componentId)),
        eq(accessGrantSources.beneficiaryKind, 'family'),
        eq(accessGrantSources.beneficiaryId, command.beneficiary.familyId),
      ),
    )
  return {
    source: {
      version: source.version,
      state: source.state,
      beneficiaryKind: source.beneficiaryKind,
      beneficiaryId: source.beneficiaryId,
    },
    endsWhereRenewalStarts: ending !== undefined,
    otherSuccessors: Number(successors?.total ?? 0),
  }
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
  beforeSql: () => Promise<void> = async () => {},
): Promise<ExistingFamilyBase | undefined> {
  const delivery = command.component.delivery
  if (
    delivery.kind !== 'family_profile_extension' ||
    delivery.parent.kind !== 'existing_family_license'
  )
    return undefined
  const baseId = delivery.parent.licenseId
  await lockSource(tx, { kind: 'purchase', id: baseId }, beforeSql)
  await beforeSql()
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
  await beforeSql()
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
  await beforeSql()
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
  await beforeSql()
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

/**
 * Uma fonte de compra volta a terminar no fim PAGO (o mais tardio dos períodos gravados), sem a
 * carência. Fonte ausente, não confirmada ou sem período gravado (anterior à tabela) fica como
 * está. Devolve a nova versão, ou `null` quando nada mudou.
 */
/**
 * Corta as concessões vigentes da fonte no fim pago, ou numa data anterior a ele (`cap`, a saída
 * antecipada). Devolve a versão nova, ou `null` quando nada passa do corte.
 */
async function capSourceAtPaidEnd(
  tx: AccessSourceTransaction,
  sourceId: string,
  operationId: string,
  now: Date,
  cap?: Readonly<{ at: Date; label: string }>,
  beforeSql: () => Promise<void> = async () => {},
) {
  const key = { kind: 'purchase' as const, id: sourceId }
  await lockSource(tx, key, beforeSql)
  await beforeSql()
  const [source] = await tx.select().from(accessGrantSources).where(sourceKey(key))
  if (source?.state !== 'confirmed') return null
  await beforeSql()
  const [period] = await tx
    .select({
      paidEndsAt: sql<Date | null>`max(${purchaseSourcePeriods.periodEndsAt})`.mapWith(
        purchaseSourcePeriods.periodEndsAt,
      ),
    })
    .from(purchaseSourcePeriods)
    .where(
      and(
        eq(purchaseSourcePeriods.sourceKind, 'purchase'),
        eq(purchaseSourcePeriods.sourceId, sourceId),
      ),
    )
  if (!period?.paidEndsAt) return null
  const cutAt = cap && cap.at.getTime() < period.paidEndsAt.getTime() ? cap.at : period.paidEndsAt
  const beneficiary =
    source.beneficiaryKind === 'family'
      ? { kind: 'family' as const, familyId: source.beneficiaryId }
      : source.beneficiaryKind === 'profile'
        ? { kind: 'profile' as const, profileId: source.beneficiaryId }
        : { kind: 'institution' as const, institutionId: source.beneficiaryId }
  await beforeSql()
  const rows = await tx
    .select()
    .from(accessGrants)
    .where(
      and(
        eq(accessGrants.sourceKind, 'purchase'),
        eq(accessGrants.sourceId, sourceId),
        eq(accessGrants.sourceVersion, source.version),
        eq(accessGrants.status, 'active'),
      ),
    )
    .limit(1_001)
  if (rows.length > 1_000)
    throw new EntitlementConflictError('Cobertura adquirida excede o limite; revisão necessária.')
  const grants = paidEndRevisionGrants(
    { id: sourceId, version: source.version },
    rows.map((row) =>
      AccessGrantSchema.parse({
        id: row.id,
        source: { kind: row.sourceKind, id: row.sourceId, version: row.sourceVersion },
        beneficiary,
        resource: row.resource,
        actions: row.actions,
        startsAt: row.startsAt.toISOString(),
        endsAt: row.endsAt?.toISOString() ?? null,
        policyVersion: row.policyVersion,
        status: row.status,
      }),
    ),
    cutAt.toISOString(),
  )
  if (!grants) return null
  const version = source.version + 1
  await applyAccessSourceInTransaction(
    tx,
    {
      operationId: stableAccessId(cap?.label ?? 'purchase-paid-end-source', operationId, sourceId),
      expectedVersion: source.version,
      source: { ...key, version },
      beneficiary,
      profileCapacity: source.profileCapacity,
      state: 'confirmed',
      grants,
    },
    now,
    beforeSql,
  )
  return version
}

/** Tolerância de relógio entre o funil e o Members para uma saída "agora". */
const EARLY_END_MAX_SKEW_MS = 5 * 60_000

/**
 * Períodos pagos de fontes confirmadas que valem na data (começaram antes e terminam depois),
 * em ordem de fonte, sob a trava de cada uma. Trava a fonte antes de ler o período dela.
 */
async function activePeriods(
  tx: AccessSourceTransaction,
  filter: ReturnType<typeof eq>,
  at: Date,
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const candidates = await tx
    .selectDistinct({ sourceId: purchaseSourcePeriods.sourceId })
    .from(purchaseSourcePeriods)
    .innerJoin(
      accessGrantSources,
      and(
        eq(accessGrantSources.kind, purchaseSourcePeriods.sourceKind),
        eq(accessGrantSources.id, purchaseSourcePeriods.sourceId),
        eq(accessGrantSources.state, 'confirmed'),
      ),
    )
    .where(
      and(
        eq(purchaseSourcePeriods.sourceKind, 'purchase'),
        filter,
        lt(purchaseSourcePeriods.periodStartsAt, at),
        gt(purchaseSourcePeriods.periodEndsAt, at),
      ),
    )
    .orderBy(purchaseSourcePeriods.sourceId)
    .limit(LICENSE_EARLY_END_MAX_SOURCES + 1)
  if (candidates.length > LICENSE_EARLY_END_MAX_SOURCES)
    throw new EntitlementConflictError(
      'Fontes vigentes demais; revisão necessária antes do encerramento.',
    )
  const periods: (typeof purchaseSourcePeriods.$inferSelect)[] = []
  for (const { sourceId } of candidates) {
    await lockSource(tx, { kind: 'purchase', id: sourceId }, beforeSql)
    await beforeSql()
    const [period] = await tx
      .select({ period: purchaseSourcePeriods })
      .from(purchaseSourcePeriods)
      .innerJoin(
        accessGrantSources,
        and(
          eq(accessGrantSources.kind, purchaseSourcePeriods.sourceKind),
          eq(accessGrantSources.id, purchaseSourcePeriods.sourceId),
          eq(accessGrantSources.state, 'confirmed'),
        ),
      )
      .where(
        and(
          eq(purchaseSourcePeriods.sourceKind, 'purchase'),
          eq(purchaseSourcePeriods.sourceId, sourceId),
          lt(purchaseSourcePeriods.periodStartsAt, at),
          gt(purchaseSourcePeriods.periodEndsAt, at),
        ),
      )
      .limit(1)
    if (period) periods.push(period.period)
  }
  return periods
}

function validClock(now: Date) {
  if (!Number.isFinite(now.getTime())) throw new Error('Relógio comercial inválido.')
}

async function commercialReplay<T extends { operationId: string }>(
  tx: AccessSourceTransaction,
  operationId: string,
  hash: string,
  schema: z.ZodType<T>,
  beforeSql: () => Promise<void> = async () => {},
): Promise<T | null> {
  if (!(await replay(tx, operationId, hash, undefined, beforeSql))) return null
  const row = await readAccessOperation(tx, operationId, beforeSql)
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
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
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

  async fulfill(
    input: ComponentFulfillmentCommand,
    now: Date,
    dependency?: PreparedFamilyDependency,
  ) {
    const command = ComponentFulfillmentCommandSchema.parse(input)
    validClock(now)
    const hash = sha256Hex(JSON.stringify({ kind: 'purchase-fulfillment-v2', command }))
    const sourceOperationId = stableAccessId('purchase-source-operation', command.operationId)
    const transaction = this.db.transaction(async (tx) => {
      const budget = accessSqlBudget(tx, dependency)
      await lockAccessOperations(tx, [command.operationId, sourceOperationId], budget)
      await budget()
      const prior = await commercialReplay(
        tx,
        command.operationId,
        hash,
        ComponentFulfillmentReceiptSchema,
      )
      if (prior) {
        dependency?.assertCurrent()
        return prior
      }
      const renewal = renewalReview(command, await readRenewedFamilyBase(tx, command, budget))
      if (renewal) return renewal
      const plan = purchaseDeliveryPlan(command, await readExistingFamilyBase(tx, command, budget))
      if (plan.status !== 'ready') return plan
      await lockSource(tx, plan.source, budget)
      await budget()
      const [current] = await tx.select().from(accessGrantSources).where(sourceKey(plan.source))
      if ((current?.version ?? 0) !== command.generation - 1)
        throw new EntitlementConflictError(
          'A fonte foi alterada; atualize a revisão antes de tentar novamente.',
        )
      await budget()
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
      await budget()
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
        budget,
      )
      const term = purchaseSourceTerm(command, plan.source.id)
      if (term) {
        await budget()
        await recordPurchaseSourcePeriod(tx, term, command.operationId, now)
      }
      const allocationIds: string[] = []
      await reconcilePreparedFamilyDependencyOn(tx, plan.source, dependency)
      if (command.generation === 1)
        for (const profileId of [...plan.preselected].sort()) {
          const allocationId = stableAccessId(
            'purchase-allocation',
            plan.source.id,
            command.operationId,
            profileId,
          )
          await budget()
          await allocateProfileInSource(
            tx,
            {
              operationId: command.operationId,
              allocationId,
              source: plan.source,
              profileId,
            },
            dependency?.assertCurrent() ?? now,
            undefined,
            dependency,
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
      await recordReceipt(
        tx,
        command.operationId,
        hash,
        plan.source.version,
        receipt,
        dependency?.assertCurrent() ?? now,
        budget,
      )
      dependency?.assertCurrent()
      return receipt
    })
    return transaction.catch((cause: unknown) => {
      if (dependency && transientSqlFailure(cause)) throw new FamilyDependencyUnavailableError()
      throw cause
    })
  }

  /**
   * Assinatura da base encerrada a pedido (proposta Família): a base e as crianças extras ligadas
   * a ela voltam a terminar no fim pago. Trava a base antes das extras (a mesma ordem da entrega
   * da extra) e as extras por id; o recibo repete a mesma operação.
   */
  async endSubscription(input: SubscriptionEndCommand, now: Date) {
    const command = SubscriptionEndCommandSchema.parse(input)
    validClock(now)
    const hash = sha256Hex(JSON.stringify({ kind: 'purchase-subscription-end-v1', command }))
    return this.db.transaction(async (tx) => {
      await lockAccessOperations(tx, [command.operationId])
      const prior = await commercialReplay(
        tx,
        command.operationId,
        hash,
        SubscriptionEndReceiptSchema,
      )
      if (prior) return prior
      const baseId = purchaseSourceId(command.orderId, command.componentId)
      await lockSource(tx, { kind: 'purchase', id: baseId })
      const [base] = await tx
        .select({ version: accessGrantSources.version })
        .from(accessGrantSources)
        .where(sourceKey({ kind: 'purchase', id: baseId }))
      const extras = base
        ? await tx
            .selectDistinct({ sourceId: purchaseSourcePeriods.sourceId })
            .from(purchaseSourcePeriods)
            .where(
              and(
                eq(purchaseSourcePeriods.sourceKind, 'purchase'),
                eq(purchaseSourcePeriods.baseSourceId, baseId),
              ),
            )
            .orderBy(purchaseSourcePeriods.sourceId)
            .limit(SUBSCRIPTION_END_MAX_SOURCES)
        : []
      const sources: { kind: 'purchase'; id: string; version: number }[] = []
      for (const id of [baseId, ...extras.map((row) => row.sourceId)]) {
        const version = await capSourceAtPaidEnd(tx, id, command.operationId, now)
        if (version !== null) sources.push({ kind: 'purchase', id, version })
      }
      const receipt = SubscriptionEndReceiptSchema.parse(
        base
          ? { status: 'completed', operationId: command.operationId, sources }
          : { status: 'not_delivered', operationId: command.operationId },
      )
      const resultVersion =
        sources.find((item) => item.id === baseId)?.version ?? base?.version ?? 0
      await recordReceipt(tx, command.operationId, hash, resultVersion, receipt, now)
      return receipt
    })
  }

  /**
   * Saída antecipada de um componente de prazo fixo (proposta Família, "Perfis extras e devolução
   * por componente"): encerra na data a fonte do componente e, quando ele é a base, as das crianças
   * extras ligadas a ela que valem na data. Extra sozinha não toca a base. O período pago guardado
   * passa a terminar na saída (o que sobra é devolvido pelo funil); o recibo guarda o período
   * comprado original de cada fonte. Mensal não sai assim: cancela a renovação. Mesma ordem de
   * travas do encerramento da assinatura (base, depois extras por id).
   */
  async endLicenseEarly(input: LicenseEarlyEndCommand, now: Date, accepted?: AcceptedEarlyExit) {
    const command = LicenseEarlyEndCommandSchema.parse(input)
    validClock(now)
    const endsAt = new Date(command.endsAt)
    const hash = sha256Hex(JSON.stringify({ kind: 'purchase-license-early-end-v1', command }))
    accepted?.assertCommand(command)
    const result = await this.db
      .transaction(async (tx) => {
        const beforeSql = async () => {
          if (!accepted) return
          const remaining = accepted.remainingMs()
          await tx.execute(
            sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
          )
          accepted.assertCurrent()
        }
        await lockAccessOperations(tx, [command.operationId], beforeSql)
        const prior = await commercialReplay(
          tx,
          command.operationId,
          hash,
          LicenseEarlyEndReceiptSchema,
          beforeSql,
        )
        if (prior) {
          accepted?.assertCurrent()
          return prior
        }
        if (!accepted && endsAt.getTime() < now.getTime() - EARLY_END_MAX_SKEW_MS)
          throw new EntitlementConflictError('A saída antecipada não pode ser retroativa.')
        const targetId = purchaseSourceId(command.orderId, command.componentId)
        await lockSource(tx, { kind: 'purchase', id: targetId }, beforeSql)
        const finish = async (
          receipt: ReturnType<typeof LicenseEarlyEndReceiptSchema.parse>,
          version: number,
        ) => {
          await recordReceipt(tx, command.operationId, hash, version, receipt, now, beforeSql)
          if (accepted) {
            await beforeSql()
            await tx.execute(sql`set constraints all immediate`)
            await beforeSql()
          }
          accepted?.assertCurrent()
          return receipt
        }
        const notActive = (reason: string) =>
          finish(
            LicenseEarlyEndReceiptSchema.parse({
              status: 'not_active',
              operationId: command.operationId,
              reason,
            }),
            0,
          )
        const [target] = await activePeriods(
          tx,
          eq(purchaseSourcePeriods.sourceId, targetId),
          endsAt,
          beforeSql,
        )
        if (!target) return notActive('Nada vigente deste componente na data da saída.')
        if (accepted) {
          await beforeSql()
          const [source] = await tx
            .select()
            .from(accessGrantSources)
            .where(sourceKey({ kind: 'purchase', id: targetId }))
          const basis = accepted.record.basis
          if (
            basis.sourceId !== targetId ||
            source?.state !== 'confirmed' ||
            source.version !== basis.sourceVersion ||
            source.beneficiaryKind !== 'family' ||
            source.beneficiaryId !== accepted.record.familyId ||
            target.periodStartsAt.toISOString() !== basis.period.startsAt ||
            target.periodEndsAt.toISOString() !== basis.period.endsAt
          )
            throw new EntitlementConflictError(
              'A fonte ou o período mudou desde o aceite; revisão necessária.',
            )
        }
        if (target.pricingMode !== 'one_time')
          return notActive('Assinatura mensal não tem saída antecipada: cancele a renovação.')
        const extras =
          target.baseSourceId === null
            ? await activePeriods(
                tx,
                eq(purchaseSourcePeriods.baseSourceId, targetId),
                endsAt,
                beforeSql,
              )
            : []
        if (extras.length >= LICENSE_EARLY_END_MAX_SOURCES)
          throw new EntitlementConflictError(
            'Crianças extras demais nesta base; revisão necessária.',
          )
        const sources: LicenseEarlyEndSource[] = []
        for (const period of [target, ...extras]) {
          await beforeSql()
          const [source] = await tx
            .select({ version: accessGrantSources.version })
            .from(accessGrantSources)
            .where(sourceKey({ kind: 'purchase', id: period.sourceId }))
          if (!source) continue
          const version =
            (await capSourceAtPaidEnd(
              tx,
              period.sourceId,
              command.operationId,
              now,
              {
                at: endsAt,
                label: 'purchase-early-end-source',
              },
              beforeSql,
            )) ?? source.version
          await beforeSql()
          await tx
            .update(purchaseSourcePeriods)
            .set({ periodEndsAt: endsAt })
            .where(
              and(
                eq(purchaseSourcePeriods.sourceKind, 'purchase'),
                eq(purchaseSourcePeriods.sourceId, period.sourceId),
                eq(purchaseSourcePeriods.periodStartsAt, period.periodStartsAt),
              ),
            )
          sources.push({
            id: period.sourceId,
            version,
            role: period.baseSourceId === null ? 'base' : 'extra',
            purchasedStart: period.periodStartsAt.toISOString(),
            purchasedEnd: period.periodEndsAt.toISOString(),
          })
        }
        if (!sources.length) return notActive('A fonte do componente não está confirmada.')
        return finish(
          LicenseEarlyEndReceiptSchema.parse({
            status: 'completed',
            operationId: command.operationId,
            endsAt: endsAt.toISOString(),
            sources,
          }),
          sources[0]?.version ?? 0,
        )
      })
      .catch((error) => {
        if (accepted && transientSqlFailure(error)) throw new EarlyExitIntentUnavailableError()
        throw error
      })
    accepted?.assertCurrent()
    return result
  }

  async selectProfiles(
    input: ProfileSelectionCommand,
    now: Date,
    authorization?: { assertCurrent(): void; currentTime(): Date; remainingMs?(): number },
    dependency?: PreparedFamilyDependency,
  ) {
    const command = ProfileSelectionCommandSchema.parse(input)
    validClock(now)
    const hash = sha256Hex(JSON.stringify({ kind: 'purchase-profile-selection-v2', command }))
    const source = {
      kind: 'purchase' as const,
      id: purchaseSourceId(command.orderId, command.componentId),
    }
    const transaction = this.db.transaction(async (tx) => {
      const remaining = authorization?.remainingMs
      const authority =
        dependency ??
        (authorization && remaining
          ? {
              remainingMs: () => remaining.call(authorization),
              assertCurrent: () => authorization.assertCurrent(),
            }
          : undefined)
      const budget = accessSqlBudget(tx, authority)
      await lockAccessOperations(tx, [command.operationId], budget)
      await budget()
      authorization?.assertCurrent()
      const prior = await commercialReplay(
        tx,
        command.operationId,
        hash,
        ProfileSelectionReceiptSchema,
      )
      if (prior) {
        authorization?.assertCurrent()
        dependency?.assertCurrent()
        return prior
      }
      await lockSource(tx, source, budget)
      await budget()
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
      const at = () => dependency?.assertCurrent() ?? authorization?.currentTime() ?? now
      await budget()
      at()
      const familyDependent = await requiresFamilyDependencyOn(tx, source)
      if (familyDependent && !dependency) throw new FamilyDependencyUnavailableError()
      if (familyDependent && dependency) await reconcileFamilyDependencyOn(tx, current, dependency)
      const allocationIds: string[] = []
      await budget()
      const assigned = await tx
        .select({
          allocation: profileAllocations,
          minimumAgeVersion: familyDependencyRevisionFloorSql(profileAllocations.profileId),
        })
        .from(profileAllocations)
        .where(
          and(
            eq(profileAllocations.sourceKind, source.kind),
            eq(profileAllocations.sourceId, source.id),
            activeProfileAllocation(),
            inArray(profileAllocations.profileId, command.profileIds),
          ),
        )
      const activeByProfile = new Map(assigned.map((row) => [row.allocation.profileId, row]))
      for (const profileId of [...command.profileIds].sort()) {
        authorization?.assertCurrent()
        const existing = activeByProfile.get(profileId)
        if (existing) {
          if (familyDependent && dependency) {
            dependency.allocation(source, profileId, ownerId, existing.minimumAgeVersion)
          }
          allocationIds.push(existing.allocation.id)
          continue
        }
        const allocationId = stableAccessId(
          'purchase-allocation',
          source.id,
          command.operationId,
          profileId,
        )
        await budget()
        await allocateProfileInSource(
          tx,
          {
            operationId: command.operationId,
            allocationId,
            source: { ...source, version: current.version },
            profileId,
          },
          at(),
          undefined,
          dependency,
        )
        allocationIds.push(allocationId)
      }
      await budget()
      const [allocated] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(profileAllocations)
        .where(
          and(
            eq(profileAllocations.sourceKind, source.kind),
            eq(profileAllocations.sourceId, source.id),
            activeProfileAllocation(),
          ),
        )
      const receipt = ProfileSelectionReceiptSchema.parse({
        operationId: command.operationId,
        allocationIds,
        capacity: current.profileCapacity,
        allocated: allocated?.count ?? 0,
      })
      await recordReceipt(tx, command.operationId, hash, current.version, receipt, at(), budget)
      authorization?.assertCurrent()
      dependency?.assertCurrent()
      return receipt
    })
    return transaction.catch((cause: unknown) => {
      if (dependency && transientSqlFailure(cause)) throw new FamilyDependencyUnavailableError()
      if (authorization && transientSqlFailure(cause)) throw new ParentAuthorityUnavailableError()
      throw cause
    })
  }
}
