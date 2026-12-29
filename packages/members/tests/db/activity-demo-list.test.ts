import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { OwnedActivityDemoPageSchema } from '@sistemazero/core/activity-demos-list'
import { GuardianActivityDemoSchema } from '@sistemazero/core/activity-guidance'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import { eq } from 'drizzle-orm'
import { activityGuardianDemos } from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/** Actual publication/rights/HTTP/PG. Auth is the labeled harness double, not a login proof. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'owned demo collection independent from start catalogue',
  () => {
    let h: ActivityPlayerHarness
    beforeAll(async () => {
      h = await openActivityPlayerHarness()
    }, 120_000)
    afterAll(async () => {
      await h?.close()
    }, 30_000)
    test('21 owned demos remain discoverable after license end, with UTC6 cursor, owner isolation and complete pagination', async () => {
      const library = await h.authoring.library(),
        base = await h.authoring.content()
      const criterion = base.criteria[0]
      if (!criterion) throw new Error('Missing criterion')
      const variants = await Promise.all(
        Array.from({ length: 21 }, () => h.authoring.variant('home', criterion.id)),
      )
      const approved = await h.authoring.approvedPreview(
        library,
        ActivityPublicationContentSchema.parse({ ...base, variants }),
      )
      const revision = await h.libraryRepo.publish(h.author, {
        requestId: randomUUID(),
        draftId: approved.draft.id,
        expectedVersion: approved.draft.version,
        expectedCurrentRevisionId: null,
        previewId: approved.preview.id,
        contentSha256: approved.preview.contentSha256,
        reviewId: approved.review.id,
      })
      await h.libraryRepo.changeLibraryState(h.author, {
        requestId: randomUUID(),
        libraryId: library.id,
        expectedVersion: library.version,
        action: 'publish',
      })
      const kid = h.child(),
        owner = h.parentOf(kid),
        other = h.parentOf(kid)
      const at = h.now().getTime()
      await h.grantLibrary(library.id, kid.profileId, 1)
      const route = `/members/parents/children/${kid.profileId}/activity-demos`
      const ids: string[] = []
      for (const variant of variants) {
        const response = await h.call(h.parentHeaders(owner), 'POST', route, {
          operationId: randomUUID(),
          revisionId: revision.id,
          variantId: variant.id,
        })
        expect(response.status).toBe(200)
        ids.push(GuardianActivityDemoSchema.parse(response.body).demoId)
      }
      const variant = variants[0]
      if (!variant) throw new Error('Missing variant')
      expect(
        (
          await h.call(h.parentHeaders(other), 'POST', route, {
            operationId: randomUUID(),
            revisionId: revision.id,
            variantId: variant.id,
          })
        ).status,
      ).toBe(200)
      h.setNow(new Date(at + 32 * 86_400_000))
      const firstResponse = await h.call(h.parentHeaders(owner), 'GET', route)
      expect(firstResponse.status).toBe(200)
      const first = OwnedActivityDemoPageSchema.parse(firstResponse.body)
      expect(first.items).toHaveLength(20)
      expect(first.hasMore).toBe(true)
      expect(first.items.every((item) => item.originState === 'recorded')).toBe(true)
      const forbidden = JSON.stringify(first)
      expect(forbidden).not.toContain('accountId')
      expect(forbidden).not.toContain('solution')
      const after = encodeURIComponent(JSON.stringify(first.nextCursor))
      const second = OwnedActivityDemoPageSchema.parse(
        (await h.call(h.parentHeaders(owner), 'GET', `${route}?after=${after}`)).body,
      )
      expect(second.items).toHaveLength(1)
      expect(second.hasMore).toBe(false)
      expect(new Set([...first.items, ...second.items].map((item) => item.demoId)).size).toBe(21)
      expect((await h.call(h.parentHeaders(other), 'GET', `${route}?after=${after}`)).status).toBe(
        400,
      )
      expect((await h.call(h.parentHeaders(owner), 'GET', `${route}?after=invalid`)).status).toBe(
        400,
      )
      expect((await h.call(h.parentHeaders(owner), 'GET', `${route}?limit=21`)).status).toBe(400)
      // Precision fixture changes only header sort dates. It must never become a new authority receipt.
      const sql = h.database.connection.sql
      for (const [index, id] of ids.entries())
        await sql`update members.activity_guardian_demos
      set created_at='2026-12-05T12:00:00.123000Z'::timestamptz + ${index + 1} * interval '1 microsecond' where id=${id}::uuid`
      const micro = OwnedActivityDemoPageSchema.parse(
        (await h.call(h.parentHeaders(owner), 'GET', route)).body,
      )
      expect(micro.nextCursor?.createdAt).toBe('2026-12-05T12:00:00.123002Z')
      const microNext = OwnedActivityDemoPageSchema.parse(
        (
          await h.call(
            h.parentHeaders(owner),
            'GET',
            `${route}?after=${encodeURIComponent(JSON.stringify(micro.nextCursor))}`,
          )
        ).body,
      )
      expect(microNext.items[0]?.createdAt).toBe('2026-12-05T12:00:00.123001Z')
      expect(microNext.items[0]?.originState).toBe('unqualified')
      const rows = await h.db
        .select()
        .from(activityGuardianDemos)
        .where(eq(activityGuardianDemos.accountId, owner.userId))
      expect(rows).toHaveLength(21)
      h.state.guardians.get(owner.userId)?.clear()
      expect((await h.call(h.parentHeaders(owner), 'GET', route)).status).toBeGreaterThanOrEqual(
        400,
      )
    }, 30_000)
  },
)
