import {
  OWNED_ACTIVITY_DEMO_PURPOSE,
  type OwnedActivityDemoCursor,
  OwnedActivityDemoPageSchema,
} from '@sistemazero/core/activity-demos-list'
import { and, asc, desc, eq, sql } from 'drizzle-orm'
import { attemptErrors } from '../../../domain/activity-attempts/attempt'
import type {
  ActivityDemoRecord,
  ActivityDemoRevisionRecord,
} from '../../../domain/activity-demos/demo'
import type { ActivityDemoStore } from '../../../domain/ports/activity-demos.port'
import { readAccessGrantEvidence } from './access-rights.repository'
import {
  demoWork,
  insertDemoWorkStart,
  readActivityDemoCapabilitiesOn,
} from './activity-demo-continuity'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import type { Database } from './db'
import {
  accessWorkStarts,
  activityAttemptOperations,
  activityGuardianDemoRevisions,
  activityGuardianDemos,
  activityRevisions,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Demonstrações do responsável ("Experimentar como adulto"). Ver `ActivityDemoStore`. */
export class DrizzleActivityDemoRepository implements ActivityDemoStore<Tx> {
  async list(
    tx: Tx,
    accountId: string,
    scopeHash: string,
    limit: number,
    after: OwnedActivityDemoCursor | null,
    beforeSql: () => Promise<void>,
  ) {
    await beforeSql()
    await assertAdultNamespaceOpen(tx, accountId)
    await beforeSql()
    const rows = await tx
      .select({
        demoId: activityGuardianDemos.id,
        libraryId: activityGuardianDemos.libraryId,
        activityId: activityGuardianDemos.activityId,
        revisionId: activityGuardianDemos.revisionId,
        variantId: activityGuardianDemos.variantId,
        title: sql<string>`coalesce(${activityRevisions.title},'Experimento')`,
        createdAt: sql<string>`to_char(${activityGuardianDemos.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
        originState: sql<
          'recorded' | 'unqualified'
        >`case when exists(select 1 from ${accessWorkStarts} ws
        where ws.work->>'kind'='activity_demo' and ws.work->>'demoId'=${activityGuardianDemos.id}::text
          and ws.work->>'accountId'=${accountId} and ws.owner->>'kind'='adult_account' and ws.owner->>'accountId'=${accountId}
          and ws.started_at=${activityGuardianDemos.createdAt}) then 'recorded' else 'unqualified' end`,
      })
      .from(activityGuardianDemos)
      .leftJoin(activityRevisions, eq(activityRevisions.id, activityGuardianDemos.revisionId))
      .where(
        and(
          eq(activityGuardianDemos.accountId, accountId),
          after
            ? sql`(${activityGuardianDemos.createdAt}, ${activityGuardianDemos.id}) < (${after.createdAt}::timestamptz,${after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(desc(activityGuardianDemos.createdAt), desc(activityGuardianDemos.id))
      .limit(limit + 1)
    const items = rows.slice(0, limit),
      last = items.at(-1),
      hasMore = rows.length > limit
    return OwnedActivityDemoPageSchema.parse({
      items,
      hasMore,
      nextCursor:
        hasMore && last
          ? {
              purpose: OWNED_ACTIVITY_DEMO_PURPOSE,
              scopeHash,
              createdAt: last.createdAt,
              id: last.demoId,
            }
          : null,
    })
  }
  async recordedStarts(
    tx: Tx,
    demo: ActivityDemoRecord,
    profileId: string,
    beforeSql: () => Promise<void>,
  ) {
    await beforeSql()
    const rows = await tx
      .select({ id: accessWorkStarts.id })
      .from(accessWorkStarts)
      .where(
        and(
          eq(accessWorkStarts.profileId, profileId),
          sql`${accessWorkStarts.work} = ${JSON.stringify(demoWork(demo))}::jsonb`,
          sql`${accessWorkStarts.owner} = ${JSON.stringify({ kind: 'adult_account', accountId: demo.accountId })}::jsonb`,
        ),
      )
      .limit(1001)
    return new Set(rows.map((row) => row.id))
  }

  async hasOriginal(tx: Tx, demo: ActivityDemoRecord, beforeSql: () => Promise<void>) {
    await beforeSql()
    const [row] = await tx
      .select({ id: accessWorkStarts.id })
      .from(accessWorkStarts)
      .where(
        and(
          sql`${accessWorkStarts.work} = ${JSON.stringify({ kind: 'activity_demo', demoId: demo.id, accountId: demo.accountId })}::jsonb`,
          sql`${accessWorkStarts.owner} = ${JSON.stringify({ kind: 'adult_account', accountId: demo.accountId })}::jsonb`,
          eq(accessWorkStarts.startedAt, demo.createdAt),
        ),
      )
      .limit(1)
    return Boolean(row)
  }
  async opening(
    tx: Tx,
    accountId: string,
    operationId: string,
    requestHash: string,
    beforeSql: () => Promise<void>,
  ) {
    await beforeSql()
    const [row] = await tx
      .select()
      .from(activityAttemptOperations)
      .where(
        and(
          eq(activityAttemptOperations.actorId, accountId),
          eq(activityAttemptOperations.operationId, operationId),
        ),
      )
      .limit(1)
    if (!row) return null
    if (
      !['demo.open', 'demo.reopen'].includes(row.kind) ||
      row.requestHash !== requestHash ||
      typeof row.response.demoId !== 'string'
    )
      throw attemptErrors.operation()
    return row.response.demoId
  }
  async findByTarget(
    tx: Tx,
    accountId: string,
    revisionId: string,
    variantId: string,
    beforeSql: () => Promise<void>,
  ) {
    await beforeSql()
    const [row] = await tx
      .select()
      .from(activityGuardianDemos)
      .where(
        and(
          eq(activityGuardianDemos.accountId, accountId),
          eq(activityGuardianDemos.revisionId, revisionId),
          eq(activityGuardianDemos.variantId, variantId),
        ),
      )
      .limit(1)
    return row ?? null
  }
  async evidence(tx: Tx, profileId: string, libraryId: string, beforeSql: () => Promise<void>) {
    return readAccessGrantEvidence(
      tx,
      {
        profileId,
        resource: { kind: 'activity_library', libraryId, catalogAudience: 'family' },
        action: 'start',
      },
      beforeSql,
    )
  }
  recordStart: ActivityDemoStore<Tx>['recordStart'] = insertDemoWorkStart
  capabilities: ActivityDemoStore<Tx>['capabilities'] = readActivityDemoCapabilitiesOn
  async open(tx: Tx, demo: ActivityDemoRecord, beforeSql: () => Promise<void>) {
    await beforeSql()
    const [created] = await tx
      .insert(activityGuardianDemos)
      .values(demo)
      .onConflictDoNothing()
      .returning()
    if (created) return created
    // Outra operação abriu o mesmo alvo. Ler a vencedora após o conflito.
    await beforeSql()
    const [row] = await tx
      .select()
      .from(activityGuardianDemos)
      .where(
        and(
          eq(activityGuardianDemos.accountId, demo.accountId),
          eq(activityGuardianDemos.revisionId, demo.revisionId),
          eq(activityGuardianDemos.variantId, demo.variantId),
        ),
      )
      .limit(1)
    if (!row) throw attemptErrors.version()
    return row
  }

  async find(tx: Tx, id: string, beforeSql: () => Promise<void>) {
    await beforeSql()
    const [row] = await tx
      .select()
      .from(activityGuardianDemos)
      .where(eq(activityGuardianDemos.id, id))
      .limit(1)
    return row ?? null
  }

  async latest(
    tx: Tx,
    demoId: string,
    beforeSql: () => Promise<void>,
  ): Promise<ActivityDemoRevisionRecord[]> {
    await beforeSql()
    return tx
      .selectDistinctOn([activityGuardianDemoRevisions.stepId])
      .from(activityGuardianDemoRevisions)
      .where(eq(activityGuardianDemoRevisions.demoId, demoId))
      .orderBy(
        asc(activityGuardianDemoRevisions.stepId),
        desc(activityGuardianDemoRevisions.revision),
      )
  }

  async insertRevision(
    tx: Tx,
    input: Parameters<ActivityDemoStore<Tx>['insertRevision']>[1],
    now: Date,
    beforeSql: () => Promise<void>,
  ) {
    await beforeSql()
    const [latest] = await tx
      .select()
      .from(activityGuardianDemoRevisions)
      .where(
        and(
          eq(activityGuardianDemoRevisions.demoId, input.demoId),
          eq(activityGuardianDemoRevisions.stepId, input.stepId),
        ),
      )
      .orderBy(desc(activityGuardianDemoRevisions.revision))
      .limit(1)
    if ((latest?.revision ?? 0) !== input.expectedRevision) throw attemptErrors.projectConflict()
    if (latest && latest.sha256 === input.sha256) return latest
    await beforeSql()
    const [row] = await tx
      .insert(activityGuardianDemoRevisions)
      .values({
        id: input.id,
        demoId: input.demoId,
        stepId: input.stepId,
        revision: input.expectedRevision + 1,
        sha256: input.sha256,
        bytes: input.bytes,
        storageKey: input.storageKey,
        operationId: input.operationId,
        createdAt: now,
      })
      .onConflictDoNothing()
      .returning()
    if (!row) throw attemptErrors.projectConflict()
    return row
  }
}
