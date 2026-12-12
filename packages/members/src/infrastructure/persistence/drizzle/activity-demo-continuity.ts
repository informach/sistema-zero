import type { ActivityDemoCapabilities } from '@sistemazero/core/activity-guidance'
import { and, eq, sql } from 'drizzle-orm'
import { licenseCoverage } from '../../../domain/access-rights/access-decision'
import type { GrantEvidence } from '../../../domain/access-rights/access-facts'
import type { FamilyDependencySnapshot } from '../../../domain/access-rights/family-dependency-snapshot'
import { stableAccessId } from '../../../domain/access-rights/stable-id'
import { projectWorkContinuity } from '../../../domain/access-rights/work-continuity'
import type { OriginalWorkStart } from '../../../domain/access-rights/work-start'
import type { ActivityDemoRecord } from '../../../domain/activity-demos/demo'
import { DEMO_NOTICE_LEAD_MS, DemoNoticeRecordSchema } from '../../../domain/activity-demos/notice'
import {
  ActivityAccessDeniedError,
  ActivityAccessUnavailableError,
} from '../../../domain/activity-library/errors'
import {
  ACCESS_EVIDENCE_PROFILE_BATCH_MAX,
  readAccessGrantEvidence,
  readProfileGrantEvidenceBatchOn,
} from './access-rights.repository'
import {
  DrizzleAccessRightsOperationsRepository,
  insertWorkStartsInTransaction,
} from './access-rights-operations.repository'
import { lockSource } from './access-source-ledger'
import type { Database } from './db'
import {
  accessGrantSources,
  accessGrants,
  accessWorkStarts,
  activityAttemptOperations,
  activityGuardianDemos,
  profileAllocations,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Destructive GC only, AFTER native account/quota locks. Never acquire source locks after this. */
export async function lockDemoRetentionSourcesOn(tx: Tx, beforeSql: () => Promise<void>) {
  await beforeSql()
  await tx.execute(
    sql`lock table ${accessGrantSources}, ${accessGrants}, ${profileAllocations} in share mode nowait`,
  )
  await beforeSql()
}
export const demoWork = (demo: Pick<ActivityDemoRecord, 'id' | 'accountId'>) => ({
  kind: 'activity_demo' as const,
  demoId: demo.id,
  accountId: demo.accountId,
})

export async function lockDemoWorkSources(
  tx: Tx,
  demo: ActivityDemoRecord,
  profileId: string,
  beforeSql: () => Promise<void>,
) {
  await beforeSql()
  const starts = await tx
    .select({
      kind: accessWorkStarts.sourceKind,
      id: accessWorkStarts.sourceId,
      profileId: accessWorkStarts.profileId,
    })
    .from(accessWorkStarts)
    .where(and(sql`${accessWorkStarts.work} = ${JSON.stringify(demoWork(demo))}::jsonb`))
    .limit(1001)
  if (starts.length > 1000) throw new ActivityAccessUnavailableError()
  const facts: GrantEvidence[] = []
  const ids = [...new Set([profileId, ...starts.map((start) => start.profileId)])].sort()
  for (let i = 0; i < ids.length; i += ACCESS_EVIDENCE_PROFILE_BATCH_MAX) {
    const batch = await readProfileGrantEvidenceBatchOn(
      tx,
      ids.slice(i, i + ACCESS_EVIDENCE_PROFILE_BATCH_MAX),
      beforeSql,
      undefined,
      { kind: 'activity_library', libraryId: demo.libraryId, catalogAudience: 'family' },
    )
    for (const scoped of batch.values()) {
      if (facts.length + scoped.length > 1000) throw new ActivityAccessUnavailableError()
      facts.push(...scoped)
    }
  }
  const sources = new Map(
    [...starts, ...facts.map((item) => item.source)].map((source) => [
      `${source.kind}:${source.id}`,
      { kind: source.kind, id: source.id },
    ]),
  )
  for (const key of [...sources.keys()].sort()) {
    const source = sources.get(key)
    if (source) await lockSource(tx, source, beforeSql)
  }
}

/** The same preparation/revalidation as child starts, with a distinct adult owner. */
export async function insertDemoWorkStart(
  tx: Tx,
  demo: ActivityDemoRecord,
  original: OriginalWorkStart,
  beforeSql: () => Promise<void>,
) {
  const command = original.command
  if (
    command.owner?.accountId !== demo.accountId ||
    command.work.kind !== 'activity_demo' ||
    command.work.demoId !== demo.id ||
    command.work.accountId !== demo.accountId ||
    command.licensedResource.kind !== 'activity_library' ||
    command.licensedResource.libraryId !== demo.libraryId ||
    original.startedAt.getTime() < demo.createdAt.getTime() ||
    (!command.admission && original.startedAt.getTime() !== demo.createdAt.getTime())
  )
    throw new ActivityAccessDeniedError()
  await beforeSql()
  const [stored] = await tx
    .select()
    .from(activityGuardianDemos)
    .where(eq(activityGuardianDemos.id, demo.id))
    .limit(1)
  if (
    !stored ||
    stored.accountId !== demo.accountId ||
    stored.libraryId !== demo.libraryId ||
    stored.createdAt.getTime() !== demo.createdAt.getTime()
  )
    throw new ActivityAccessDeniedError()
  if (command.admission) {
    await beforeSql()
    const [first] = await tx
      .select({ id: accessWorkStarts.id })
      .from(accessWorkStarts)
      .where(
        and(
          sql`${accessWorkStarts.work} = ${JSON.stringify(demoWork(demo))}::jsonb`,
          sql`${accessWorkStarts.owner} = ${JSON.stringify(command.owner)}::jsonb`,
          eq(accessWorkStarts.startedAt, demo.createdAt),
        ),
      )
      .limit(1)
    if (!first)
      throw new ActivityAccessDeniedError('A origem inicial desta demonstração precisa de revisão.')
  }
  for (const source of original.sources) await lockSource(tx, source, beforeSql)
  const facts = await readAccessGrantEvidence(
    tx,
    {
      profileId: command.profileId,
      resource: command.licensedResource,
      action: command.admission ? 'read' : 'start',
    },
    beforeSql,
    original.dependency,
  )
  original.revalidate(facts)
  await insertWorkStartsInTransaction(tx, original.rows, original.startedAt, beforeSql)
}

export type ActivityDemoRetentionFacts = Readonly<{
  state: 'active' | 'ended' | 'unqualified' | 'security'
  accountId: string
  demoId: string
  lastCoverageEnd: string | null
  retentionEligibleAt: string | null
  noticeState: 'not_required' | 'not_notified' | 'notified'
  noticeId: string | null
  notifiedAt: string | null
  cleanupNotBefore: string | null
}>

/** Calendar months, clamped at month end; never createdAt + 365 days. */
export function demoRetentionEnd(endedAt: number, months = 12) {
  const end = new Date(endedAt)
  const target = end.getUTCMonth() + months
  const year = end.getUTCFullYear() + Math.floor(target / 12),
    month = target % 12,
    day = end.getUTCDate()
  end.setUTCDate(1)
  end.setUTCFullYear(year)
  end.setUTCMonth(month)
  end.setUTCDate(Math.min(day, new Date(Date.UTC(year, month + 1, 0)).getUTCDate()))
  return end.toISOString()
}

async function coverageOn(
  tx: Tx,
  demo: ActivityDemoRecord,
  beforeSql: () => Promise<void>,
  now: Date,
  profileId?: string,
  dependency?: FamilyDependencySnapshot,
) {
  const resource = demoWork(demo)
  await beforeSql()
  const starts = await tx
    .select()
    .from(accessWorkStarts)
    .where(
      and(
        sql`${accessWorkStarts.work} = ${JSON.stringify(resource)}::jsonb`,
        sql`${accessWorkStarts.owner} = ${JSON.stringify({ kind: 'adult_account', accountId: demo.accountId })}::jsonb`,
      ),
    )
    .limit(1001)
  const segments = await DrizzleAccessRightsOperationsRepository.workCoverageSegments(
    tx,
    { work: resource, limit: 1001 },
    beforeSql,
    dependency,
  )
  let uncertain =
    !starts.length ||
    !starts.some((start) => start.startedAt.getTime() === demo.createdAt.getTime()) ||
    starts.length > 1000 ||
    segments.length > 1000 ||
    starts.some((start) => !segments.some((segment) => segment.workStartId === start.id))
  const active = new Map<string, GrantEvidence[]>()
  let financialUncertain = false
  const ids = [
    ...new Set([...starts.map((start) => start.profileId), ...(profileId ? [profileId] : [])]),
  ].sort()
  for (let i = 0; i < ids.length; i += ACCESS_EVIDENCE_PROFILE_BATCH_MAX) {
    const batch = await readProfileGrantEvidenceBatchOn(
      tx,
      ids.slice(i, i + ACCESS_EVIDENCE_PROFILE_BATCH_MAX),
      beforeSql,
      dependency,
      { kind: 'activity_library', libraryId: demo.libraryId, catalogAudience: 'family' },
    )
    for (const [id, facts] of batch) {
      if (facts.some((fact) => ['unknown', 'unavailable'].includes(fact.source.state)))
        uncertain = true
      if (
        facts.some(
          (fact) =>
            fact.familyDependency?.state === 'unavailable' &&
            fact.source.state === 'confirmed' &&
            fact.grant.status === 'active' &&
            fact.allocation?.state === 'active',
        )
      )
        financialUncertain = true
      active.set(id, facts)
    }
  }
  return { starts, segments, active, uncertain, financialUncertain, now }
}

function retentionOf(
  demo: ActivityDemoRecord,
  data: Awaited<ReturnType<typeof coverageOn>>,
): ActivityDemoRetentionFacts {
  const result = (
    state: ActivityDemoRetentionFacts['state'],
    ended: number | null = null,
  ): ActivityDemoRetentionFacts => ({
    state,
    accountId: demo.accountId,
    demoId: demo.id,
    lastCoverageEnd: ended === null ? null : new Date(ended).toISOString(),
    retentionEligibleAt: ended === null ? null : demoRetentionEnd(ended),
    noticeState: ended === null ? 'not_required' : 'not_notified',
    noticeId: null,
    notifiedAt: null,
    cleanupNotBefore: null,
  })
  if (data.segments.some((segment) => segment.ending?.cause === 'security_revoked'))
    return result('security')
  if (data.uncertain) return result('unqualified')
  for (const [id, facts] of data.active) {
    const selection = {
      profileId: id,
      resource: {
        kind: 'activity_library' as const,
        libraryId: demo.libraryId,
        catalogAudience: 'family' as const,
      },
      action: 'read' as const,
    }
    if (licenseCoverage(selection, facts, data.now).state === 'covered') return result('active')
  }
  if (data.financialUncertain) return result('unqualified')
  // A recorded source with a future/current funded segment also prevents premature retirement.
  if (data.segments.some((segment) => segment.segmentEndMs > data.now.getTime()))
    return result('active')
  const ended = Math.max(...data.segments.map((segment) => segment.segmentEndMs))
  return Number.isFinite(ended) ? result('ended', ended) : result('unqualified')
}

/** Private GC reader: caller must already own the account/quota locks and its purpose budget. */
export async function readActivityDemoRetentionFactsOn(
  tx: Tx,
  demoId: string,
  beforeSql: () => Promise<void>,
  now: Date = new Date(),
  dependency?: FamilyDependencySnapshot,
): Promise<ActivityDemoRetentionFacts | null> {
  await beforeSql()
  const [demo] = await tx
    .select()
    .from(activityGuardianDemos)
    .where(eq(activityGuardianDemos.id, demoId))
    .limit(1)
  if (!demo) return null
  return withNotice(
    tx,
    retentionOf(demo, await coverageOn(tx, demo, beforeSql, now, undefined, dependency)),
    beforeSql,
    now,
  )
}

export const demoNoticeId = (
  facts: Pick<ActivityDemoRetentionFacts, 'accountId' | 'demoId' | 'lastCoverageEnd'>,
) =>
  stableAccessId(
    'activity-demo-retention-notice',
    facts.accountId,
    facts.demoId,
    facts.lastCoverageEnd ?? '',
  )

async function withNotice(
  tx: Tx,
  facts: ActivityDemoRetentionFacts,
  beforeSql: () => Promise<void>,
  now: Date,
) {
  if (facts.state !== 'ended' || !facts.lastCoverageEnd || !facts.retentionEligibleAt) return facts
  await beforeSql()
  const [row] = await tx
    .select()
    .from(activityAttemptOperations)
    .where(
      and(
        eq(activityAttemptOperations.actorId, facts.accountId),
        eq(activityAttemptOperations.operationId, demoNoticeId(facts)),
        eq(activityAttemptOperations.kind, 'demo.retention_notice'),
      ),
    )
    .limit(1)
  const parsed = DemoNoticeRecordSchema.safeParse(row?.response)
  if (!parsed.success) return facts
  const notice = parsed.data
  if (
    notice.request.accountId !== facts.accountId ||
    notice.request.demoId !== facts.demoId ||
    notice.request.coverageEndedAt !== facts.lastCoverageEnd ||
    notice.request.retentionEligibleAt !== facts.retentionEligibleAt ||
    notice.status !== 'delivered' ||
    notice.deliveredAt === null ||
    notice.messageId === null ||
    Date.parse(notice.deliveredAt) > now.getTime()
  )
    return facts
  return {
    ...facts,
    noticeState: 'notified' as const,
    noticeId: notice.request.operationId,
    notifiedAt: notice.deliveredAt,
    cleanupNotBefore: new Date(
      Math.max(
        Date.parse(facts.retentionEligibleAt),
        Date.parse(notice.deliveredAt) + DEMO_NOTICE_LEAD_MS,
      ),
    ).toISOString(),
  }
}

export async function readActivityDemoCapabilitiesOn(
  tx: Tx,
  demo: ActivityDemoRecord,
  profileId: string,
  now: Date,
  beforeSql: () => Promise<void>,
  dependency?: FamilyDependencySnapshot,
): Promise<ActivityDemoCapabilities> {
  const data = await coverageOn(tx, demo, beforeSql, now, profileId, dependency)
  const retention = await withNotice(tx, retentionOf(demo, data), beforeSql, now)
  const resource = {
    kind: 'activity_library' as const,
    libraryId: demo.libraryId,
    catalogAudience: 'family' as const,
  }
  const continuities =
    data.uncertain || data.financialUncertain
      ? []
      : data.segments
          .filter((segment) => segment.segmentEndMs <= now.getTime())
          .flatMap((segment) => projectWorkContinuity(segment, now).grants)
  const currentEnds = (action: 'read' | 'edit' | 'execute' | 'export') => {
    const ends: number[] = []
    for (const [id, facts] of data.active)
      for (const fact of facts) {
        const coverage = licenseCoverage({ profileId: id, resource, action }, [fact], now)
        if (coverage.state === 'covered')
          // The factual lease bounds this operation; the UI displays the funded period.
          ends.push(
            Math.min(
              ...[
                fact.grant.endsAt,
                fact.allocation?.endsAt ?? null,
                fact.familyDependency?.state === 'known'
                  ? fact.familyDependency.dependentUntil
                  : null,
              ].map((end) => (end === null ? Infinity : Date.parse(end))),
            ),
          )
      }
    return ends
  }
  const endFor = (action: 'read' | 'edit' | 'execute' | 'export') =>
    Math.max(
      -Infinity,
      ...currentEnds(action),
      ...continuities
        .filter((grant) => grant.actions.includes(action))
        .map((grant) => (grant.endsAt === null ? Infinity : Date.parse(grant.endsAt))),
    )
  const allowed = (action: 'read' | 'edit' | 'execute' | 'export') =>
    retention.state !== 'security' &&
    !data.uncertain &&
    (currentEnds(action).length > 0 || (!data.financialUncertain && endFor(action) > now.getTime()))
  const endString = (action: 'read' | 'edit') =>
    Number.isFinite(endFor(action)) ? new Date(endFor(action)).toISOString() : null
  return {
    state:
      retention.state === 'security'
        ? 'security'
        : data.uncertain
          ? 'legacy_unqualified'
          : currentEnds('read').length
            ? 'active'
            : data.financialUncertain
              ? 'legacy_unqualified'
              : allowed('read')
                ? 'continuity'
                : 'expired',
    canEdit: allowed('edit'),
    canExecute: allowed('execute'),
    canRead: allowed('read'),
    canExport: allowed('export'),
    editUntil: endString('edit'),
    readUntil: endString('read'),
    lastCoverageEnd: retention.lastCoverageEnd,
    retentionEligibleAt: retention.retentionEligibleAt,
    noticeState: retention.noticeState,
    noticeDeliveredAt: retention.notifiedAt,
    cleanupNotBefore: retention.cleanupNotBefore,
  }
}
