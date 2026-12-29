import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  adultRemovalPeerReceiptHash,
  qualifyAdultRemovalPeerDestination,
} from '@sistemazero/core/account-removal/peer'
import { demoPrivateTombstone } from '@sistemazero/core/activity-demo-private'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { DrizzleActivityDemoPrivateRepository } from '../../src/infrastructure/persistence/drizzle/activity-demo-private.repository'
import {
  activityDemoPrivateObjects,
  activityDemoPrivateOperations,
} from '../../src/infrastructure/persistence/drizzle/activity-demo-private.schema'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import {
  activityGuardianDemos,
  adultRemovalPeerReceipts,
  creationCleanupJobs,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'private demo permits and cleanup: actual PostgreSQL, no R2 calls',
  () => {
    let harness: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    let repo: DrizzleActivityDemoPrivateRepository
    let now = new Date()
    const clock = () => now
    beforeAll(async () => {
      harness = await openAccessRightsDatabase()
      repo = new DrizzleActivityDemoPrivateRepository(harness.connection.db, clock)
    }, 120_000)
    afterAll(async () => {
      await harness?.close()
    }, 30_000)
    const db = () => harness.connection.db
    type Tx = Parameters<Parameters<ReturnType<typeof db>['transaction']>[0]>[0]
    const budget = async () => {}
    async function locked<T>(accountId: string, work: (tx: Tx) => Promise<T>) {
      return db().transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${accountId}`},0))`,
        )
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${accountId}`},0))`,
        )
        return work(tx)
      })
    }
    async function demo(accountId = randomUUID()) {
      const value = {
        id: randomUUID(),
        accountId,
        libraryId: randomUUID(),
        activityId: randomUUID(),
        revisionId: randomUUID(),
        variantId: randomUUID(),
        operationId: randomUUID(),
        createdAt: now,
      }
      await db().insert(activityGuardianDemos).values(value)
      return value
    }
    const input = (d: Awaited<ReturnType<typeof demo>>) => ({
      accountId: d.accountId,
      demoId: d.id,
      stepId: randomUUID(),
      sha256: 'a'.repeat(64),
    })

    test('closed before explicit empty cut; nonempty source refuses; concurrent empty cut is idempotent', async () => {
      expect(
        await db()
          .transaction((tx) => repo.assertReady(tx, budget))
          .then(
            () => false,
            () => true,
          ),
      ).toBe(true)
      const d = await demo()
      const evidence = {
        deploymentReference: 'synthetic test deployment: no old demo writers',
        sha256: 'b'.repeat(64),
      }
      expect(
        await repo.initializeEmptySource(evidence).then(
          () => false,
          () => true,
        ),
      ).toBe(true)
      await db().delete(activityGuardianDemos).where(eq(activityGuardianDemos.id, d.id))
      const [a, b] = await Promise.all([
        repo.initializeEmptySource(evidence),
        repo.initializeEmptySource(evidence),
      ])
      expect(a.id).toBe(b.id)
      expect(
        await repo.initializeEmptySource({ ...evidence, sha256: 'c'.repeat(64) }).then(
          () => false,
          () => true,
        ),
      ).toBe(true)
    })

    test('issuance persists before PUT, replay exact, rollback complete and forged address denied', async () => {
      const d = await demo(),
        request = input(d)
      const permit = await locked(d.accountId, (tx) => repo.issue(tx, request, budget))
      expect(await locked(d.accountId, (tx) => repo.issue(tx, request, budget))).toEqual(permit)
      expect(
        await db()
          .select()
          .from(activityDemoPrivateObjects)
          .where(eq(activityDemoPrivateObjects.id, permit.permitId)),
      ).toHaveLength(1)
      expect(
        await locked(d.accountId, (tx) =>
          repo.requireIssued(tx, { ...permit, demoId: randomUUID() }, budget),
        ).then(
          () => false,
          () => true,
        ),
      ).toBe(true)
      const rollback = input(d)
      expect(
        await locked(d.accountId, async (tx) => {
          await repo.issue(tx, rollback, budget)
          throw new Error('CAS rejects')
        }).then(
          () => false,
          () => true,
        ),
      ).toBe(true)
      expect(
        await db()
          .select()
          .from(activityDemoPrivateObjects)
          .where(eq(activityDemoPrivateObjects.stepId, rollback.stepId)),
      ).toHaveLength(0)
      expect(await locked(d.accountId, (tx) => repo.requireIssued(tx, permit, budget))).toBe(
        permit.storageKey,
      )
    })

    test('all keys including uncommitted uploads are captured; pending is not confirmed; exact ACK and replay', async () => {
      const d = await demo(),
        permit = await locked(d.accountId, (tx) => repo.issue(tx, input(d), budget))
      const otherDemo = await demo(d.accountId),
        secondPermit = await locked(d.accountId, (tx) => repo.issue(tx, input(otherDemo), budget))
      await locked(d.accountId, (tx) => repo.requireIssued(tx, secondPermit, budget))
      const operationId = randomUUID(),
        requestHash = sha256Hex(operationId)
      const op = await locked(d.accountId, async (tx) => {
        const operation = await repo.retireInTransaction(
          tx,
          { operationId, accountId: d.accountId, kind: 'adult_removal', requestHash },
          budget,
        )
        await tx
          .delete(activityGuardianDemos)
          .where(eq(activityGuardianDemos.accountId, d.accountId))
        return operation
      })
      expect(op.manifest).toEqual([permit.permitId, secondPermit.permitId].sort())
      expect(op.state).toBe('private_pending')
      expect(await locked(d.accountId, (tx) => repo.cleanupReceipt(tx, operationId, budget))).toBe(
        null,
      )
      expect(
        await locked(d.accountId, (tx) => repo.requireIssued(tx, permit, budget)).then(
          () => false,
          () => true,
        ),
      ).toBe(true)
      const job = await repo.claim()
      if (!job) throw new Error('expected private claim')
      // Earlier tests can leave other live permits, but only this retired key is claimable.
      expect([permit.permitId, secondPermit.permitId].includes(job.permit.permitId)).toBe(true)
      const proof = {
        job,
        etag: 'storage-double-tombstone',
        tombstoneSha256: sha256Hex(demoPrivateTombstone(job)),
      }
      expect(
        await repo.confirm({ ...proof, tombstoneSha256: '0'.repeat(64) }).then(
          () => false,
          () => true,
        ),
      ).toBe(true)
      const receipt = await repo.confirm(proof)
      expect(await repo.confirm(proof)).toEqual(receipt)
      expect(await locked(d.accountId, (tx) => repo.cleanupReceipt(tx, operationId, budget))).toBe(
        null,
      )
      const nextJob = await repo.claim()
      if (!nextJob || nextJob.permit.permitId === job.permit.permitId)
        throw new Error('expected second issued key')
      await repo.confirm({
        job: nextJob,
        etag: 'second-storage-double',
        tombstoneSha256: sha256Hex(demoPrivateTombstone(nextJob)),
      })
      const cleanup = await locked(d.accountId, (tx) =>
        repo.cleanupReceipt(tx, operationId, budget),
      )
      expect(cleanup?.operationId).toBe(operationId)
      expect(cleanup?.objectCount).toBe(2)
      await repo.confirm(proof) // replay of the first ACK must not rewrite final confirmedAt/hash
      expect(
        await locked(d.accountId, (tx) => repo.cleanupReceipt(tx, operationId, budget)),
      ).toEqual(cleanup)
      const row = await db()
        .select()
        .from(activityDemoPrivateOperations)
        .where(eq(activityDemoPrivateOperations.id, operationId))
      expect(row[0]?.state).toBe('confirmed')
    })

    test('lease retry is monotonic; old ACK denied; incarnation gets a new address after retention', async () => {
      const d = await demo(),
        request = input(d),
        first = await locked(d.accountId, (tx) => repo.issue(tx, request, budget))
      await locked(d.accountId, (tx) =>
        repo.retireInTransaction(
          tx,
          {
            operationId: randomUUID(),
            accountId: d.accountId,
            kind: 'retention',
            requestHash: 'e'.repeat(64),
            demoId: d.id,
          },
          budget,
        ),
      )
      const old = await repo.claim()
      if (!old) throw new Error('expected claim')
      expect(await repo.fail({ job: old })).toBe(true)
      now = new Date(now.getTime() + 60_001)
      const fresh = await repo.claim()
      if (!fresh) throw new Error('expected retry')
      expect(fresh.lease.attempt).toBe(2)
      expect(
        await repo
          .confirm({ job: old, etag: 'old', tombstoneSha256: sha256Hex(demoPrivateTombstone(old)) })
          .then(
            () => false,
            () => true,
          ),
      ).toBe(true)
      await repo.confirm({
        job: fresh,
        etag: 'new',
        tombstoneSha256: sha256Hex(demoPrivateTombstone(fresh)),
      })
      const second = await locked(d.accountId, (tx) => repo.issue(tx, request, budget))
      expect(second.storageKey === first.storageKey).toBe(false)
      expect(second.permitId === first.permitId).toBe(false)
      expect(
        await locked(d.accountId, (tx) => repo.requireIssued(tx, first, budget)).then(
          () => false,
          () => true,
        ),
      ).toBe(true)
    })

    test('lease expiration during deferred SQL cannot commit a private ACK', async () => {
      const d = await demo(),
        permit = await locked(d.accountId, (tx) => repo.issue(tx, input(d), budget))
      await locked(d.accountId, (tx) =>
        repo.retireInTransaction(
          tx,
          {
            operationId: randomUUID(),
            accountId: d.accountId,
            kind: 'retention',
            requestHash: '9'.repeat(64),
            demoId: d.id,
          },
          budget,
        ),
      )
      const job = await repo.claim()
      if (!job || job.permit.permitId !== permit.permitId) throw new Error('expected lease claim')
      await harness.connection.sql.unsafe(`create function members.demo_private_ack_test_barrier() returns trigger language plpgsql as $$
        begin if new.id='${permit.permitId}'::uuid and new.completed_at is not null then perform pg_advisory_xact_lock(209841,4491); end if; return new; end $$;
        create constraint trigger demo_private_ack_test_barrier after update on members.activity_demo_private_objects
        deferrable initially deferred for each row execute function members.demo_private_ack_test_barrier();`)
      const holder = await harness.connection.sql.reserve()
      let settled: Promise<unknown> | undefined
      try {
        await holder`select pg_advisory_lock(209841,4491)`
        settled = repo
          .confirm({
            job,
            etag: 'storage-double',
            tombstoneSha256: sha256Hex(demoPrivateTombstone(job)),
          })
          .then(
            (value) => value,
            (error) => error,
          )
        let observed = false
        for (let tries = 0; tries < 200; tries++) {
          const [waiter] = await harness.connection
            .sql`select exists(select 1 from pg_locks where locktype='advisory' and classid=209841 and objid=4491 and not granted and database=(select oid from pg_database where datname=current_database())) as waiting`
          if (waiter?.waiting) {
            observed = true
            break
          }
          await Bun.sleep(5)
        }
        expect(observed).toBe(true)
        now = new Date(job.lease.expiresAt)
        await holder`select pg_advisory_unlock(209841,4491)`
        const failure = await settled
        expect(
          failure && typeof failure === 'object' && 'code' in failure ? failure.code : null,
        ).toBe('ACTIVITY_DEMO_PRIVATE_PENDING')
        const [object] = await db()
          .select()
          .from(activityDemoPrivateObjects)
          .where(eq(activityDemoPrivateObjects.id, permit.permitId))
        expect(object?.completedAt).toBe(null)
      } finally {
        await holder`select pg_advisory_unlock_all()`
        holder.release()
        await settled
        await harness.connection.sql.unsafe(
          'drop trigger demo_private_ack_test_barrier on members.activity_demo_private_objects; drop function members.demo_private_ack_test_barrier()',
        )
      }
      const retry = await repo.claim()
      if (!retry) throw new Error('expected retry after expired ACK')
      await repo.confirm({
        job: retry,
        etag: 'storage-double-retry',
        tombstoneSha256: sha256Hex(demoPrivateTombstone(retry)),
      })
    })

    test('destructive retention defers under a concurrent source writer; no queue/delete escapes rollback', async () => {
      const d = await demo(),
        acquired = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      const writer = harness.connection.sql
        .begin(async (tx) => {
          await tx.unsafe('lock table members.access_grant_sources in row exclusive mode')
          acquired.resolve()
          await release.promise
        })
        .then(
          () => null,
          (error) => error,
        )
      try {
        await acquired.promise
        const error = await repo.retireEligibleDemo(d.id).then(
          () => null,
          (error) => error,
        )
        expect(error?.code).toBe('LEARNING_IDENTITY_UNAVAILABLE')
        expect(
          await db().select().from(activityGuardianDemos).where(eq(activityGuardianDemos.id, d.id)),
        ).toHaveLength(1)
        expect(
          await db()
            .select()
            .from(activityDemoPrivateOperations)
            .where(eq(activityDemoPrivateOperations.accountId, d.accountId)),
        ).toHaveLength(0)
      } finally {
        release.resolve()
        await writer
      }
      expect((await writer) === null).toBe(true)
      expect(await repo.retireEligibleDemo(d.id)).toBe(false) // no origin/notice is a HOLD, not permission to erase
    })

    test('legacy deletion waits for private ACK and never resets its original cleanup preparation', async () => {
      const d = await demo(),
        permit = await locked(d.accountId, (tx) => repo.issue(tx, input(d), budget))
      const purge = new DrizzleUserDataPurgeRepository(db()),
        firstId = randomUUID()
      const command = {
        accountId: d.accountId,
        userIds: [d.accountId],
        cleanup: {
          id: firstId,
          prefixes: [`creations/${d.accountId}/`],
          createdAt: now,
          notBefore: new Date(now.getTime() + 1200000),
        },
      }
      const first = await purge.purgeForUser(command).then(
        () => null,
        (error) => error,
      )
      expect(first?.code).toBe('ACTIVITY_DEMO_PRIVATE_PENDING')
      const [prepared] = await db()
        .select()
        .from(creationCleanupJobs)
        .where(eq(creationCleanupJobs.accountId, d.accountId))
      expect(prepared?.id).toBe(firstId)
      expect(
        await purge
          .purgeForUser({ ...command, cleanup: { ...command.cleanup, id: randomUUID() } })
          .then(
            () => false,
            () => true,
          ),
      ).toBe(true)
      const job = await repo.claim()
      if (!job || job.permit.permitId !== permit.permitId)
        throw new Error('private legacy claim missing')
      await repo.confirm({
        job,
        etag: 'explicit-storage-double',
        tombstoneSha256: sha256Hex(demoPrivateTombstone(job)),
      })
      await purge.purgeForUser({ ...command, cleanup: { ...command.cleanup, id: randomUUID() } })
      const [again] = await db()
        .select()
        .from(creationCleanupJobs)
        .where(eq(creationCleanupJobs.accountId, d.accountId))
      expect(again?.id).toBe(firstId)
      expect(again?.notBefore.toISOString()).toBe(prepared?.notBefore.toISOString())
    })

    test('native V2 commits SQL+private_pending, fences reissue, and publishes same-op peer receipt only after ACK', async () => {
      await activateEmptyConversationSourceFixture(db(), clock)
      const d = await demo(),
        permit = await locked(d.accountId, (tx) => repo.issue(tx, input(d), budget))
      const operationId = randomUUID(),
        purposeHash = 'f'.repeat(64),
        at = now.getTime()
      const command = {
        purpose: 'adult_removal_peer_v2' as const,
        namespace: 'members' as const,
        operationId,
        target: { kind: 'adult_account' as const, accountId: d.accountId },
        expectedPurposeHash: purposeHash,
      }
      const purpose = {
        request: {
          purpose: 'adult_removal_purpose_v2' as const,
          operationId,
          target: command.target,
        },
        purposeHash,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
        assertCurrent: () => at,
      }
      const purge = new DrizzleAdultRemovalPeerRepository(db(), clock)
      const first = await purge.purge(command, purpose).then(
        () => null,
        (error) => error,
      )
      expect(first?.code).toBe('ACTIVITY_DEMO_PRIVATE_PENDING')
      expect(
        await db().select().from(activityGuardianDemos).where(eq(activityGuardianDemos.id, d.id)),
      ).toHaveLength(0)
      expect(
        await db()
          .select()
          .from(adultRemovalPeerReceipts)
          .where(eq(adultRemovalPeerReceipts.operationId, operationId)),
      ).toHaveLength(0)
      expect(
        await locked(d.accountId, (tx) => repo.issue(tx, input(d), budget)).then(
          () => false,
          () => true,
        ),
      ).toBe(true)
      const [pending] = await db()
        .select()
        .from(activityDemoPrivateOperations)
        .where(eq(activityDemoPrivateOperations.id, operationId))
      expect(pending?.sqlRecord?.deleted.activity_guardian_demos).toBe(1)
      expect(
        await purge.purge(command, purpose).then(
          () => false,
          () => true,
        ),
      ).toBe(true)
      const job = await repo.claim()
      if (!job || job.permit.permitId !== permit.permitId)
        throw new Error('native V2 private claim missing')
      await repo.confirm({
        job,
        etag: 'explicit-storage-double',
        tombstoneSha256: sha256Hex(demoPrivateTombstone(job)),
      })
      const receipt = await purge.purge(command, purpose)
      expect(receipt.policy).toBe('members-adult-namespace-v10')
      expect(receipt.privateCleanup?.operationId).toBe(operationId)
      expect(receipt.privateCleanup?.objectCount).toBe(1)
      expect(receipt.deleted.activity_guardian_demos).toBe(1)
      expect(adultRemovalPeerReceiptHash(receipt)).toBe(receipt.receiptHash)
      expect(qualifyAdultRemovalPeerDestination(receipt).state).toBe('qualified')
      expect(await purge.purge(command, purpose)).toEqual(receipt)
    })
  },
)
