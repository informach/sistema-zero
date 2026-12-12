import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DemoPrivatePermitSchema } from '@sistemazero/core/activity-demo-private'
import { GuardianActivityDemoSchema } from '@sistemazero/core/activity-guidance'
import { eq, sql } from 'drizzle-orm'
import { readActivityDemoRetentionFactsOn } from '../../src/infrastructure/persistence/drizzle/activity-demo-continuity'
import {
  accessWorkStarts,
  activityGuardianDemoRevisions,
  activityGuardianDemos,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/** Actual editorial/rights/owner receipt/HTTP/PG. Auth is the explicit harness protocol double. No R2 or email. */
describe.skipIf(!accessRightsDatabaseUrl)('adult demo original source continuity', () => {
  let h: ActivityPlayerHarness
  const DAY = 86_400_000
  beforeAll(async () => {
    h = await openActivityPlayerHarness()
  }, 120_000)
  afterAll(async () => {
    await h?.close()
  }, 30_000)
  async function fixture() {
    const started = h.now().getTime(),
      published = await h.authoring.publishedLibrary(),
      kid = h.child(),
      parent = h.parentOf(kid)
    await h.grantLibrary(published.library.id, kid.profileId, 1)
    const base = `/members/parents/children/${kid.profileId}/activity-demos`
    const command = { operationId: randomUUID(), revisionId: published.activity.revision.id }
    const opened = await h.call(h.parentHeaders(parent), 'POST', base, command)
    expect(opened.status).toBe(200)
    const demo = GuardianActivityDemoSchema.parse(opened.body),
      step = demo.steps.find((item) => item.kind === 'project')
    if (!step) throw new Error('Missing project step')
    const route = `${base}/${demo.demoId}`,
      project = `${route}/projects/${step.stepId}`
    return {
      started,
      ended: started + DAY,
      published,
      kid,
      parent,
      base,
      command,
      demo,
      step,
      route,
      project,
    }
  }
  for (const correctedDays of [10, 80]) {
    test(`native adult demo uses current financial cutoff at day${correctedDays} before reconciliation`, async () => {
      const started = h.now().getTime()
      const published = await h.authoring.publishedLibrary()
      const kid = h.child(),
        parent = h.parentOf(kid)
      await h.grantFamilyLibrary(kid, new Date(started + 40 * DAY).toISOString())
      const base = `/members/parents/children/${kid.profileId}/activity-demos`
      const opened = await h.call(h.parentHeaders(parent), 'POST', base, {
        operationId: randomUUID(),
        revisionId: published.activity.revision.id,
      })
      expect(opened.status, JSON.stringify(opened.body)).toBe(200)
      const demo = GuardianActivityDemoSchema.parse(opened.body)
      h.state.familyDependency.set(kid.profileId, {
        profileAgeVersion: 2,
        dependentUntil: new Date(started + correctedDays * DAY).toISOString(),
      })
      h.setNow(new Date(started + 50 * DAY))
      const read = await h.call(h.parentHeaders(parent), 'GET', `${base}/${demo.demoId}`)
      expect(read.status, JSON.stringify(read.body)).toBe(200)
      expect(GuardianActivityDemoSchema.parse(read.body).capabilities).toMatchObject(
        correctedDays === 10
          ? {
              state: 'continuity',
              canEdit: false,
              canRead: true,
              readUntil: new Date(started + 100 * DAY).toISOString(),
            }
          : {
              state: 'active',
              canEdit: true,
              canRead: true,
              lastCoverageEnd: null,
              editUntil: new Date(started + 80 * DAY).toISOString(),
              readUntil: new Date(started + 80 * DAY).toISOString(),
            },
      )
    })
  }
  test('same work edits until day30, reads until day90, and never starts a new demo after end', async () => {
    const f = await fixture()
    h.setNow(new Date(f.ended + 30 * DAY - 60_000))
    const resumed = await h.call(h.parentHeaders(f.parent), 'POST', f.base, {
      ...f.command,
      operationId: randomUUID(),
    })
    expect(resumed.status).toBe(200)
    expect(GuardianActivityDemoSchema.parse(resumed.body).capabilities).toMatchObject({
      state: 'continuity',
      canEdit: true,
      canRead: true,
      editUntil: new Date(f.ended + 30 * DAY).toISOString(),
      readUntil: new Date(f.ended + 90 * DAY).toISOString(),
    })
    const hash = 'a'.repeat(64)
    const key = await h.call(h.parentHeaders(f.parent), 'GET', `${f.project}/key/${hash}`)
    expect(key.status).toBe(200)
    const permit = DemoPrivatePermitSchema.parse(key.body)
    const saved = await h.call(h.parentHeaders(f.parent), 'POST', f.project, {
      operationId: randomUUID(),
      expectedRevision: 0,
      sha256: hash,
      bytes: 2,
      permit,
    })
    expect(saved.status).toBe(200)
    h.setNow(new Date(f.ended + 30 * DAY - 1))
    expect(
      GuardianActivityDemoSchema.parse(
        (await h.call(h.parentHeaders(f.parent), 'GET', f.route)).body,
      ).capabilities.canEdit,
    ).toBe(true)
    h.setNow(new Date(f.ended + 30 * DAY))
    expect(
      (await h.call(h.parentHeaders(f.parent), 'GET', `${f.project}/key/${hash}`)).status,
    ).toBe(403)
    expect((await h.call(h.parentHeaders(f.parent), 'GET', f.project)).status).toBe(200)
    const read = GuardianActivityDemoSchema.parse(
      (await h.call(h.parentHeaders(f.parent), 'GET', f.route)).body,
    )
    expect(read.capabilities).toMatchObject({
      canEdit: false,
      canExecute: false,
      canRead: true,
      canExport: true,
    })
    const stranger = h.parentOf(f.kid)
    expect((await h.call(h.parentHeaders(stranger), 'GET', f.route)).status).toBe(404)
    expect(
      (
        await h.call(h.parentHeaders(stranger), 'POST', f.base, {
          operationId: randomUUID(),
          revisionId: f.command.revisionId,
        })
      ).status,
    ).toBe(403)
    h.setNow(new Date(f.ended + 90 * DAY))
    expect((await h.call(h.parentHeaders(f.parent), 'GET', f.project)).status).toBe(403)
    expect(
      await h.db
        .select()
        .from(activityGuardianDemoRevisions)
        .where(eq(activityGuardianDemoRevisions.demoId, f.demo.demoId)),
    ).toHaveLength(1)
  }, 15_000)
  test('a second real source preserves the work and moves the last end without a fabricated start', async () => {
    const f = await fixture()
    h.setNow(new Date(f.ended + 5 * DAY))
    await h.grantLibrary(f.published.library.id, f.kid.profileId, 10)
    const active = GuardianActivityDemoSchema.parse(
      (await h.call(h.parentHeaders(f.parent), 'GET', f.route)).body,
    )
    expect(active.capabilities.state).toBe('active')
    const ended = f.ended + 15 * DAY
    h.setNow(new Date(ended + DAY))
    const view = GuardianActivityDemoSchema.parse(
      (await h.call(h.parentHeaders(f.parent), 'GET', f.route)).body,
    )
    expect(view.capabilities.lastCoverageEnd).toBe(new Date(ended).toISOString())
    const starts = await h.db
      .select()
      .from(accessWorkStarts)
      .where(sql`${accessWorkStarts.work}->>'demoId' = ${f.demo.demoId}`)
    expect(starts).toHaveLength(1)
    expect(starts[0]?.profileId).toBe(f.kid.profileId)
    expect(starts[0]?.owner).toEqual({ kind: 'adult_account', accountId: f.parent.userId })
    const facts = await h.db.transaction((tx) =>
      readActivityDemoRetentionFactsOn(tx, f.demo.demoId, async () => {}, h.now()),
    )
    expect(facts).toMatchObject({
      state: 'ended',
      noticeState: 'not_notified',
      cleanupNotBefore: null,
      lastCoverageEnd: new Date(ended).toISOString(),
    })
  }, 15_000)
  test('archived own demo reopens, but an old opening receipt never adopts a new incarnation', async () => {
    const f = await fixture()
    await h.libraryRepo.withdraw(h.author, {
      requestId: randomUUID(),
      revisionId: f.demo.revisionId,
      expectedCurrentRevisionId: f.demo.revisionId,
      reason: 'retired',
      impact: 'Archive synthetic test revision.',
      replacementRevisionId: null,
    })
    const reopened = await h.call(h.parentHeaders(f.parent), 'POST', f.base, {
      ...f.command,
      operationId: randomUUID(),
    })
    expect(reopened.status).toBe(200)
    expect(GuardianActivityDemoSchema.parse(reopened.body).revisionCurrent).toBe(false)
    // A qualified cleanup removes the header; this fixture isolates opening replay from GC itself.
    await h.db.delete(activityGuardianDemos).where(eq(activityGuardianDemos.id, f.demo.demoId))
    expect((await h.call(h.parentHeaders(f.parent), 'POST', f.base, f.command)).status).toBe(404)
  }, 15_000)
  test('legacy demo without an original receipt receives no backdated continuation', async () => {
    const f = await fixture()
    await h.db
      .delete(accessWorkStarts)
      .where(sql`${accessWorkStarts.work}->>'demoId' = ${f.demo.demoId}`)
    expect((await h.call(h.parentHeaders(f.parent), 'GET', f.route)).status).toBe(503)
    h.setNow(new Date(f.ended + DAY))
    expect((await h.call(h.parentHeaders(f.parent), 'GET', f.route)).status).toBe(503)
    const facts = await h.db.transaction((tx) =>
      readActivityDemoRetentionFactsOn(tx, f.demo.demoId, async () => {}, h.now()),
    )
    expect(facts).toMatchObject({ state: 'unqualified', retentionEligibleAt: null })
  }, 15_000)
  test('the same adult associates childB at the real admission instant, then owns the union of qualified coverage', async () => {
    const f = await fixture(),
      b = h.child()
    h.state.guardians.get(f.parent.userId)?.add(b.profileId)
    const admittedAt = f.started + DAY / 2
    h.setNow(new Date(admittedAt))
    await h.grantLibrary(f.published.library.id, b.profileId, 10)
    const bBase = `/members/parents/children/${b.profileId}/activity-demos`
    const opened = await h.call(h.parentHeaders(f.parent), 'POST', bBase, {
      ...f.command,
      operationId: randomUUID(),
    })
    expect(opened.status).toBe(200)
    expect(GuardianActivityDemoSchema.parse(opened.body).demoId).toBe(f.demo.demoId)
    const receipts = await h.db
      .select()
      .from(accessWorkStarts)
      .where(sql`${accessWorkStarts.work}->>'demoId' = ${f.demo.demoId}`)
    expect(receipts).toHaveLength(2)
    expect(receipts.find((row) => row.profileId === b.profileId)?.startedAt.getTime()).toBe(
      admittedAt,
    )
    expect(receipts.find((row) => row.profileId === f.kid.profileId)?.startedAt.getTime()).toBe(
      f.started,
    )
    const ended = admittedAt + 10 * DAY
    h.setNow(new Date(ended + DAY))
    const fromB = GuardianActivityDemoSchema.parse(
      (await h.call(h.parentHeaders(f.parent), 'GET', `${bBase}/${f.demo.demoId}`)).body,
    )
    expect(fromB.capabilities).toMatchObject({
      state: 'continuity',
      canRead: true,
      canEdit: true,
      lastCoverageEnd: new Date(ended).toISOString(),
      editUntil: new Date(ended + 30 * DAY).toISOString(),
    })
    const fromA = GuardianActivityDemoSchema.parse(
      (await h.call(h.parentHeaders(f.parent), 'GET', f.route)).body,
    )
    expect(fromA.capabilities.lastCoverageEnd).toBe(fromB.capabilities.lastCoverageEnd)
    expect((await h.call(h.parentHeaders(f.parent), 'POST', bBase, f.command)).status).toBe(409)
  }, 15_000)
})
