import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import type { HostingSource } from '@sistemazero/core/multiplayer'
import { and, asc, eq, inArray, or, sql } from 'drizzle-orm'
import { captureEntitlementCoursePolicyDependency } from '../../../domain/entitlement/course-access-policy'
import { captureEntitlementAccessDefinition } from '../../../domain/entitlement/entitlement-access-definition'
import {
  ENTITLEMENT_ACCESS_NORMALIZER,
  type EntitlementAccessProposal,
} from '../../../domain/entitlement/entitlement-access-state'
import { scopePurchasedEntitlementCaptures } from '../../../domain/entitlement/financial-admin-coverage'
import { normalizeFinancialCaptures } from '../../../domain/entitlement/financial-coverage'
import { FINANCIAL_HOSTING_NORMALIZER as normalizer } from '../../../domain/entitlement/financial-hosting-normalization'
import { FinancialSourceConflictError } from '../../../domain/entitlement/financial-source.errors'
import { readPurchasedHostingBenefits } from '../../../domain/entitlement/hosting-snapshot-benefits'
import { normalizeLicensedCourseCaptures } from '../../../domain/entitlement/licensed-course-coverage'
import {
  createMuralVisitorSnapshot,
  fullMuralAudienceOf,
  MURAL_GIFT_ACCESS,
} from '../../../domain/entitlement/mural-visitor'
import {
  normalizeMuralVisitorCaptures,
  scopeMuralVisitorCaptures,
} from '../../../domain/entitlement/mural-visitor-coverage'
import type {
  FinancialRightsNormalization,
  FinancialSourceScope,
} from '../../../domain/ports/financial-source-transaction.port'
import {
  type HostingSourceProposal,
  HostingSourceProposalSchema,
  HostingSourceUnavailableError,
} from '../../../domain/studio/hosting-source-state'
import type { Database } from './db'
import { DrizzleEntitlementAccessStore } from './entitlement-access.store'
import { ENTITLEMENT_ACCESS_DEFINITION_BATCH_BYTES } from './entitlement-access-definition.store'
import { entitlementAccessDefinitions } from './entitlement-access-schema'
import { entitlementAdminActions as audit } from './entitlement-admin-schema'
import { financialSourceApplicationHash } from './financial-source-record'
import { DrizzleHostingSourceStore } from './hosting-source.store'
import { entitlements } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
const MAX_SOURCE_ENTITLEMENTS = 130 // Frozen contract <=128 products, plus known derived visitor rows.
const MAX_SOURCE_ENTITLEMENT_BYTES = 4 * 1024 * 1024
const MAX_SOURCE_ACTIONS = 4096
export const FINANCIAL_NORMALIZED_HOSTING_SOURCE_MAX_BYTES = 16 * 1024 * 1024

/**
 * Called only from the fenced financial UoW with its verified observation and confirmed Auth buyer.
 * Reads actual account-owned SQL rows; no caller-supplied entitlement, source proposal or catalog RPC.
 * The UoW verifies its financial proof again before committing all these writes together.
 */
