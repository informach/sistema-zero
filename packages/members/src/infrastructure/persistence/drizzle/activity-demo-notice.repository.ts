import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, gt, sql } from 'drizzle-orm'
import type { FamilyDependencySnapshot } from '../../../domain/access-rights/family-dependency-snapshot'
import {
  type DemoNoticeRecord,
  DemoNoticeRecordSchema,
  type DemoNoticeWindow,
} from '../../../domain/activity-demos/notice'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import type { CurrentDemoDependencyReader } from '../../../domain/ports/current-demo-dependency.port'
import { demoNoticeId, readActivityDemoRetentionFactsOn } from './activity-demo-continuity'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import type { Database } from './db'
import { activityAttemptOperations, activityGuardianDemos } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** No network in this repository. The native operation ledger is private and keyed by adult owner. */
export class DrizzleActivityDemoNoticeRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly dependency?: CurrentDemoDependencyReader,
  ) {}
  async candidates(after?: string, limit = 50) {
    return this.db
      .select({ id: activityGuardianDemos.id })
      .from(activityGuardianDemos)
      .where(after ? gt(activityGuardianDemos.id, after) : undefined)
      .orderBy(asc(activityGuardianDemos.id))
      .limit(limit)
  }
  async inspect(demoId: string, window: DemoNoticeWindow) {
    const dependency = await this.dependency?.prepare(demoId, window.authorityWindow)
    return this.inWindow(window, false, async (tx, budget) => {
      const facts = await readActivityDemoRetentionFactsOn(
        tx,
        demoId,
        budget,
        this.clock(),
        dependency,
      )
      if (facts) {
        await budget()
        await assertAdultNamespaceOpen(tx, facts.accountId)
      }
      return facts
    })
  }
  async load(accountId: string, operationId: string, window: DemoNoticeWindow) {
    return this.inWindow(window, false, async (tx, budget) => {
      await budget()
      await assertAdultNamespaceOpen(tx, accountId)
      await budget()
      const [row] = await tx
        .select()
        .from(activityAttemptOperations)
        .where(
          and(
            eq(activityAttemptOperations.actorId, accountId),
            eq(activityAttemptOperations.operationId, operationId),
            eq(activityAttemptOperations.kind, 'demo.retention_notice'),
          ),
        )
        .limit(1)
      return row ? DemoNoticeRecordSchema.parse(row.response) : null
    })
  }
  async prepare(input: DemoNoticeRecord, window: DemoNoticeWindow) {
    const record = DemoNoticeRecordSchema.parse(input)
    const dependency = await this.dependency?.prepare(record.request.demoId, window.authorityWindow)
    return this.inWindow(window, true, async (tx, budget) => {
      await this.lock(tx, record.request.accountId, budget)
      await this.assertFacts(tx, record, budget, dependency)
      await budget()
      await tx
        .insert(activityAttemptOperations)
        .values({
          actorId: record.request.accountId,
          operationId: record.request.operationId,
          kind: 'demo.retention_notice',
          requestHash: sha256Hex(JSON.stringify(record.request)),
          response: record,
          createdAt: this.clock(),
        })
        .onConflictDoNothing()
      await budget()
      const [row] = await tx
        .select()
        .from(activityAttemptOperations)
        .where(
          and(
            eq(activityAttemptOperations.actorId, record.request.accountId),
            eq(activityAttemptOperations.operationId, record.request.operationId),
          ),
        )
      if (
        row?.kind !== 'demo.retention_notice' ||
        row.requestHash !== sha256Hex(JSON.stringify(record.request))
      )
        throw new ParentAuthorityUnavailableError()
      return DemoNoticeRecordSchema.parse(row.response)
    })
  }
  async observe(
    record: DemoNoticeRecord,
    messageId: string,
    deliveredAt: string | null,
    window: DemoNoticeWindow,
  ) {
    const dependency = await this.dependency?.prepare(record.request.demoId, window.authorityWindow)
    return this.inWindow(window, true, async (tx, budget) => {
      await this.lock(tx, record.request.accountId, budget)
      await this.assertFacts(tx, record, budget, dependency)
      await budget()
      const [row] = await tx
        .select()
        .from(activityAttemptOperations)
        .where(
          and(
            eq(activityAttemptOperations.actorId, record.request.accountId),
            eq(activityAttemptOperations.operationId, record.request.operationId),
            eq(activityAttemptOperations.kind, 'demo.retention_notice'),
          ),
        )
        .for('update')
      const stored = DemoNoticeRecordSchema.parse(row?.response)
      if (
        JSON.stringify(stored.request) !== JSON.stringify(record.request) ||
        (stored.messageId !== null && stored.messageId !== messageId)
      )
        throw new ParentAuthorityUnavailableError()
      const response = DemoNoticeRecordSchema.parse({
        ...stored,
        messageId,
        status: deliveredAt !== null || stored.status === 'delivered' ? 'delivered' : 'accepted',
        deliveredAt: stored.deliveredAt ?? deliveredAt,
      })
      if (response.deliveredAt && Date.parse(response.deliveredAt) > this.clock().getTime())
        throw new ParentAuthorityUnavailableError()
      await budget()
      await tx
        .update(activityAttemptOperations)
        .set({ response })
        .where(
          and(
            eq(activityAttemptOperations.actorId, record.request.accountId),
            eq(activityAttemptOperations.operationId, record.request.operationId),
          ),
        )
      return response
    })
  }
  private async assertFacts(
    tx: Tx,
    record: DemoNoticeRecord,
    budget: () => Promise<void>,
    dependency?: FamilyDependencySnapshot,
  ) {
    const facts = await readActivityDemoRetentionFactsOn(
      tx,
      record.request.demoId,
      budget,
      this.clock(),
      dependency,
    )
    if (
      facts?.state !== 'ended' ||
      facts.accountId !== record.request.accountId ||
      facts.lastCoverageEnd !== record.request.coverageEndedAt ||
      facts.retentionEligibleAt !== record.request.retentionEligibleAt ||
      demoNoticeId(facts) !== record.request.operationId
    )
      throw new ParentAuthorityUnavailableError()
  }
  private async lock(tx: Tx, accountId: string, budget: () => Promise<void>) {
    for (const key of [`members-account:${accountId}`, `creation-quota:${accountId}`]) {
      await budget()
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key},0))`)
    }
    await budget()
    await assertAdultNamespaceOpen(tx, accountId)
  }
  private async inWindow<T>(
    window: DemoNoticeWindow,
    write: boolean,
    work: (tx: Tx, budget: () => Promise<void>) => Promise<T>,
  ) {
    window.assertCurrent()
    const result = await this.db.transaction(
      async (tx) => {
        const budget = async () => {
          const remaining = `${window.remainingMs()}ms`
          await tx.execute(
            sql`select set_config('statement_timeout', ${remaining}, true), set_config('lock_timeout', ${remaining}, true)`,
          )
          window.assertCurrent()
        }
        await budget()
        const value = await work(tx, budget)
        await budget()
        if (write) {
          await tx.execute(sql`set constraints all immediate`)
          await budget()
        }
        return value
      },
      write ? undefined : { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    window.assertCurrent()
    return result
  }
}
