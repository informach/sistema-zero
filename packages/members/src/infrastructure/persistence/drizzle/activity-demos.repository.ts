import { and, asc, desc, eq } from 'drizzle-orm'
import { attemptErrors } from '../../../domain/activity-attempts/attempt'
import type {
  ActivityDemoRecord,
  ActivityDemoRevisionRecord,
} from '../../../domain/activity-demos/demo'
import type { ActivityDemoStore } from '../../../domain/ports/activity-demos.port'
import type { Database } from './db'
import { activityGuardianDemoRevisions, activityGuardianDemos } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Demonstrações do responsável ("Experimentar como adulto"). Ver `ActivityDemoStore`. */
export class DrizzleActivityDemoRepository implements ActivityDemoStore<Tx> {
  async open(tx: Tx, demo: ActivityDemoRecord, beforeSql: () => Promise<void>) {
    await beforeSql()
    await tx.insert(activityGuardianDemos).values(demo).onConflictDoNothing()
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
