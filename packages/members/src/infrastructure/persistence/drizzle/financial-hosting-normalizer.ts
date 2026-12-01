import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import type { HostingSource } from '@sistemazero/core/multiplayer'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { normalizeAdministrativeHostingSource } from '../../../domain/entitlement/administrative-hosting-source'
import { normalizeEntitlementAdminTimeline } from '../../../domain/entitlement/entitlement-admin-timeline'
import { scopeFinancialCaptures } from '../../../domain/entitlement/financial-admin-coverage'
import { normalizeFinancialCaptures } from '../../../domain/entitlement/financial-coverage'
import { FINANCIAL_HOSTING_NORMALIZER as normalizer } from '../../../domain/entitlement/financial-hosting-normalization'
import { FinancialSourceConflictError } from '../../../domain/entitlement/financial-source.errors'
import { readPurchasedHostingBenefits } from '../../../domain/entitlement/hosting-snapshot-benefits'
import {
  createMuralVisitorSnapshot,
  MURAL_GIFT_ACCESS,
} from '../../../domain/entitlement/mural-visitor'
import type { FinancialSourceScope } from '../../../domain/ports/financial-source-transaction.port'
import type { HostingSourceProposal } from '../../../domain/studio/hosting-source-state'
import { HostingSourceUnavailableError } from '../../../domain/studio/hosting-source-state'
import type { Database } from './db'
import { entitlementAdminActions as audit } from './entitlement-admin-schema'
import { DrizzleHostingSourceStore } from './hosting-source.store'
import { entitlements } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
const MAX_SOURCE_ENTITLEMENTS = 130 // Frozen contract <=128 products, plus known derived visitor rows.
const MAX_SOURCE_ENTITLEMENT_BYTES = 4 * 1024 * 1024
const MAX_SOURCE_ACTIONS = 4096

/**
 * Called only from the fenced financial UoW with its verified observation and confirmed Auth buyer.
 * Reads actual account-owned SQL rows; no caller-supplied entitlement, source proposal or catalog RPC.
 * The UoW verifies its financial proof again before committing all these writes together.
 */
