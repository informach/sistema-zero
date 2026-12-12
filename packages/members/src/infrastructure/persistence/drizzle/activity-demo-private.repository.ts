import type { AdultRemovalPeerRecord } from '@sistemazero/core/account-removal/peer'
import {
  canonicalDemoPrivateCleanup,
  DEMO_PRIVATE_PURPOSE,
  DemoPrivateCleanupReceiptSchema,
  DemoPrivateConfirmSchema,
  DemoPrivateFailureSchema,
  type DemoPrivateJob,
  DemoPrivateJobSchema,
  type DemoPrivatePermit,
  DemoPrivatePermitSchema,
  DemoPrivateReceiptSchema,
  demoPrivateObjectKey,
  demoPrivateTombstone,
} from '@sistemazero/core/activity-demo-private'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, isNull, lte, or, sql } from 'drizzle-orm'
import {
  DemoPrivateConflictError,
  DemoPrivatePendingError,
} from '../../../domain/activity-demos/private-errors'
import { deterministicSourceId } from '../../../domain/gamification/source-id'
import type { ActivityDemoPrivateObjects } from '../../../domain/ports/activity-demo-private.port'
import type { CurrentDemoDependencyReader } from '../../../domain/ports/current-demo-dependency.port'
import {
  lockDemoRetentionSourcesOn,
  readActivityDemoRetentionFactsOn,
} from './activity-demo-continuity'
import { eraseActivityDemoLedgersOn } from './activity-demo-erasure'
import {
  activityDemoPrivateObjects as objects,
  activityDemoPrivateOperations as operations,
} from './activity-demo-private.schema'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import type { Database } from './db'
import { withPrivateLearningStorage } from './private-learning-storage'
import { activityGuardianDemoRevisions, activityGuardianDemos } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Budget = () => Promise<void>
type Retirement = Readonly<{
  operationId: string
  accountId: string
  kind: 'adult_removal' | 'legacy_account' | 'retention'
  requestHash: string
  demoId?: string
}>
const permitOf = (row: typeof objects.$inferSelect) =>
  DemoPrivatePermitSchema.parse({
    permitId: row.id,
    accountId: row.accountId,
    demoId: row.demoId,
    stepId: row.stepId,
    sha256: row.sha256,
    storageKey: row.storageKey,
  })
export const DEMO_EMISSION_CUT_ID = 'd36c047e-1b55-4e88-b8d3-b77e44d8a777'

