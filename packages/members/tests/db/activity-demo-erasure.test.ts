import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearnerLibraryPageSchema } from '@sistemazero/core/activity-attempts'
import {
  type ActivityDemoNoticeRequest,
  DEMO_RETENTION_NOTICE_PURPOSE,
} from '@sistemazero/core/activity-demo-notice'
import { GuardianActivityDemoSchema } from '@sistemazero/core/activity-guidance'
import { and, eq, sql } from 'drizzle-orm'
import { projectWorkContinuity } from '../../src/application/access-rights/work-continuity.service'
import { DEMO_NOTICE_POLICY, DemoNoticeWindow } from '../../src/domain/activity-demos/notice'
import { DrizzleAccessRightsOperationsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights-operations.repository'
import {
  demoNoticeId,
  demoRetentionEnd,
} from '../../src/infrastructure/persistence/drizzle/activity-demo-continuity'
import { eraseActivityDemoLedgersOn } from '../../src/infrastructure/persistence/drizzle/activity-demo-erasure'
import { DrizzleActivityDemoNoticeRepository } from '../../src/infrastructure/persistence/drizzle/activity-demo-notice.repository'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import {
  accessGrantSources,
  accessGrants,
  accessWorkContinuity,
  accessWorkStarts,
  activityAttemptOperations,
  activityGuardianDemoRevisions,
  activityGuardianDemos,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl } from './access-rights-database'

/** Native PG/source/worker/purge; Auth and prepared private recipient are explicit protocol fixtures. No R2/mail. */
describe.skipIf(!accessRightsDatabaseUrl)('adult demo ledgers are selectively erased', () => {
  let h: ActivityPlayerHarness
  beforeAll(async () => {
    h = await openActivityPlayerHarness()
  }, 120_000)
  afterAll(async () => {
    await h?.close()
  }, 30_000)
  async function fixture(sameUuid = true) {
    const published = await h.authoring.publishedLibrary(),
      kid = h.child()
    const parent = { userId: sameUuid ? kid.profileId : randomUUID(), sessionId: randomUUID() }
    h.state.guardians.set(parent.userId, new Set([kid.profileId]))
    const end = h.now().getTime() + 86_400_000
    await h.grantLibrary(published.library.id, kid.profileId, 1)
    const libraries = LearnerLibraryPageSchema.parse(
      (await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')).body,
    )
    const card = libraries.items.find((item) => item.libraryId === published.library.id)
    const variant = published.activity.publication.variants.find((item) => item.audience === 'home')
    if (!card || !variant) throw new Error('Missing licensed child')
    const child = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
      operationId: randomUUID(),
      revisionId: published.activity.revision.id,
      variantId: variant.id,
      origin: { kind: 'family_library', libraryLicenseId: card.libraryLicenseId },
    })
    expect(child.status).toBe(200)
    const opened = await h.call(
      h.parentHeaders(parent),
      'POST',
      `/members/parents/children/${kid.profileId}/activity-demos`,
      {
        operationId: randomUUID(),
        revisionId: published.activity.revision.id,
        variantId: variant.id,
      },
    )
    expect(opened.status).toBe(200)
    const demo = GuardianActivityDemoSchema.parse(opened.body)
    h.setNow(new Date(demoRetentionEnd(end, 11)))
    const operations = new DrizzleAccessRightsOperationsRepository(h.db)
    const candidates = await operations.continuityCandidates(h.now(), 100)
    const candidate = candidates.find(
      (item) => item.work.kind === 'activity_demo' && item.work.demoId === demo.demoId,
    )
    const childCandidate = candidates.find(
      (item) => item.work.kind === 'activity_attempt' && item.profileId === kid.profileId,
    )
    if (!candidate || !childCandidate)
      throw new Error('Missing actual native continuity candidates')
    await operations.issueContinuity(projectWorkContinuity(childCandidate, h.now()), h.now())
    const request: ActivityDemoNoticeRequest = {
      purpose: DEMO_RETENTION_NOTICE_PURPOSE,
      accountId: parent.userId,
      demoId: demo.demoId,
      operationId: demoNoticeId({
        accountId: parent.userId,
        demoId: demo.demoId,
        lastCoverageEnd: new Date(end).toISOString(),
      }),
      coverageEndedAt: new Date(end).toISOString(),
      retentionEligibleAt: demoRetentionEnd(end),
    }
    // A PREPARED intent contains private data but does not claim acceptance or delivery.
    await new DrizzleActivityDemoNoticeRepository(h.db, h.now).prepare(
      {
        version: 1,
        policy: DEMO_NOTICE_POLICY,
        request,
        accountCreatedAt: '2025-01-01T00:00:00.000001Z',
        recipient: { name: 'PRIVATE_OWNER_QA', email: 'private-owner@example.test' },
        variables: { nome: 'PRIVATE_OWNER_QA' },
        status: 'prepared',
        messageId: null,
        deliveredAt: null,
      },
      new DemoNoticeWindow(h.now),
    )
    await h.db.insert(activityAttemptOperations).values({
      actorId: parent.userId,
      operationId: randomUUID(),
      kind: 'project.commit',
      requestHash: 'b'.repeat(64),
      response: { privateChildFact: 'PRESERVE_CHILD_QA' },
      createdAt: h.now(),
    })
    return { kid, parent, demo, operations, candidate }
  }
  async function assertErased(f: Awaited<ReturnType<typeof fixture>>) {
    const rows = await h.db
      .select()
      .from(activityAttemptOperations)
      .where(eq(activityAttemptOperations.actorId, f.parent.userId))
    expect(JSON.stringify(rows)).not.toContain('PRIVATE_OWNER_QA')
    expect(JSON.stringify(rows)).not.toContain('private-owner@example.test')
    expect(
      rows.some(
        (row) =>
          row.kind === 'project.commit' && row.response.privateChildFact === 'PRESERVE_CHILD_QA',
      ),
    ).toBe(true)
    expect(
      await h.db
        .select()
        .from(accessWorkStarts)
        .where(
          sql`${accessWorkStarts.work}->>'kind'='activity_demo' and ${accessWorkStarts.work}->>'accountId'=${f.parent.userId}`,
        ),
    ).toHaveLength(0)
    expect(
      await h.db
        .select()
        .from(accessGrants)
        .where(
          sql`${accessGrants.resource}->>'kind'='activity_demo' and ${accessGrants.resource}->>'accountId'=${f.parent.userId}`,
        ),
    ).toHaveLength(0)
    const childStarts = await h.db
      .select()
      .from(accessWorkStarts)
      .where(
        and(
          eq(accessWorkStarts.profileId, f.kid.profileId),
          sql`${accessWorkStarts.work}->>'kind'='activity_attempt'`,
        ),
      )
    expect(childStarts).toHaveLength(1)
    expect(childStarts[0]?.owner).toBeNull()
    expect(
      await h.db
        .select()
        .from(accessWorkContinuity)
        .where(eq(accessWorkContinuity.workStartId, childStarts[0]?.id ?? randomUUID())),
    ).toHaveLength(1)
    expect(
      await h.db
        .select()
        .from(accessGrants)
        .where(
          and(
            eq(accessGrants.sourceKind, 'purchase'),
            eq(accessGrants.beneficiaryId, f.kid.profileId),
          ),
        ),
    ).toHaveLength(1)
    expect(
      await h.db
        .select()
        .from(accessGrantSources)
        .where(
          and(
            eq(accessGrantSources.kind, 'purchase'),
            eq(accessGrantSources.beneficiaryId, f.kid.profileId),
          ),
        ),
    ).toHaveLength(1)
  }
  test('legacy purge also clears demo-specific ledgers without deleting child purchase rights', async () => {
    const f = await fixture(false)
    await f.operations.issueContinuity(projectWorkContinuity(f.candidate, h.now()), h.now())
    await new DrizzleUserDataPurgeRepository(h.db).purgeForUser({
      userIds: [f.parent.userId],
      accountId: f.parent.userId,
      cleanup: { id: randomUUID(), prefixes: [], createdAt: h.now(), notBefore: h.now() },
    })
    await assertErased(f)
  }, 15_000)
  test('V2 purge clears notice PII and demo receipts/derived grants, preserving the equal-UUID child', async () => {
    await activateEmptyConversationSourceFixture(h.db, h.now)
    const f = await fixture()
    await f.operations.issueContinuity(projectWorkContinuity(f.candidate, h.now()), h.now())
    const operationId = randomUUID(),
      at = h.now().getTime()
    await new DrizzleAdultRemovalPeerRepository(h.db, h.now).purge(
      {
        purpose: 'adult_removal_peer_v2',
        namespace: 'members',
        operationId,
        target: { kind: 'adult_account', accountId: f.parent.userId },
        expectedPurposeHash: 'a'.repeat(64),
      },
      {
        request: {
          purpose: 'adult_removal_purpose_v2',
          operationId,
          target: { kind: 'adult_account', accountId: f.parent.userId },
        },
        purposeHash: 'a'.repeat(64),
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
        assertCurrent: () => at,
      },
    )
    await assertErased(f)
    await expect(
      f.operations.issueContinuity(projectWorkContinuity(f.candidate, h.now()), h.now()),
    ).rejects.toThrow()
    await assertErased(f)
  }, 15_000)
  test('a worker waiting on the real account lock cannot recreate a removed demo after its initial read', async () => {
    const f = await fixture(),
      held = Promise.withResolvers<number>(),
      release = Promise.withResolvers<void>()
    const holder = h.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${f.parent.userId}`},0))`,
      )
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${f.parent.userId}`},0))`,
      )
      const [row] = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
      if (!row) throw new Error('Missing lock owner')
      held.resolve(row.pid)
      await release.promise
      await eraseActivityDemoLedgersOn(tx, f.parent.userId, async () => {}, f.demo.demoId)
      await tx
        .delete(activityGuardianDemoRevisions)
        .where(eq(activityGuardianDemoRevisions.demoId, f.demo.demoId))
      await tx.delete(activityGuardianDemos).where(eq(activityGuardianDemos.id, f.demo.demoId))
    })
    void holder.catch(held.reject)
    const pid = await held.promise
    const pending = f.operations.issueContinuity(
      projectWorkContinuity(f.candidate, h.now()),
      h.now(),
    )
    void pending.catch(() => {})
    try {
      let blocked = false
      const until = performance.now() + 1500
      while (performance.now() < until) {
        const [witness] = await h.database.connection.sql<
          { blocked: boolean }[]
        >`select exists(select 1 from pg_stat_activity
          where datname=current_database() and ${pid}=any(pg_blocking_pids(pid))) as blocked`
        if (witness?.blocked) {
          blocked = true
          break
        }
        await new Promise<void>((resolve) => setImmediate(resolve))
      }
      expect(blocked).toBe(true)
      release.resolve()
      await holder
      await pending
      await assertErased(f)
    } finally {
      release.resolve()
      await Promise.allSettled([holder, pending])
    }
  }, 15_000)
})
