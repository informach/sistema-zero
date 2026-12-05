import { and, eq, inArray, or, sql } from 'drizzle-orm'
import type { Database } from './db'
import {
  accessDecisionAudit,
  accessGrantSources,
  accessGrants,
  accessShadowObservations,
  accessSourceEndings,
  accessWorkContinuity,
  accessWorkStarts,
  activityAttemptOperations,
  activityGuardianDemoRevisions,
  activityGuardianDemos,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Caller owns account→quota. Retention also owns its table SHARE barrier; no source advisory here. */
export async function eraseActivityDemoLedgersOn(
  tx: Tx,
  accountId: string,
  beforeSql: () => Promise<void>,
  demoId?: string,
): Promise<Record<string, number>> {
  const ownedWork = and(
    sql`${accessWorkStarts.work}->>'kind' = 'activity_demo'`,
    sql`${accessWorkStarts.work}->>'accountId' = ${accountId}`,
    sql`${accessWorkStarts.owner}->>'kind' = 'adult_account'`,
    sql`${accessWorkStarts.owner}->>'accountId' = ${accountId}`,
    demoId ? sql`${accessWorkStarts.work}->>'demoId' = ${demoId}` : undefined,
  )
  const starts = tx.select({ id: accessWorkStarts.id }).from(accessWorkStarts).where(ownedWork)
  await beforeSql()
  const receipts = await tx
    .select({ id: accessWorkContinuity.receiptId })
    .from(accessWorkContinuity)
    .where(inArray(accessWorkContinuity.workStartId, starts))
  const ownDerived = and(
    eq(accessGrants.sourceKind, 'work_continuity'),
    sql`${accessGrants.resource}->>'kind' = 'activity_demo'`,
    sql`${accessGrants.resource}->>'accountId' = ${accountId}`,
    demoId ? sql`${accessGrants.resource}->>'demoId' = ${demoId}` : undefined,
  )
  await beforeSql()
  const orphanSources = await tx
    .select({ id: accessGrants.sourceId })
    .from(accessGrants)
    .where(ownDerived)
  const derived = [
    ...new Set([...receipts.map((row) => row.id), ...orphanSources.map((row) => row.id)]),
  ]
  const deleted: Record<string, number> = {}
  const count = async (key: string, work: () => Promise<unknown[]>) => {
    await beforeSql()
    deleted[key] = (await work()).length
  }

  await count('demo_continuity_receipts', () =>
    tx
      .delete(accessWorkContinuity)
      .where(inArray(accessWorkContinuity.workStartId, starts))
      .returning({ id: accessWorkContinuity.receiptId }),
  )
  await count('demo_continuity_grants', () =>
    tx.delete(accessGrants).where(ownDerived).returning({ id: accessGrants.id }),
  )
  if (derived.length) {
    // The original purchase/library source and its child grants are NEVER targets here.
    const unused = sql`${accessGrantSources.kind} = 'work_continuity' and ${inArray(accessGrantSources.id, derived)}
      and not exists(select 1 from ${accessGrants} g where g.source_kind='work_continuity' and g.source_id=${accessGrantSources.id})`
    await count('demo_continuity_endings', () =>
      tx
        .delete(accessSourceEndings)
        .where(
          and(
            eq(accessSourceEndings.sourceKind, 'work_continuity'),
            inArray(
              accessSourceEndings.sourceId,
              tx.select({ id: accessGrantSources.id }).from(accessGrantSources).where(unused),
            ),
          ),
        )
        .returning({ id: accessSourceEndings.sourceId }),
    )
    await count('demo_continuity_sources', () =>
      tx.delete(accessGrantSources).where(unused).returning({ id: accessGrantSources.id }),
    )
  }
  await count('demo_work_starts', () =>
    tx.delete(accessWorkStarts).where(ownedWork).returning({ id: accessWorkStarts.id }),
  )

  const demoIds = tx
    .select({ id: activityGuardianDemos.id })
    .from(activityGuardianDemos)
    .where(
      and(
        eq(activityGuardianDemos.accountId, accountId),
        demoId ? eq(activityGuardianDemos.id, demoId) : undefined,
      ),
    )
  const revisionOperations = tx
    .select({ id: activityGuardianDemoRevisions.operationId })
    .from(activityGuardianDemoRevisions)
    .where(inArray(activityGuardianDemoRevisions.demoId, demoIds))
  await count('demo_private_operations', () =>
    tx
      .delete(activityAttemptOperations)
      .where(
        and(
          eq(activityAttemptOperations.actorId, accountId),
          inArray(activityAttemptOperations.kind, [
            'demo.open',
            'demo.reopen',
            'demo.project',
            'demo.project-key',
            'demo.retention_notice',
          ]),
          demoId
            ? or(
                sql`${activityAttemptOperations.response}->>'demoId' = ${demoId}`,
                sql`(${activityAttemptOperations.response}->'request'->>'purpose')='demo_retention_notice_v1' and (${activityAttemptOperations.response}->'request'->>'accountId')=${accountId} and (${activityAttemptOperations.response}->'request'->>'demoId')=${demoId}`,
                inArray(activityAttemptOperations.operationId, revisionOperations),
              )
            : undefined,
        ),
      )
      .returning({ id: activityAttemptOperations.operationId }),
  )
  const resource = (
    column: typeof accessDecisionAudit.resource | typeof accessShadowObservations.resource,
  ) =>
    and(
      sql`${column}->>'kind' = 'activity_demo'`,
      sql`${column}->>'accountId' = ${accountId}`,
      demoId ? sql`${column}->>'demoId' = ${demoId}` : undefined,
    )
  await count('demo_decision_audit', () =>
    tx
      .delete(accessDecisionAudit)
      .where(resource(accessDecisionAudit.resource))
      .returning({ id: accessDecisionAudit.id }),
  )
  await count('demo_shadow_observations', () =>
    tx
      .delete(accessShadowObservations)
      .where(resource(accessShadowObservations.resource))
      .returning({ id: accessShadowObservations.id }),
  )
  await beforeSql()
  return deleted
}