export async function normalizeFinancialEntitlementsAndHosting(
  tx: Transaction,
  scope: Pick<FinancialSourceScope, 'accountId' | 'source' | 'observation' | 'contracts'>,
  clock: () => Date,
): Promise<FinancialRightsNormalization> {
  if (!scope.source) throw new FinancialSourceConflictError()
  const source = scope.source,
    observation = scope.observation,
    contract = await scope.contracts.find(scope.accountId, source)
  if (!contract || contract.fulfilledAt === null || contract.accountId !== scope.accountId)
    throw new FinancialSourceConflictError()
  const muralAudience = fullMuralAudienceOf(contract.fulfillment),
    visitorAudience =
      contract.accessPolicy.mode === 'fixed' ||
      (contract.accessPolicy.mode === 'billing_cycle' && muralAudience === 'kids')
        ? muralAudience
        : null,
    visitorKey = visitorAudience
      ? `${source.kind === 'subscription' ? 'subscription-visitor' : 'payment'}:${source.id}:${MURAL_GIFT_ACCESS[visitorAudience].visitorProductId}`
      : null
  const selector = or(
    and(
      eq(entitlements.userId, scope.accountId),
      eq(entitlements.sourceKind, source.kind),
      eq(entitlements.sourceId, source.id),
    ),
    visitorKey ? eq(entitlements.idempotencyKey, visitorKey) : undefined,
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
    licensedCaptures = new Map<string, ReturnType<typeof normalizeLicensedCourseCaptures>>(),
    hostProposals: HostingSourceProposal[] = [],
    accessProposals: EntitlementAccessProposal[] = [],
    definitions = new Map<string, ReturnType<typeof captureEntitlementAccessDefinition>>()
  const accessStore = new DrizzleEntitlementAccessStore(
    tx,
    { accountId: scope.accountId, source },
    clock,
  )
  const previousAccess = await accessStore.readMany(rows.map(({ id }) => id))
  const previousHashes = [
    ...new Set([...previousAccess.values()].map((entry) => entry.proposal.licensed.hash)),
  ]
  const previousDefinitions = previousHashes.length
    ? await tx
        .select({
          hash: entitlementAccessDefinitions.definitionHash,
          reason: entitlementAccessDefinitions.reason,
        })
        .from(entitlementAccessDefinitions)
        .where(inArray(entitlementAccessDefinitions.definitionHash, previousHashes))
    : []
  const previousReasons = new Map(previousDefinitions.map((entry) => [entry.hash, entry.reason]))
  const reference = observation.reference
  const financialInputHash = await financialSourceApplicationHash({
    accountId: scope.accountId,
    contractHash: contract.contractHash,
    sourceKind: source.kind,
    sourceId: source.id,
    consumerId: reference.consumerId,
    sourceVersion: reference.sourceVersion,
    eventId: reference.eventId,
    snapshotHash: reference.snapshotHash,
  })
  let definitionBytes = 0,
    hostingBytes = 0
  function rememberDefinition(raw: unknown) {
    const captured = captureEntitlementAccessDefinition(raw)
    if (!definitions.has(captured.definitionHash)) {
      definitionBytes += new TextEncoder().encode(captured.body).byteLength
      if (definitionBytes > ENTITLEMENT_ACCESS_DEFINITION_BATCH_BYTES)
        throw new HostingSourceUnavailableError()
      definitions.set(captured.definitionHash, captured)
    }
    return {
      hash: captured.definitionHash,
      status: captured.definition.status,
      intervalCount: captured.definition.intervals.length,
    }
  }
  function rememberHosting(raw: HostingSourceProposal) {
    const parsed = HostingSourceProposalSchema.safeParse(raw)
    if (!parsed.success) throw new HostingSourceUnavailableError()
    hostingBytes += new TextEncoder().encode(canonicalJson(parsed.data)).byteLength
    if (hostingBytes > FINANCIAL_NORMALIZED_HOSTING_SOURCE_MAX_BYTES)
      throw new HostingSourceUnavailableError()
    hostProposals.push(parsed.data)
  }
  for (const row of rows) {
    const item = originalItems.get(row.productId)
    if (!item) {
      // Its explicit derivation is prepared after the full original anchor has been checked below.
      if (
        !visitorAudience ||
        row.productId !== MURAL_GIFT_ACCESS[visitorAudience].visitorProductId ||
        row.idempotencyKey !== visitorKey ||
        row.userId !== scope.accountId ||
        row.offerId !== contract.fulfillment.offerId ||
        row.sourceKind !== 'payment' ||
        row.subscriptionId !== null ||
        (source.kind === 'payment' && row.sourceId !== source.id) ||
        canonicalJson(row.snapshot) !==
          canonicalJson(
            createMuralVisitorSnapshot(
              contract.fulfillment.offerId,
              contract.fulfillment.offerSlug,
              row.grantedAt,
              visitorAudience,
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
    }
    const previous = await new DrizzleHostingSourceStore(
      tx,
      { accountId: scope.accountId, source: normalizedSource },
      clock,
    ).read()
    const history = grouped.get(row.id) ?? [],
      snapshotHash = digest(snapshot),
      asOf = clock().toISOString()
    const terms = {
      accessPolicy: contract.accessPolicy,
      oneTimeStartsAt:
        source.kind === 'payment' ? (snapshot.accessStartsAt ?? row.grantedAt.toISOString()) : null,
    }
    const key = canonicalJson(terms),
      courseKey = canonicalJson({ terms, policy: snapshot.courseAccessPolicy ?? null })
    let financial = prepared.get(key)
    if (!financial) {
      financial = normalizeFinancialCaptures(observation.snapshot, terms)
      prepared.set(key, financial)
    }
    let course = licensedCaptures.get(courseKey)
    if (!course) {
      course = normalizeLicensedCourseCaptures(
        observation.snapshot,
        terms,
        snapshot.courseAccessPolicy,
      )
      licensedCaptures.set(courseKey, course)
    }
    const rights = scopePurchasedEntitlementCaptures(financial, course, {
      entitlement: row,
      actions: history,
      asOf,
    })
    const timeline = rights.status === 'resolved' ? rights.context.timeline : null
    const benefits = await readPurchasedHostingBenefits(snapshot)
    const previousCourse = previousAccess.get(row.id)
    const priorUnexplained =
      (previous?.resolution.status === 'review' &&
        previous.resolution.reason === 'administrative-state-unexplained') ||
      (previousCourse &&
        previousReasons.get(previousCourse.proposal.licensed.hash) ===
          'administrative-state-unexplained')
    const retainedUnexplainedHash = priorUnexplained
      ? previous?.dependencies.find((entry) => entry.kind === 'admin' && entry.id === row.id)?.hash
      : undefined
    const knownFinancialRevoke =
      source.kind === 'payment' &&
      observation.snapshot.facts.captures.some(
        (capture) =>
          capture.state === 'REFUNDED' &&
          capture.refundedAt !== null &&
          capture.refundedAt === row.revokedAt?.toISOString(),
      )
    const unexplainedHash = digest({
      version: 1,
      reason: 'administrative-state-unexplained',
      entitlementId: row.id,
      revokedAt: row.revokedAt?.toISOString() ?? null,
      actions: history.map(({ id, payloadHash }) => ({ id, payloadHash })),
    })
    const unexplainedRevocation =
      (!knownFinancialRevoke && row.status === 'revoked' && timeline?.status === 'none') ||
      (priorUnexplained && !(knownFinancialRevoke && retainedUnexplainedHash === unexplainedHash))
    const admin = {
      kind: 'admin' as const,
      id: row.id,
      version: timeline === null ? null : timeline.status === 'none' ? 0 : timeline.revision,
      hash: digest(history.map(({ id, payloadHash }) => ({ id, payloadHash }))),
    }
    const financialAdmin = unexplainedRevocation
      ? { ...admin, version: null, hash: retainedUnexplainedHash ?? unexplainedHash }
      : row.status === 'pending'
        ? { ...admin, version: null }
        : admin
    const benefit = {
      kind: 'benefits' as const,
      id: row.id,
      version: benefits.status === 'resolved' ? 0 : null,
      hash: digest(benefits),
    }
    const primary = {
      kind: 'payments' as const,
      id: source.id,
      version: reference.sourceVersion,
      hash: reference.snapshotHash,
    }
    const definition = {
      version: 1 as const,
      accountId: scope.accountId,
      source: normalizedSource,
      beneficiary: { kind: 'account' as const },
      authority: {
        kind: 'entitlement' as const,
        entitlementId: row.id,
        ownerId: row.userId,
        productId: row.productId,
        origin: { kind: source.kind, id: source.id },
        snapshotHash,
      },
      dependencyKeys: [normalizer, admin, benefit, primary].map(({ kind, id }) => ({ kind, id })),
    }
    const latestAction = timeline?.status === 'resolved' ? timeline.actions.at(-1) : undefined
    const effectiveAt =
      latestAction &&
      Date.parse(latestAction.effectiveAt) > Date.parse(observation.snapshot.capturedAt)
        ? latestAction.effectiveAt
        : observation.snapshot.capturedAt
    let resolution: HostingSourceProposal['resolution']
    if (unexplainedRevocation)
      resolution = { status: 'review', reason: 'administrative-state-unexplained' }
    else if (financialAdmin.version === null || rights.status !== 'resolved')
      resolution = { status: 'review', reason: 'administrative-intent-unresolved' }
    else if (benefits.status !== 'resolved')
      resolution = { status: 'review', reason: 'benefits-unresolved' }
    else if (!benefits.benefits.singlePlayer && !benefits.benefits.multiplayer)
      resolution = { status: 'resolved', effectiveAt, intervals: [] }
    else
      resolution =
        rights.financial.status === 'review'
          ? {
              status: 'review',
              reason: rights.financial.reason.startsWith('financial')
                ? 'financial-facts-unresolved'
                : 'administrative-intent-unresolved',
            }
          : {
              status: 'resolved',
              effectiveAt,
              intervals: rights.financial.coverage.windows.map(({ startsAt, endsAt }) => ({
                startsAt,
                endsAt,
                benefits: {
                  singlePlayer: benefits.benefits.singlePlayer,
                  multiplayer: benefits.benefits.multiplayer,
                },
              })),
            }
    rememberHosting({
      definition,
      dependencies: [normalizer, financialAdmin, benefit, primary],
      resolution,
    })
    if (history.length) {
      rememberHosting({
        definition: {
          ...definition,
          source: { kind: 'manual', id: `entitlement-admin:${row.id}` },
          dependencyKeys: [normalizer, admin, benefit].map(({ kind, id }) => ({ kind, id })),
        },
        dependencies: [normalizer, admin, benefit],
        resolution:
          timeline?.status === 'resolved' && latestAction && benefits.status === 'resolved'
            ? {
                status: 'resolved',
                effectiveAt: latestAction.effectiveAt,
                intervals:
                  benefits.benefits.singlePlayer || benefits.benefits.multiplayer
                    ? timeline.extensions.map(({ startsAt, endsAt }) => ({
                        startsAt,
                        endsAt,
                        benefits: {
                          singlePlayer: benefits.benefits.singlePlayer,
                          multiplayer: benefits.benefits.multiplayer,
                        },
                      }))
                    : [],
              }
            : {
                status: 'review',
                reason:
                  benefits.status === 'resolved'
                    ? 'administrative-intent-unresolved'
                    : 'benefits-unresolved',
              },
      })
    }
    const licensed = rememberDefinition(
      unexplainedRevocation
        ? {
            version: 1,
            status: 'review',
            reason: 'administrative-state-unexplained',
            intervals: [],
          }
        : row.status === 'pending' || rights.status !== 'resolved'
          ? {
              version: 1,
              status: 'review',
              reason: 'administrative-intent-unresolved',
              intervals: [],
            }
          : rights.licensed.status === 'review'
            ? { version: 1, status: 'review', reason: rights.licensed.reason, intervals: [] }
            : {
                version: 1,
                status: 'resolved',
                intervals: rights.licensed.coverage.windows.map(({ startsAt, endsAt }) => ({
                  startsAt,
                  endsAt,
                })),
              },
    )
    const manual =
      rights.status !== 'resolved'
        ? rememberDefinition({
            version: 1,
            status: 'review',
            reason: 'administrative-intent-unresolved',
            intervals: [],
          })
        : rights.administrative.status === 'none'
          ? null
          : rememberDefinition({
              version: 1,
              status: 'resolved',
              intervals: rights.administrative.windows.map(({ startsAt, endsAt }) => ({
                startsAt,
                endsAt,
              })),
            })
    accessProposals.push({
      binding: {
        entitlementId: row.id,
        accountId: row.userId,
        productId: row.productId,
        source,
        snapshotHash,
        contractHash: contract.contractHash,
      },
      financial: { reference, inputHash: financialInputHash },
      licensed,
      manual,
      dependencies: [
        ENTITLEMENT_ACCESS_NORMALIZER_DEPENDENCY,
        admin,
        captureEntitlementCoursePolicyDependency(row.id, contract.accessPolicy, snapshot),
        {
          kind: 'payments',
          id: `${source.kind}:${source.id}`,
          version: reference.sourceVersion,
          hash: financialInputHash,
        },
      ],
    })
  }
  if (seen.size !== contract.fulfillment.items.length) throw new FinancialSourceConflictError()
  if (visitorAudience) {
    const visitor = rows.find((row) => row.idempotencyKey === visitorKey),
      fullRef = MURAL_GIFT_ACCESS[visitorAudience].fullRef,
      anchor = rows
        .filter((row) => {
          const item = originalItems.get(row.productId)
          return (
            item?.kind === 'community' &&
            item.fulfillment.accessType === 'community' &&
            item.fulfillment.courseRef === fullRef
          )
        })
        .sort((a, b) => a.productId.localeCompare(b.productId))[0]
    if (!visitor || !anchor) throw new FinancialSourceConflictError()
    const history = grouped.get(visitor.id) ?? [],
      coverage = normalizeMuralVisitorCaptures(observation.snapshot, {
        version: 1,
        audience: visitorAudience,
        financialSource: source,
        originPaymentId: visitor.sourceId,
        grantedAt: visitor.grantedAt.toISOString(),
        parentAccessPolicy: contract.accessPolicy,
      }),
      rights = scopeMuralVisitorCaptures(coverage, {
        entitlement: visitor,
        actions: history,
        asOf: clock().toISOString(),
      }),
      timeline = rights.status === 'resolved' ? rights.context.timeline : null,
      prior = previousAccess.get(visitor.id),
      priorUnexplained =
        prior &&
        previousReasons.get(prior.proposal.licensed.hash) === 'administrative-state-unexplained',
      retainedHash = priorUnexplained
        ? prior.proposal.dependencies.find((entry) => entry.kind === 'admin')?.hash
        : undefined,
      knownRefund = observation.snapshot.facts.captures.some(
        (capture) =>
          capture.paymentId === visitor.sourceId &&
          capture.state === 'REFUNDED' &&
          capture.refundedAt !== null &&
          capture.refundedAt === visitor.revokedAt?.toISOString(),
      ),
      unexplainedHash = digest({
        version: 1,
        reason: 'administrative-state-unexplained',
        entitlementId: visitor.id,
        revokedAt: visitor.revokedAt?.toISOString() ?? null,
        actions: history.map(({ id, payloadHash }) => ({ id, payloadHash })),
      }),
      unexplained =
        (!knownRefund && visitor.status === 'revoked' && timeline?.status === 'none') ||
        (priorUnexplained && !(knownRefund && retainedHash === unexplainedHash)),
      licensed = rememberDefinition(
        unexplained
          ? {
              version: 1,
              status: 'review',
              reason: 'administrative-state-unexplained',
              intervals: [],
            }
          : visitor.status === 'pending' || rights.status !== 'resolved'
            ? {
                version: 1,
                status: 'review',
                reason: 'administrative-intent-unresolved',
                intervals: [],
              }
            : rights.licensed.status === 'review'
              ? { version: 1, status: 'review', reason: rights.licensed.reason, intervals: [] }
              : {
                  version: 1,
                  status: 'resolved',
                  intervals: rights.licensed.windows.map(({ startsAt, endsAt }) => ({
                    startsAt,
                    endsAt,
                  })),
                },
      ),
      manual =
        rights.status !== 'resolved'
          ? rememberDefinition({
              version: 1,
              status: 'review',
              reason: 'administrative-intent-unresolved',
              intervals: [],
            })
          : rights.administrative.status === 'none'
            ? null
            : rememberDefinition({
                version: 1,
                status: 'resolved',
                intervals: rights.administrative.windows.map(({ startsAt, endsAt }) => ({
                  startsAt,
                  endsAt,
                })),
              })
    accessProposals.push({
      binding: {
        entitlementId: visitor.id,
        accountId: visitor.userId,
        productId: visitor.productId,
        source: { kind: 'payment', id: visitor.sourceId },
        snapshotHash: digest(visitor.snapshot),
        contractHash: contract.contractHash,
        derivation: {
          version: 1,
          kind: 'mural-visitor',
          audience: visitorAudience,
          parentSource: source,
          anchorEntitlementId: anchor.id,
          anchorSnapshotHash: digest(anchor.snapshot),
        },
      },
      financial: { reference, inputHash: financialInputHash },
      licensed,
      manual,
      dependencies: [
        ENTITLEMENT_ACCESS_NORMALIZER_DEPENDENCY,
        {
          kind: 'admin',
          id: visitor.id,
          version: timeline === null ? null : timeline.status === 'none' ? 0 : timeline.revision,
          hash: digest(history.map(({ id, payloadHash }) => ({ id, payloadHash }))),
        },
        captureEntitlementCoursePolicyDependency(
          visitor.id,
          visitor.snapshot.accessPolicy,
          visitor.snapshot,
        ),
        {
          kind: 'payments',
          id: `${source.kind}:${source.id}`,
          version: reference.sourceVersion,
          hash: financialInputHash,
        },
      ],
    })
  }
  // Capacity and every proposal have been prepared before the first shared definition is written.
  const access = await accessStore.writeAll(
    accessProposals,
    [...definitions.values()].map((entry) => entry.definition),
  )
  const hosting: FinancialRightsNormalization['hosting'] = []
  for (const proposal of hostProposals) {
    const stored = await new DrizzleHostingSourceStore(
      tx,
      { accountId: scope.accountId, source: proposal.definition.source },
      clock,
    ).write(proposal)
    hosting.push({
      source: proposal.definition.source,
      sourceVersion: stored.snapshot.sourceVersion,
      status: stored.snapshot.resolution.status,
    })
  }
  return {
    hosting,
    access: access.map(({ snapshot }) => ({
      entitlementId: snapshot.proposal.binding.entitlementId,
      revision: snapshot.revision,
      licensed: snapshot.proposal.licensed.status,
      manual: snapshot.proposal.manual?.status ?? 'none',
    })),
  }
}
const ENTITLEMENT_ACCESS_NORMALIZER_DEPENDENCY = {
  kind: 'normalizer' as const,
  ...ENTITLEMENT_ACCESS_NORMALIZER,
}
function digest(value: unknown) {
  return createHash('sha256').update(canonicalJson(value)).digest('hex')
}