export async function normalizeFinancialHosting(
  tx: Transaction,
  scope: Pick<FinancialSourceScope, 'accountId' | 'source' | 'observation' | 'contracts'>,
  clock: () => Date,
) {
  if (!scope.source) throw new FinancialSourceConflictError()
  const source = scope.source,
    observation = scope.observation,
    contract = await scope.contracts.find(scope.accountId, source)
  if (!contract || contract.fulfilledAt === null || contract.accountId !== scope.accountId)
    throw new FinancialSourceConflictError()
  const selector = and(
    eq(entitlements.userId, scope.accountId),
    eq(entitlements.sourceKind, source.kind),
    eq(entitlements.sourceId, source.id),
  )
  const metadata = await tx
    .select({
      id: entitlements.id,
      bytes: sql<number>`octet_length(${entitlements.snapshot}::text)`,
    })
    .from(entitlements)
    .where(selector)
    .orderBy(asc(entitlements.id))
    .limit(MAX_SOURCE_ENTITLEMENTS + 1)
  if (metadata.length > MAX_SOURCE_ENTITLEMENTS) throw new HostingSourceUnavailableError()
  let bytes = 0
  for (const row of metadata) {
    if (!Number.isSafeInteger(row.bytes) || row.bytes <= 0)
      throw new HostingSourceUnavailableError()
    bytes += row.bytes
    if (bytes > MAX_SOURCE_ENTITLEMENT_BYTES) throw new HostingSourceUnavailableError()
  }
  if (!metadata.length) throw new FinancialSourceConflictError()
  const rows = await tx
    .select()
    .from(entitlements)
    .where(
      and(
        selector,
        inArray(
          entitlements.id,
          metadata.map(({ id }) => id),
        ),
      ),
    )
    .orderBy(asc(entitlements.id))
    .limit(MAX_SOURCE_ENTITLEMENTS + 1)
  if (rows.length !== metadata.length) throw new FinancialSourceConflictError()
  const actions = await tx
    .select()
    .from(audit)
    .where(
      inArray(
        audit.entitlementId,
        rows.map(({ id }) => id),
      ),
    )
    .orderBy(asc(audit.entitlementId), asc(audit.resultingVersion))
    .limit(MAX_SOURCE_ACTIONS + 1)
  if (actions.length > MAX_SOURCE_ACTIONS) throw new HostingSourceUnavailableError()
  const grouped = new Map<string, typeof actions>()
  for (const action of actions) {
    const history = grouped.get(action.entitlementId) ?? []
    history.push(action)
    grouped.set(action.entitlementId, history)
  }
  const originalItems = new Map(contract.fulfillment.items.map((item) => [item.productId, item])),
    seen = new Set<string>(),
    prepared = new Map<string, ReturnType<typeof normalizeFinancialCaptures>>(),
    results: { source: HostingSource; sourceVersion: number; status: 'resolved' | 'review' }[] = []
  for (const row of rows) {
    const item = originalItems.get(row.productId)
    if (!item) {
      // A generated visitor receipt is expressly non-hosting, not an unapproved legacy benefit map.
      const visitor = (['kids', 'adult'] as const).find(
        (audience) => row.productId === MURAL_GIFT_ACCESS[audience].visitorProductId,
      )
      const included =
        visitor &&
        contract.accessPolicy.mode === 'fixed' &&
        source.kind === 'payment' &&
        contract.fulfillment.items.some(
          (entry) =>
            entry.kind === 'community' &&
            entry.fulfillment.accessType === 'community' &&
            entry.fulfillment.courseRef === MURAL_GIFT_ACCESS[visitor].fullRef,
        )
      if (
        !visitor ||
        !included ||
        canonicalJson(row.snapshot) !==
          canonicalJson(
            createMuralVisitorSnapshot(
              contract.fulfillment.offerId,
              contract.fulfillment.offerSlug,
              row.grantedAt,
              visitor,
            ),
          )
      )
        throw new FinancialSourceConflictError()
      continue
    }
    if (seen.has(row.productId)) throw new FinancialSourceConflictError()
    seen.add(row.productId)
    const snapshot = row.snapshot
    if (
      row.userId !== scope.accountId ||
      row.offerId !== contract.fulfillment.offerId ||
      row.sourceKind !== source.kind ||
      row.sourceId !== source.id ||
      row.subscriptionId !== (source.kind === 'subscription' ? source.id : null) ||
      snapshot.schemaVersion !== 2 ||
      snapshot.purchaseContract?.version !== 2 ||
      snapshot.purchaseContract.contractHash !== contract.contractHash ||
      snapshot.purchaseContract.termsVersion !== contract.termsVersion ||
      snapshot.productId !== row.productId ||
      snapshot.offerId !== contract.fulfillment.offerId ||
      snapshot.offerSlug !== contract.fulfillment.offerSlug ||
      snapshot.sku !== item.sku ||
      snapshot.kind !== item.kind ||
      snapshot.name !== item.name ||
      snapshot.resolvedAt !== row.grantedAt.toISOString() ||
      canonicalJson(snapshot.fulfillment) !== canonicalJson(item.fulfillment) ||
      canonicalJson(snapshot.accessPolicy) !== canonicalJson(contract.accessPolicy)
    )
      throw new FinancialSourceConflictError()
    const normalizedSource: HostingSource = {
        kind: source.kind === 'payment' ? 'purchase' : 'subscription',
        id: `${source.id}:entitlement:${row.id}`,
      },
      store = new DrizzleHostingSourceStore(
        tx,
        { accountId: scope.accountId, source: normalizedSource },
        clock,
      ),
      previous = await store.read(),
      history = grouped.get(row.id) ?? [],
      snapshotHash = digest(snapshot),
      authority = {
        entitlementId: row.id,
        ownerId: row.userId,
        productId: row.productId,
        sourceKind: row.sourceKind,
        sourceId: row.sourceId,
        snapshotHash,
      },
      asOf = clock().toISOString(),
      timeline = normalizeEntitlementAdminTimeline(history, authority, asOf),
      administrative = await normalizeAdministrativeHostingSource(row, history, asOf),
      benefits = await readPurchasedHostingBenefits(snapshot),
      knownFinancialRevoke =
        source.kind === 'payment' &&
        observation.snapshot.facts.captures.some(
          (capture) =>
            capture.state === 'REFUNDED' &&
            capture.refundedAt !== null &&
            capture.refundedAt === row.revokedAt?.toISOString(),
        ),
      priorUnexplained =
        previous?.resolution.status === 'review' &&
        previous.resolution.reason === 'administrative-state-unexplained',
      retainedUnexplainedHash = priorUnexplained
        ? previous.dependencies.find((entry) => entry.kind === 'admin' && entry.id === row.id)?.hash
        : undefined,
      unexplainedHash = digest({
        version: 1,
        reason: 'administrative-state-unexplained',
        entitlementId: row.id,
        revokedAt: row.revokedAt?.toISOString() ?? null,
        actions: history.map(({ id, payloadHash }) => ({ id, payloadHash })),
      }),
      unexplainedRevocation =
        (!knownFinancialRevoke && row.status === 'revoked' && timeline.status === 'none') ||
        (priorUnexplained &&
          !(knownFinancialRevoke && retainedUnexplainedHash === unexplainedHash)),
      admin = {
        kind: 'admin' as const,
        id: row.id,
        version:
          timeline.status === 'none'
            ? 0
            : timeline.status === 'resolved' && administrative.status !== 'unresolved'
              ? timeline.revision
              : null,
        hash: digest(history.map(({ id, payloadHash }) => ({ id, payloadHash }))),
      },
      // An unexplained negative state is durable uncertainty. Merely flipping the row active
      // cannot erase it. A real matching financial revoke may establish its actual cut; otherwise
      // this financial source needs reviewed history. Explicit manual authority stays independent.
      financialAdmin = unexplainedRevocation
        ? { ...admin, version: null, hash: retainedUnexplainedHash ?? unexplainedHash }
        : row.status === 'pending'
          ? { ...admin, version: null }
          : admin,
      benefit = {
        kind: 'benefits' as const,
        id: row.id,
        version: benefits.status === 'resolved' ? 0 : null,
        hash: digest(benefits),
      },
      primary = {
        kind: 'payments' as const,
        id: source.id,
        version: observation.reference.sourceVersion,
        hash: observation.reference.snapshotHash,
      },
      actualAuthority = {
        kind: 'entitlement' as const,
        entitlementId: row.id,
        ownerId: row.userId,
        productId: row.productId,
        origin: { kind: source.kind, id: source.id },
        snapshotHash,
      },
      definition = {
        version: 1 as const,
        accountId: scope.accountId,
        source: normalizedSource,
        beneficiary: { kind: 'account' as const },
        authority: actualAuthority,
        dependencyKeys: [normalizer, admin, benefit, primary].map(({ kind, id }) => ({ kind, id })),
      }
    const latestAction = timeline.status === 'resolved' ? timeline.actions.at(-1) : undefined,
      effectiveAt =
        latestAction &&
        Date.parse(latestAction.effectiveAt) > Date.parse(observation.snapshot.capturedAt)
          ? latestAction.effectiveAt
          : observation.snapshot.capturedAt
    let resolution: HostingSourceProposal['resolution']
    if (unexplainedRevocation)
      resolution = { status: 'review', reason: 'administrative-state-unexplained' }
    else if (financialAdmin.version === null)
      resolution = { status: 'review', reason: 'administrative-intent-unresolved' }
    else if (benefits.status !== 'resolved')
      resolution = { status: 'review', reason: 'benefits-unresolved' }
    else if (!benefits.benefits.singlePlayer && !benefits.benefits.multiplayer)
      // An immutable absence of hosting is a known denial, independent of monetary uncertainty.
      resolution = { status: 'resolved', effectiveAt, intervals: [] }
    else {
      const oneTimeStartsAt =
          source.kind === 'payment'
            ? (snapshot.accessStartsAt ?? row.grantedAt.toISOString())
            : null,
        terms = { accessPolicy: contract.accessPolicy, oneTimeStartsAt },
        key = canonicalJson(terms)
      let captures = prepared.get(key)
      if (!captures) {
        captures = normalizeFinancialCaptures(observation.snapshot, terms)
        prepared.set(key, captures)
      }
      const coverage = scopeFinancialCaptures(captures, {
        scope: authority,
        actions: history,
        asOf,
      })
      resolution =
        coverage.status === 'review'
          ? {
              status: 'review',
              reason: coverage.reason.startsWith('financial')
                ? 'financial-facts-unresolved'
                : 'administrative-intent-unresolved',
            }
          : {
              status: 'resolved',
              effectiveAt,
              intervals: coverage.coverage.windows.map(({ startsAt, endsAt }) => ({
                startsAt,
                endsAt,
                benefits: {
                  singlePlayer: benefits.benefits.singlePlayer,
                  multiplayer: benefits.benefits.multiplayer,
                },
              })),
            }
    }
    const stored = await store.write({
      definition,
      dependencies: [normalizer, financialAdmin, benefit, primary],
      resolution,
    })
    results.push({
      source: definition.source,
      sourceVersion: stored.snapshot.sourceVersion,
      status: stored.snapshot.resolution.status,
    })
    if (history.length) {
      const manualDefinition = {
        ...definition,
        source: { kind: 'manual' as const, id: `entitlement-admin:${row.id}` },
        dependencyKeys: [normalizer, admin, benefit].map(({ kind, id }) => ({ kind, id })),
      }
      const manual = await new DrizzleHostingSourceStore(
        tx,
        { accountId: scope.accountId, source: manualDefinition.source },
        clock,
      ).write({
        definition: manualDefinition,
        dependencies: [normalizer, admin, benefit],
        resolution:
          administrative.status === 'resolved'
            ? {
                status: 'resolved',
                effectiveAt: administrative.authority.effectiveAt,
                intervals: administrative.intervals,
              }
            : { status: 'review', reason: 'administrative-intent-unresolved' },
      })
      results.push({
        source: manualDefinition.source,
        sourceVersion: manual.snapshot.sourceVersion,
        status: manual.snapshot.resolution.status,
      })
    }
  }
  if (seen.size !== contract.fulfillment.items.length) throw new FinancialSourceConflictError()
  return results
}
function digest(value: unknown) {
  return createHash('sha256').update(canonicalJson(value)).digest('hex')
}
