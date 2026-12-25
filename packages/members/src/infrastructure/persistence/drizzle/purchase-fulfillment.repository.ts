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
  type PurchaseRefundCommand,
  PurchaseRefundCommandSchema,
  type PurchaseRefundReceipt,
  PurchaseRefundReceiptSchema,
  SUBSCRIPTION_END_MAX_SOURCES,
  type SubscriptionEndCommand,
  SubscriptionEndCommandSchema,
  SubscriptionEndReceiptSchema,
} from '@sistemazero/core/commerce/family-order'
import { canonicalJson } from '@sistemazero/core/creations'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, gt, inArray, isNull, lt, lte, ne, sql } from 'drizzle-orm'
import type { z } from 'zod'
import { stableAccessId } from '../../../domain/access-rights/stable-id'
import {
  type AcceptedEarlyExit,
  EarlyExitIntentUnavailableError,
} from '../../../domain/commerce/accepted-early-exit'
import {
  type ExistingFamilyBase,
  fundedPurchaseGrants,
  type PurchaseDeliveryPlan,
  type PurchaseSourceTerm,
  paidEndRevisionGrants,
  purchaseDeliveryPlan,
  purchaseSourceId,
  purchaseSourceTerm,
  type RenewedFamilyBase,
  renewalReview,
  stoppedSubscriptionGrants,
} from '../../../domain/commerce/purchase-delivery'
import { purchaseRefundRevision } from '../../../domain/commerce/purchase-refund'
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
  purchaseRefunds,
  purchaseSourcePeriods,
  purchaseSubscriptionEnds,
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
): Promise<RenewedFamilyBase | undefined> {
  const acquisition = command.component.acquisition
  if (acquisition.kind !== 'renew_license' || command.beneficiary.kind !== 'family')
    return undefined
  const baseId = acquisition.targetLicenseId
  await lockSource(tx, { kind: 'purchase', id: baseId })
  const [source] = await tx
    .select()
    .from(accessGrantSources)
    .where(and(eq(accessGrantSources.kind, 'purchase'), eq(accessGrantSources.id, baseId)))
  if (!source) return { source: null, endsWhereRenewalStarts: false, otherSuccessors: 0 }
  const startsAt = new Date(acquisition.acquiredStartsAt)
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

/**
 * A base familiar cobrada por ciclo teve a assinatura encerrada a pedido (MP-56): a marca é da
 * base. A criança extra confere a marca da base DELA (MP-13, Passo 2), sob a trava da base.
 */
async function subscriptionEndedFor(tx: AccessSourceTransaction, baseSourceId: string) {
  const [ended] = await tx
    .select({ baseSourceId: purchaseSubscriptionEnds.baseSourceId })
    .from(purchaseSubscriptionEnds)
    .where(eq(purchaseSubscriptionEnds.baseSourceId, baseSourceId))
    .limit(1)
  return ended !== undefined
}

/**
 * MP-56: a entrega de um ciclo depois do encerramento a pedido da assinatura (da base, ou da
 * criança extra que acompanha a base encerrada, MP-13 do Passo 2). Sob a trava da
 * fonte: grava o período pago (o mesmo começo com outro fim é conflito), refaz a cobertura de
 * TODOS os períodos pagos (`stoppedSubscriptionGrants`: carência entre ciclos, corte no maior fim
 * pago) e publica a revisão só se ela mudar. A geração do ciclo não precisa mais bater com a
 * versão da fonte: o encerramento já criou revisões próprias, e a cobertura é a união dos períodos
 * pagos, que não depende da ordem.
 */
async function deliverAfterSubscriptionEnd(
  tx: AccessSourceTransaction,
  input: Readonly<{
    command: ComponentFulfillmentCommand
    plan: PurchaseDeliveryPlan
    term: PurchaseSourceTerm
    currentVersion: number
    hash: string
    sourceOperationId: string
    now: Date
  }>,
) {
  const { command, plan, term, currentVersion, hash, sourceOperationId, now } = input
  // Os períodos já gravados mais o desta entrega. O período só é gravado DEPOIS da fonte (a
  // chave estrangeira exige a fonte, que não existe se o encerramento chegou antes da base); o
  // mesmo começo com outro fim conflita na gravação e a transação volta inteira.
  const recorded = currentVersion
    ? await tx
        .select({
          startsAt: purchaseSourcePeriods.periodStartsAt,
          endsAt: purchaseSourcePeriods.periodEndsAt,
        })
        .from(purchaseSourcePeriods)
        .where(
          and(
            eq(purchaseSourcePeriods.sourceKind, 'purchase'),
            eq(purchaseSourcePeriods.sourceId, plan.source.id),
          ),
        )
    : []
  const periods = [
    ...recorded
      .filter((period) => period.startsAt.getTime() !== Date.parse(term.periodStartsAt))
      .map((period) => ({
        startsAt: period.startsAt.toISOString(),
        endsAt: period.endsAt.toISOString(),
      })),
    { startsAt: term.periodStartsAt, endsAt: term.periodEndsAt },
  ]
  const current = currentVersion
    ? await tx
        .select()
        .from(accessGrants)
        .where(
          and(
            eq(accessGrants.sourceKind, 'purchase'),
            eq(accessGrants.sourceId, plan.source.id),
            eq(accessGrants.sourceVersion, currentVersion),
            eq(accessGrants.status, 'active'),
          ),
        )
        .limit(1_001)
    : []
  if (current.length > 1_000)
    throw new EntitlementConflictError('Cobertura adquirida excede o limite; revisão necessária.')
  const version = currentVersion + 1
  // A cobertura vigente entra junto (nunca some o que já vale, inclusive de antes dos períodos
  // gravados); os períodos pagos devolvem a carência entre ciclos que um corte anterior tirou.
  const grants = stoppedSubscriptionGrants(
    plan,
    command,
    periods,
    version,
    current.map((row) =>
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
  if (!grants) throw new EntitlementConflictError('Ciclo sem período pago depois do encerramento.')
  // P1-10: como na entrega de sempre, biblioteca só de biblioteca publicada e vigente.
  const libraryIds = grants.flatMap((grant) =>
    grant.resource.kind === 'activity_library' ? [grant.resource.libraryId] : [],
  )
  const publishable = await lockPublishableActivityLibraries(tx, libraryIds)
  if (libraryIds.some((id) => !publishable.has(id.toLowerCase())))
    throw new EntitlementConflictError(
      'A biblioteca desta compra não está publicada; a entrega precisa de revisão.',
    )
  const coverage = (
    items: readonly { resource: unknown; startsAt: string; endsAt: string | null }[],
  ) =>
    JSON.stringify(
      // O jsonb devolve as chaves em outra ordem: compara pelo JSON canônico.
      items.map((grant) => canonicalJson([grant.resource, grant.startsAt, grant.endsAt])).sort(),
    )
  const unchanged =
    current.length > 0 &&
    coverage(
      current.map((row) => ({
        resource: row.resource,
        startsAt: row.startsAt.toISOString(),
        endsAt: row.endsAt?.toISOString() ?? null,
      })),
    ) === coverage(grants)
  const source = { ...plan.source, version: unchanged ? currentVersion : version }
  if (!unchanged)
    await applyAccessSourceInTransaction(
      tx,
      {
        operationId: sourceOperationId,
        expectedVersion: currentVersion,
        source,
        beneficiary: plan.beneficiary,
        profileCapacity: plan.capacity,
        state: 'confirmed',
        grants,
      },
      now,
    )
  await recordPurchaseSourcePeriod(tx, term, command.operationId, now)
  const allocationIds: string[] = []
  // A geração 1 pode chegar depois de outras (fora de ordem): a escolha dela entra sempre.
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
        { operationId: command.operationId, allocationId, source, profileId },
        now,
      )
      allocationIds.push(allocationId)
    }
  const receipt = ComponentFulfillmentReceiptSchema.parse({
    status: 'completed',
    operationId: command.operationId,
    source,
    grantIds: unchanged ? current.map((row) => row.id) : grants.map((grant) => grant.id),
    allocationIds,
  })
  await recordReceipt(tx, command.operationId, hash, source.version, receipt, now)
  return receipt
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
      // Decisão 5: o pagamento desta entrega já foi estornado (o estorno chegou antes dela). Nada
      // é concedido; o recibo de revisão não entra no ledger, e a marca não é apagada nunca.
      const [refunded] = await tx
        .select({ effect: purchaseRefunds.effect })
        .from(purchaseRefunds)
        .where(eq(purchaseRefunds.fulfillmentOperationId, command.operationId))
        .limit(1)
      if (refunded)
        return ComponentFulfillmentReceiptSchema.parse({
          status: 'needs_review',
          operationId: command.operationId,
          reason: 'O pagamento desta entrega foi estornado; nada foi concedido.',
        })
      const renewal = renewalReview(command, await readRenewedFamilyBase(tx, command))
      if (renewal) return renewal
      // A extra numa base vigente: a base é travada e lida primeiro; a marca de encerramento dela
      // é lida sob a mesma trava (o encerramento grava a marca sob a trava da base).
      const existingBase = await readExistingFamilyBase(tx, command)
      const delivery = command.component.delivery
      const extraBaseEnded =
        existingBase !== undefined &&
        existingBase.source !== null &&
        delivery.kind === 'family_profile_extension' &&
        delivery.parent.kind === 'existing_family_license' &&
        (await subscriptionEndedFor(tx, delivery.parent.licenseId))
      const plan = purchaseDeliveryPlan(command, existingBase, {
        baseSubscriptionEnded: extraBaseEnded,
      })
      if (plan.status !== 'ready') return plan
      await lockSource(tx, plan.source)
      const [current] = await tx.select().from(accessGrantSources).where(sourceKey(plan.source))
      // MP-56: a assinatura já foi encerrada a pedido. O ciclo pago antes do encerramento pode
      // chegar depois dele (reentrega fora de ordem): entra pelos períodos pagos, sem a carência.
      // MP-13 (Passo 2): a criança extra que acompanha a base encerrada entra do mesmo jeito,
      // refeita pelos períodos pagos DELA (terminando no fim pago, como a base).
      const term = purchaseSourceTerm(command, plan.source.id)
      if (
        term &&
        ((term.baseSourceId === null &&
          command.component.duration.kind === 'billing_cycle' &&
          (await subscriptionEndedFor(tx, term.sourceId))) ||
          (term.baseSourceId !== null && extraBaseEnded))
      )
        return deliverAfterSubscriptionEnd(tx, {
          command,
          plan,
          term,
          currentVersion: current?.version ?? 0,
          hash,
          sourceOperationId,
          now,
        })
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
      // MP-56: o encerramento fica gravado mesmo antes de a base chegar; o ciclo pago que chegar
      // depois (fora de ordem) termina no fim pago, sem a carência.
      await tx
        .insert(purchaseSubscriptionEnds)
        .values({
          baseSourceId: baseId,
          orderId: command.orderId,
          componentId: command.componentId,
          operationId: command.operationId,
          recordedAt: now,
        })
        .onConflictDoNothing()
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
   * Estorno TOTAL do pagamento que financiou uma entrega (decisão 5, 24/12/2026). Trava a entrega
   * estornada (a mesma trava da entrega: as duas nunca correm juntas) e depois a fonte; grava a
   * marca do estorno (a entrega que vier depois não concede nada) e, se a entrega já aconteceu,
   * revoga só o que ela concedeu (`purchaseRefundRevision`): corta na hora, mantém os ciclos
   * anteriores e manda para a conferência quando há acesso pago depois dele. Idempotente pela
   * operação; outra operação sobre a mesma entrega repete a conta e não muda mais nada.
   */
  async refundPurchase(input: PurchaseRefundCommand, now: Date): Promise<PurchaseRefundReceipt> {
    const command = PurchaseRefundCommandSchema.parse(input)
    validClock(now)
    const hash = sha256Hex(JSON.stringify({ kind: 'purchase-refund-v1', command }))
    const sourceId = purchaseSourceId(command.orderId, command.componentId)
    const key = { kind: 'purchase' as const, id: sourceId }
    return this.db.transaction(async (tx) => {
      await lockAccessOperations(tx, [command.operationId, command.fulfillmentOperationId])
      const prior = await commercialReplay(
        tx,
        command.operationId,
        hash,
        PurchaseRefundReceiptSchema,
      )
      if (prior) return prior
      await lockSource(tx, key)
      const finish = async (receipt: PurchaseRefundReceipt, version: number) => {
        await tx
          .insert(purchaseRefunds)
          .values({
            fulfillmentOperationId: command.fulfillmentOperationId,
            sourceId,
            orderId: command.orderId,
            componentId: command.componentId,
            operationId: command.operationId,
            periodStartsAt: new Date(command.period.startsAt),
            periodEndsAt: command.period.endsAt === null ? null : new Date(command.period.endsAt),
            effect: receipt.status === 'completed' ? receipt.effect : receipt.status,
            recordedAt: now,
          })
          .onConflictDoNothing()
        await recordReceipt(tx, command.operationId, hash, version, receipt, now)
        return receipt
      }
      const delivered = await readAccessOperation(tx, command.fulfillmentOperationId)
      if (!delivered)
        return finish({ status: 'not_delivered', operationId: command.operationId }, 0)
      const fulfilled = ComponentFulfillmentReceiptSchema.safeParse(delivered.result)
      if (
        !fulfilled.success ||
        fulfilled.data.status !== 'completed' ||
        fulfilled.data.source.id !== sourceId
      )
        throw new EntitlementConflictError(
          'Recibo da entrega estornada indisponível; revisão necessária.',
        )
      const [source] = await tx.select().from(accessGrantSources).where(sourceKey(key))
      if (!source) throw new EntitlementConflictError('Fonte da entrega estornada ausente.')
      const unchanged = () =>
        finish(
          {
            status: 'completed',
            operationId: command.operationId,
            effect: 'unchanged',
            source: { kind: 'purchase', id: sourceId, version: source.version },
          },
          source.version,
        )
      // Já revogada (outro estorno do mesmo pedido, ou a equipe): não há o que cortar.
      if (source.state !== 'confirmed') return unchanged()
      const beneficiary =
        source.beneficiaryKind === 'family'
          ? { kind: 'family' as const, familyId: source.beneficiaryId }
          : source.beneficiaryKind === 'profile'
            ? { kind: 'profile' as const, profileId: source.beneficiaryId }
            : { kind: 'institution' as const, institutionId: source.beneficiaryId }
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
        throw new EntitlementConflictError(
          'Cobertura adquirida excede o limite; revisão necessária.',
        )
      const revision = purchaseRefundRevision(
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
        command.period,
        now,
      )
      if (revision.kind === 'review')
        return finish(
          { status: 'needs_review', operationId: command.operationId, reason: revision.reason },
          source.version,
        )
      if (revision.kind === 'unchanged') return unchanged()
      const version = source.version + 1
      await applyAccessSourceInTransaction(
        tx,
        {
          operationId: stableAccessId('purchase-refund-source', command.operationId, sourceId),
          expectedVersion: source.version,
          source: { ...key, version },
          beneficiary,
          profileCapacity: source.profileCapacity,
          ...(revision.kind === 'revoke'
            ? { state: 'revoked' as const, endCause: 'commercial_end' as const, grants: [] }
            : { state: 'confirmed' as const, grants: revision.grants }),
        },
        now,
      )
      // O período pago estornado sai das contas seguintes (cotação de extras e renovação): termina
      // no corte, ou some quando o corte é no começo dele. A marca guarda o período original.
      const periodKey = and(
        eq(purchaseSourcePeriods.sourceKind, 'purchase'),
        eq(purchaseSourcePeriods.sourceId, sourceId),
        eq(purchaseSourcePeriods.periodStartsAt, new Date(command.period.startsAt)),
      )
      const cutAt =
        revision.kind === 'cut'
          ? new Date(revision.cutAt)
          : new Date(Math.max(now.getTime(), Date.parse(command.period.startsAt)))
      if (cutAt.getTime() <= Date.parse(command.period.startsAt))
        await tx.delete(purchaseSourcePeriods).where(periodKey)
      else
        await tx
          .update(purchaseSourcePeriods)
          .set({ periodEndsAt: cutAt })
          .where(and(periodKey, gt(purchaseSourcePeriods.periodEndsAt, cutAt)))
      return finish(
        {
          status: 'completed',
          operationId: command.operationId,
          effect: revision.kind === 'revoke' ? 'revoked' : 'cut',
          source: { kind: 'purchase', id: sourceId, version },
        },
        version,
      )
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