/** This repository never sends network requests. All source writes share the native owner TX. */
export class DrizzleActivityDemoPrivateRepository implements ActivityDemoPrivateObjects<Tx> {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
    private readonly dependency?: CurrentDemoDependencyReader,
  ) {}

  /** Maintenance has no user SID. Its original bounded SQL window starts BEFORE pool wait. */
  private window() {
    const authorityWindow = createAuthorityWindow({
      clock: this.clock,
      unavailable: () => new DemoPrivatePendingError(),
    })
    const assertCurrent = () => authorityWindow.remainingMs()
    const beforeSql = async (tx: Tx, leaseEnd?: string) => {
      let remaining = assertCurrent()
      if (leaseEnd) {
        const rest = Date.parse(leaseEnd) - this.clock().getTime()
        if (!Number.isFinite(rest) || rest <= 0) throw new DemoPrivateConflictError()
        authorityWindow.narrow(leaseEnd)
        remaining = authorityWindow.remainingMs()
      }
      await tx.execute(
        sql`select set_config('lock_timeout',${`${remaining}ms`},true),set_config('statement_timeout',${`${remaining}ms`},true)`,
      )
      assertCurrent()
    }
    return { assertCurrent, beforeSql, authorityWindow }
  }

  async assertReady(tx: Tx, beforeSql: Budget) {
    await beforeSql()
    const [cut] = await tx
      .select({ id: operations.id })
      .from(operations)
      .where(eq(operations.id, DEMO_EMISSION_CUT_ID))
    if (!cut) throw new DemoPrivateConflictError()
    await beforeSql()
  }

  /** Explicit operator action AFTER the old deployment is proved absent. Never called by issue. */
  async initializeEmptySource(evidence: { deploymentReference: string; sha256: string }) {
    if (!evidence.deploymentReference.trim() || !/^[a-f0-9]{64}$/.test(evidence.sha256))
      throw new DemoPrivateConflictError()
    const window = this.window()
    return this.db.transaction(async (tx) => {
      await window.beforeSql(tx)
      await tx.execute(
        sql`lock table ${activityGuardianDemos},${activityGuardianDemoRevisions},${objects} in share row exclusive mode`,
      )
      const [previous] = await tx
        .select()
        .from(operations)
        .where(eq(operations.id, DEMO_EMISSION_CUT_ID))
      const requestHash = sha256Hex(JSON.stringify(evidence))
      if (previous) {
        if (previous.requestHash !== requestHash) throw new DemoPrivateConflictError()
        await window.beforeSql(tx)
        return previous
      }
      await window.beforeSql(tx)
      const [counts] = await tx.execute<{
        empty: boolean
      }>(sql`select not exists(select 1 from ${activityGuardianDemos})
        and not exists(select 1 from ${activityGuardianDemoRevisions})
        and not exists(select 1 from ${objects}) as empty`)
      if (!counts?.empty) throw new DemoPrivateConflictError()
      const now = this.clock()
      await window.beforeSql(tx)
      const [row] = await tx
        .insert(operations)
        .values({
          id: DEMO_EMISSION_CUT_ID,
          accountId: null,
          kind: 'emission_cut',
          requestHash,
          manifest: [],
          manifestHash: sha256Hex('[]'),
          emissionEvidence: evidence,
          state: 'confirmed',
          sqlRemovedAt: now,
          confirmedAt: now,
        })
        .returning()
      if (!row) throw new DemoPrivateConflictError()
      await window.beforeSql(tx)
      await tx.execute(sql`set constraints all immediate`)
      window.assertCurrent()
      return row
    })
  }

  async issue(
    tx: Tx,
    input: { accountId: string; demoId: string; stepId: string; sha256: string },
    beforeSql: Budget,
  ) {
    await this.assertReady(tx, beforeSql)
    await beforeSql()
    await assertAdultNamespaceOpen(tx, input.accountId)
    await beforeSql()
    const [demo] = await tx
      .select({ id: activityGuardianDemos.id })
      .from(activityGuardianDemos)
      .where(
        and(
          eq(activityGuardianDemos.id, input.demoId),
          eq(activityGuardianDemos.accountId, input.accountId),
        ),
      )
    if (!demo) throw new DemoPrivateConflictError()
    await beforeSql()
    const [existing] = await tx
      .select()
      .from(objects)
      .where(
        and(
          eq(objects.accountId, input.accountId),
          eq(objects.demoId, input.demoId),
          eq(objects.stepId, input.stepId),
          eq(objects.sha256, input.sha256),
          isNull(objects.operationId),
        ),
      )
      .limit(1)
    if (existing) return permitOf(existing)
    const permitId = crypto.randomUUID(),
      now = this.clock()
    const permit = DemoPrivatePermitSchema.parse({
      ...input,
      permitId,
      storageKey: demoPrivateObjectKey({ ...input, permitId }),
    })
    await beforeSql()
    await tx.insert(objects).values({
      id: permitId,
      ...input,
      storageKey: permit.storageKey,
      issuedAt: now,
      notBefore: now,
    })
    await beforeSql()
    return permit
  }

  async requireIssued(tx: Tx, input: DemoPrivatePermit, beforeSql: Budget): Promise<string> {
    const permit = DemoPrivatePermitSchema.parse(input)
    await beforeSql()
    const [row] = await tx
      .select()
      .from(objects)
      .where(eq(objects.id, permit.permitId))
      .for('update')
    if (
      !row ||
      JSON.stringify(permitOf(row)) !== JSON.stringify(permit) ||
      row.operationId ||
      row.attempts !== 0
    )
      throw new DemoPrivateConflictError()
    await beforeSql()
    await tx
      .update(objects)
      .set({ committedAt: row.committedAt ?? this.clock() })
      .where(eq(objects.id, row.id))
    await beforeSql()
    return row.storageKey
  }

  /** Caller holds account→quota locks and captures before deleting either demo table. */
  async retireInTransaction(tx: Tx, input: Retirement, beforeSql: Budget) {
    await beforeSql()
    const [previous] = await tx
      .select()
      .from(operations)
      .where(eq(operations.id, input.operationId))
    if (previous) {
      if (
        previous.accountId !== input.accountId ||
        previous.requestHash !== input.requestHash ||
        previous.kind !== input.kind
      )
        throw new DemoPrivateConflictError()
      return previous
    }
    const filter = and(
      eq(objects.accountId, input.accountId),
      input.demoId ? eq(objects.demoId, input.demoId) : undefined,
    )
    await beforeSql()
    const rows = await tx
      .select()
      .from(objects)
      .where(filter)
      .orderBy(asc(objects.id))
      .for('update')
    await beforeSql()
    const demos = await tx
      .select({ id: activityGuardianDemos.id })
      .from(activityGuardianDemos)
      .where(
        and(
          eq(activityGuardianDemos.accountId, input.accountId),
          input.demoId ? eq(activityGuardianDemos.id, input.demoId) : undefined,
        ),
      )
    await beforeSql()
    const oldRevisions = await tx
      .select({ id: activityGuardianDemoRevisions.id })
      .from(activityGuardianDemoRevisions)
      .innerJoin(
        activityGuardianDemos,
        eq(activityGuardianDemos.id, activityGuardianDemoRevisions.demoId),
      )
      .where(
        and(
          eq(activityGuardianDemos.accountId, input.accountId),
          input.demoId ? eq(activityGuardianDemos.id, input.demoId) : undefined,
          sql`${activityGuardianDemoRevisions.storageKey} not like 'activity-demos/v2/%'`,
        ),
      )
    // No guess can close historical GETs which never wrote a permit.
    await beforeSql()
    const [cut] = await tx
      .select({ id: operations.id })
      .from(operations)
      .where(eq(operations.id, DEMO_EMISSION_CUT_ID))
    const legacyHold = oldRevisions.length + (cut ? 0 : demos.length)
    const pending = rows.filter((r) => !r.completedAt)
    const manifestHash = sha256Hex(JSON.stringify(rows.map((r) => [r.id, r.storageKey, r.sha256])))
    const now = this.clock()
    await beforeSql()
    const [operation] = await tx
      .insert(operations)
      .values({
        id: input.operationId,
        accountId: input.accountId,
        kind: input.kind,
        requestHash: input.requestHash,
        manifestHash,
        manifest: rows.map((r) => r.id),
        legacyHold,
        state: pending.length === 0 && legacyHold === 0 ? 'confirmed' : 'private_pending',
        confirmedAt: pending.length === 0 && legacyHold === 0 ? now : null,
        sqlRemovedAt: now,
      })
      .returning()
    if (!operation) throw new DemoPrivateConflictError()
    // Set-based capture; earlier retirements keep their immutable intent/lease.
    await beforeSql()
    await tx
      .update(objects)
      .set({
        operationId: operation.id,
        intentHash: sql`encode(sha256(convert_to(concat_ws(chr(10),${operation.id}::text,${operation.requestHash}::text,
        ${manifestHash}::text,${objects.id}::text,${objects.storageKey}),'UTF8')),'hex')`,
        notBefore: now,
      })
      .where(and(filter, isNull(objects.operationId), isNull(objects.completedAt)))
    await beforeSql()
    return operation
  }

  async saveSqlRecord(
    tx: Tx,
    operationId: string,
    record: AdultRemovalPeerRecord,
    beforeSql: Budget,
  ) {
    await beforeSql()
    const [row] = await tx
      .update(operations)
      .set({ sqlRecord: record })
      .where(and(eq(operations.id, operationId), isNull(operations.sqlRecord)))
      .returning()
    if (!row) throw new DemoPrivateConflictError()
  }

  async readOperation(tx: Tx, id: string, beforeSql: Budget) {
    await beforeSql()
    await tx
      .update(operations)
      .set({ state: 'confirmed', confirmedAt: this.clock() })
      .where(
        and(
          eq(operations.id, id),
          eq(operations.state, 'private_pending'),
          eq(operations.legacyHold, 0),
          sql`not exists(select 1 from jsonb_array_elements_text(${operations.manifest}) p(id)
        left join ${objects} o on o.id=p.id::uuid where o.completed_at is null)`,
        ),
      )
    await beforeSql()
    const [row] = await tx.select().from(operations).where(eq(operations.id, id))
    return row ?? null
  }

  async cleanupReceipt(tx: Tx, id: string, beforeSql: Budget) {
    const operation = await this.readOperation(tx, id, beforeSql)
    if (operation?.state !== 'confirmed' || !operation.confirmedAt || !operation.accountId)
      return null
    await beforeSql()
    const [proof] = await tx.execute<{ count: number; proof: string; incomplete: number }>(sql`
      select count(o.id)::int as count,
        count(*) filter(where o.id is null or o.completed_at is null or o.account_id<>${operation.accountId}::uuid)::int as incomplete,
        encode(sha256(convert_to(coalesce(string_agg(concat_ws('|',o.id::text,o.intent_hash,
          o.tombstone_sha256,o.tombstone_etag,to_char(o.completed_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),
          chr(10) order by o.id),''),'UTF8')),'hex') as proof
      from jsonb_array_elements_text(${JSON.stringify(operation.manifest)}::jsonb) p(id)
      left join ${objects} o on o.id=p.id::uuid`)
    if (proof?.incomplete !== 0 || proof.count !== operation.manifest.length)
      throw new DemoPrivateConflictError()
    const receipt = DemoPrivateCleanupReceiptSchema.parse({
      purpose: DEMO_PRIVATE_PURPOSE,
      state: 'confirmed',
      operationId: operation.id,
      accountId: operation.accountId,
      manifestHash: operation.manifestHash,
      objectCount: proof.count,
      proofHash: proof.proof,
      completedAt: operation.confirmedAt.toISOString(),
      receiptHash: '0'.repeat(64),
    })
    receipt.receiptHash = sha256Hex(canonicalDemoPrivateCleanup(receipt))
    await beforeSql()
    return receipt
  }

  /** The notice cycle may propose an ID; CURRENT native facts inside this TX decide deletion. */
  async retireEligibleDemo(demoId: string): Promise<boolean> {
    const window = this.window()
    const dependency = await this.dependency?.prepare(demoId, window.authorityWindow)
    const result = await withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        const beforeSql = () => window.beforeSql(tx)
        await beforeSql()
        const [candidate] = await tx
          .select({ accountId: activityGuardianDemos.accountId })
          .from(activityGuardianDemos)
          .where(eq(activityGuardianDemos.id, demoId))
        if (!candidate) return false
        await beforeSql()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${candidate.accountId}`},0))`,
        )
        await beforeSql()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${candidate.accountId}`},0))`,
        )
        await lockDemoRetentionSourcesOn(tx, beforeSql)
        const now = this.clock(),
          facts = await readActivityDemoRetentionFactsOn(tx, demoId, beforeSql, now, dependency)
        if (
          !facts ||
          facts.accountId !== candidate.accountId ||
          facts.state !== 'ended' ||
          facts.noticeState !== 'notified' ||
          !facts.noticeId ||
          !facts.notifiedAt ||
          !facts.cleanupNotBefore ||
          now.getTime() < Date.parse(facts.cleanupNotBefore)
        )
          return false
        const operationId = deterministicSourceId(
          '6c87991b-677c-4faf-8bfc-60552e244d0a',
          `${demoId}:${facts.noticeId}`,
        )
        await this.retireInTransaction(
          tx,
          {
            operationId,
            accountId: facts.accountId,
            demoId,
            kind: 'retention',
            requestHash: sha256Hex(
              JSON.stringify({
                demoId,
                noticeId: facts.noticeId,
                lastCoverageEnd: facts.lastCoverageEnd,
                cleanupNotBefore: facts.cleanupNotBefore,
              }),
            ),
          },
          beforeSql,
        )
        await eraseActivityDemoLedgersOn(tx, facts.accountId, beforeSql, demoId)
        await beforeSql()
        await tx
          .delete(activityGuardianDemoRevisions)
          .where(eq(activityGuardianDemoRevisions.demoId, demoId))
        await beforeSql()
        await tx
          .delete(activityGuardianDemos)
          .where(
            and(
              eq(activityGuardianDemos.id, demoId),
              eq(activityGuardianDemos.accountId, facts.accountId),
            ),
          )
        await beforeSql()
        await tx.execute(sql`set constraints all immediate`)
        await beforeSql()
        return true
      }),
    )
    window.assertCurrent()
    dependency?.assertCurrent()
    return result
  }

  claim(): Promise<DemoPrivateJob | null> {
    return withPrivateLearningStorage(() => this.claimOn())
  }
  private async claimOn(): Promise<DemoPrivateJob | null> {
    const window = this.window()
    return this.db.transaction(async (tx) => {
      const now = this.clock()
      await window.beforeSql(tx)
      const [candidate] = await tx
        .select()
        .from(objects)
        .where(
          and(
            sql`${objects.operationId} is not null`,
            isNull(objects.completedAt),
            lte(objects.notBefore, now),
            or(isNull(objects.leaseUntil), lte(objects.leaseUntil, now)),
          ),
        )
        .orderBy(asc(objects.notBefore), asc(objects.id))
        .limit(1)
        .for('update', { skipLocked: true })
      if (!candidate?.operationId || !candidate.intentHash) return null
      const [operation] = await tx
        .select()
        .from(operations)
        .where(eq(operations.id, candidate.operationId))
      if (!operation || operation.accountId !== candidate.accountId)
        throw new DemoPrivateConflictError()
      const token = crypto.randomUUID(),
        expiresAt = new Date(now.getTime() + 600_000)
      await window.beforeSql(tx)
      const [row] = await tx
        .update(objects)
        .set({
          attempts: candidate.attempts + 1,
          claimToken: token,
          claimedAt: now,
          leaseUntil: expiresAt,
        })
        .where(eq(objects.id, candidate.id))
        .returning()
      if (!row) throw new DemoPrivateConflictError()
      await window.beforeSql(tx)
      await tx.execute(sql`set constraints all immediate`)
      await window.beforeSql(tx)
      return DemoPrivateJobSchema.parse({
        purpose: DEMO_PRIVATE_PURPOSE,
        operationId: operation.id,
        intentHash: candidate.intentHash,
        manifestHash: operation.manifestHash,
        permit: permitOf(row),
        lease: {
          token,
          attempt: row.attempts,
          claimedAt: now.toISOString(),
          expiresAt: expiresAt.toISOString(),
        },
      })
    })
  }

  confirm(raw: unknown) {
    return withPrivateLearningStorage(() => this.confirmOn(raw))
  }
  private async confirmOn(raw: unknown) {
    const input = DemoPrivateConfirmSchema.parse(raw),
      job = input.job
    if (sha256Hex(demoPrivateTombstone(job)) !== input.tombstoneSha256)
      throw new DemoPrivateConflictError()
    const window = this.window()
    return this.db.transaction(async (tx) => {
      await window.beforeSql(tx)
      const row = await this.matchClaim(tx, job, () => window.beforeSql(tx))
      const completedAt = row.completedAt ?? this.clock()
      if (!row.completedAt) await window.beforeSql(tx, job.lease.expiresAt)
      if (!row.completedAt)
        await tx
          .update(objects)
          .set({
            completedAt,
            tombstoneSha256: input.tombstoneSha256,
            tombstoneEtag: input.etag,
          })
          .where(eq(objects.id, row.id))
      else if (row.tombstoneSha256 !== input.tombstoneSha256 || row.tombstoneEtag !== input.etag)
        throw new DemoPrivateConflictError()
      await window.beforeSql(tx, row.completedAt ? undefined : job.lease.expiresAt)
      const [pending] = await tx
        .select({ id: objects.id })
        .from(objects)
        .where(and(eq(objects.operationId, job.operationId), isNull(objects.completedAt)))
        .limit(1)
      if (!pending) {
        await window.beforeSql(tx, row.completedAt ? undefined : job.lease.expiresAt)
        await tx
          .update(operations)
          .set({ state: 'confirmed', confirmedAt: completedAt })
          .where(
            and(
              eq(operations.id, job.operationId),
              eq(operations.legacyHold, 0),
              eq(operations.state, 'private_pending'),
            ),
          )
      }
      await window.beforeSql(tx, row.completedAt ? undefined : job.lease.expiresAt)
      await tx.execute(sql`set constraints all immediate`)
      await window.beforeSql(tx, row.completedAt ? undefined : job.lease.expiresAt)
      return DemoPrivateReceiptSchema.parse({
        purpose: DEMO_PRIVATE_PURPOSE,
        state: 'confirmed',
        operationId: job.operationId,
        permitId: row.id,
        intentHash: job.intentHash,
        manifestHash: job.manifestHash,
        tombstoneSha256: input.tombstoneSha256,
        completedAt: completedAt.toISOString(),
      })
    })
  }

  fail(raw: unknown) {
    return withPrivateLearningStorage(() => this.failOn(raw))
  }
  private async failOn(raw: unknown) {
    const { job } = DemoPrivateFailureSchema.parse(raw)
    const window = this.window()
    return this.db.transaction(async (tx) => {
      await window.beforeSql(tx)
      const row = await this.matchClaim(tx, job, () => window.beforeSql(tx))
      if (row.completedAt) return false
      await tx
        .update(objects)
        .set({
          claimToken: null,
          claimedAt: null,
          leaseUntil: null,
          notBefore: new Date(this.clock().getTime() + 60_000),
        })
        .where(eq(objects.id, row.id))
      await window.beforeSql(tx, job.lease.expiresAt)
      await tx.execute(sql`set constraints all immediate`)
      await window.beforeSql(tx, job.lease.expiresAt)
      return true
    })
  }

  private async matchClaim(tx: Tx, job: DemoPrivateJob, beforeSql: Budget) {
    await beforeSql()
    const [row] = await tx
      .select()
      .from(objects)
      .where(eq(objects.id, job.permit.permitId))
      .for('update')
    await beforeSql()
    const [op] = await tx.select().from(operations).where(eq(operations.id, job.operationId))
    if (
      !row ||
      !op ||
      op.accountId !== row.accountId ||
      row.operationId !== job.operationId ||
      row.intentHash !== job.intentHash ||
      row.intentHash !==
        sha256Hex([op.id, op.requestHash, op.manifestHash, row.id, row.storageKey].join('\n')) ||
      op.manifestHash !== job.manifestHash ||
      JSON.stringify(permitOf(row)) !== JSON.stringify(job.permit) ||
      row.attempts !== job.lease.attempt ||
      row.claimToken !== job.lease.token ||
      row.claimedAt?.toISOString() !== job.lease.claimedAt ||
      row.leaseUntil?.toISOString() !== job.lease.expiresAt ||
      (!row.completedAt &&
        (this.clock().getTime() < Date.parse(job.lease.claimedAt) ||
          this.clock().getTime() >= Date.parse(job.lease.expiresAt)))
    )
      throw new DemoPrivateConflictError()
    return row
  }
}
