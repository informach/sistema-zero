import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ActivityPlayerViewSchema } from '@sistemazero/core/activity-attempts'
import {
  GuardianActivitySuggestionListSchema,
  LearnerActivitySuggestionListSchema,
} from '@sistemazero/core/activity-guidance'
import {
  type ActivityPlayerHarness,
  type Child,
  openActivityPlayerHarness,
  type Parent,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/** Real publication/review, grants, suggestions, attempts and HTTP; Auth remains the labelled harness double. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'FAM78/81: complete bounded suggestion pages and factual progress',
  () => {
    let h: ActivityPlayerHarness
    let kid: Child
    let parent: Parent
    let libraryId: string
    let path: string
    let variantId: string
    const activities: { activityId: string; revisionId: string }[] = []
    let expected: string[]
    beforeAll(async () => {
      h = await openActivityPlayerHarness()
      const p = await h.authoring.publishedLibrary()
      libraryId = p.library.id
      const home = p.activity.publication.variants.find((item) => item.audience === 'home')
      if (!home) throw new Error('Home variant absent')
      variantId = home.id
      kid = h.child()
      parent = h.parentOf(kid)
      path = `/members/parents/children/${kid.profileId}/activity-suggestions`
      await h.grantLibrary(libraryId, kid.profileId)
      for (let i = 0; i < 201; i++) {
        const revision =
          i === 0
            ? p.activity.revision
            : await (async () => {
                const approved = await h.authoring.approvedPreview(
                  p.library,
                  p.activity.publication,
                )
                return h.libraryRepo.publish(h.author, {
                  requestId: randomUUID(),
                  draftId: approved.draft.id,
                  expectedVersion: approved.draft.version,
                  expectedCurrentRevisionId: null,
                  previewId: approved.preview.id,
                  contentSha256: approved.preview.contentSha256,
                  reviewId: approved.review.id,
                })
              })()
        const response = await h.call(h.parentHeaders(parent), 'POST', path, {
          operationId: randomUUID(),
          revisionId: revision.id,
        })
        if (response.status !== 200)
          throw new Error(`Real suggestion producer refused: ${response.status}`)
        activities.push({ activityId: revision.activityId, revisionId: revision.id })
      }
      // Cursor witness only: all legitimate producer rows are within one millisecond, with UTC6 precision.
      await h.database.connection
        .sql`with ordered as (select id,row_number() over(order by id) n from members.activity_suggestions where profile_id=${kid.profileId}::uuid) update members.activity_suggestions s set created_at='2026-12-01T12:00:00Z'::timestamptz + ordered.n*interval '1 microsecond' from ordered where s.id=ordered.id`
      expected = (
        await h.database.connection
          .sql`select id from members.activity_suggestions where profile_id=${kid.profileId}::uuid order by created_at desc,id`
      ).map((row) => String(row.id))
    }, 120_000)
    afterAll(async () => h?.close(), 30_000)

    async function collect(child: boolean) {
      const ids: string[] = []
      let after: string | undefined
      for (let n = 0; n < 11; n++) {
        const suffix = after ? `?after=${encodeURIComponent(after)}` : ''
        const response = await h.call(
          child ? h.studentHeaders(kid) : h.parentHeaders(parent),
          'GET',
          `${child ? '/members/activity-suggestions/mine' : path}${suffix}`,
        )
        expect(response.status).toBe(200)
        const page = (
          child ? LearnerActivitySuggestionListSchema : GuardianActivitySuggestionListSchema
        ).parse(response.body)
        expect(page.suggestions).toHaveLength(n === 10 ? 1 : 20)
        ids.push(...page.suggestions.map((item) => item.suggestionId))
        expect(page.hasMore).toBe(n < 10)
        if (!page.hasMore) {
          expect(page.nextCursor).toBeNull()
          break
        }
        expect(page.nextCursor?.profileId).toBe(kid.profileId)
        expect(page.nextCursor?.createdAt).toMatch(/\.\d{6}Z$/)
        after = JSON.stringify(page.nextCursor)
      }
      return ids
    }

    test('both readers reach all201 without resolving earlier suggestions or losing microseconds', async () => {
      expect(await collect(false)).toEqual(expected)
      expect(await collect(true)).toEqual(expected)
      const [count] = await h.database.connection
        .sql`select count(*)::int as n from members.activity_suggestions where profile_id=${kid.profileId}::uuid and state='open'`
      expect(count?.n).toBe(201)
    }, 30_000)

    test('page scope and bounds reject another child cursor or unknown fields', async () => {
      const page = GuardianActivitySuggestionListSchema.parse(
        (await h.call(h.parentHeaders(parent), 'GET', path)).body,
      )
      const foreign = { ...page.nextCursor, profileId: randomUUID() }
      for (const suffix of [
        '?limit=0',
        '?limit=21',
        '?role=admin',
        '?after=not-json',
        `?after=${encodeURIComponent(JSON.stringify(foreign))}`,
      ]) {
        expect((await h.call(h.parentHeaders(parent), 'GET', path + suffix)).status).toBe(400)
        expect(
          (
            await h.call(
              h.studentHeaders(kid),
              'GET',
              `/members/activity-suggestions/mine${suffix}`,
            )
          ).status,
        ).toBe(400)
      }
    })

    test('51 real attempts retain the first activity progress and latest attempt on its own page', async () => {
      const access = await h.call(
        h.studentHeaders(kid),
        'GET',
        `/members/activity-libraries/${libraryId}/access`,
      )
      if (typeof access.body.libraryLicenseId !== 'string')
        throw new Error('Factual library license absent')
      let firstAttempt: string | undefined
      for (const activity of activities.slice(0, 51)) {
        h.setNow(new Date(h.now().getTime() + 1))
        const response = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
          operationId: randomUUID(),
          revisionId: activity.revisionId,
          variantId,
          origin: { kind: 'family_library', libraryLicenseId: access.body.libraryLicenseId },
        })
        expect(response.status).toBe(200)
        if (!firstAttempt) {
          firstAttempt = ActivityPlayerViewSchema.parse(response.body).attempt.id
        }
      }
      if (!firstAttempt) throw new Error('First factual attempt absent')
      const target = activities[0]
      if (!target) throw new Error('Target absent')
      for (const child of [false, true]) {
        let after: string | undefined
        let found = false
        for (let n = 0; n < 11; n++) {
          const suffix = after ? `?after=${encodeURIComponent(after)}` : ''
          const response = await h.call(
            child ? h.studentHeaders(kid) : h.parentHeaders(parent),
            'GET',
            `${child ? '/members/activity-suggestions/mine' : path}${suffix}`,
          )
          expect(response.status).toBe(200)
          if (child) {
            const page = LearnerActivitySuggestionListSchema.parse(response.body)
            const item = page.suggestions.find((item) => item.activityId === target.activityId)
            if (item) {
              expect(item.attempt).toEqual({ attemptId: firstAttempt, state: 'created' })
              found = true
              break
            }
            if (!page.hasMore) break
            after = JSON.stringify(page.nextCursor)
          } else {
            const page = GuardianActivitySuggestionListSchema.parse(response.body)
            const item = page.suggestions.find((item) => item.activityId === target.activityId)
            if (item) {
              expect(item.progress).toBe('in_progress')
              found = true
              break
            }
            if (!page.hasMore) break
            after = JSON.stringify(page.nextCursor)
          }
        }
        expect(found).toBe(true)
      }
    }, 30_000)

    test('a page filtered by current license remains traversable, rather than implying inventory absence', async () => {
      const at = h.now()
      h.setNow(new Date(at.getTime() + 31 * 86400000))
      try {
        const first = await h.call(
          h.studentHeaders(kid),
          'GET',
          '/members/activity-suggestions/mine',
        )
        expect(first.status).toBe(200)
        const page = LearnerActivitySuggestionListSchema.parse(first.body)
        expect(page.suggestions).toEqual([])
        expect(page.hasMore).toBe(true)
        expect(page.nextCursor).not.toBeNull()
        const next = await h.call(
          h.studentHeaders(kid),
          'GET',
          `/members/activity-suggestions/mine?after=${encodeURIComponent(JSON.stringify(page.nextCursor))}`,
        )
        expect(next.status).toBe(200)
        const continuation = LearnerActivitySuggestionListSchema.parse(next.body)
        expect(continuation.suggestions).toEqual([])
        expect(continuation.hasMore).toBe(true)
        expect(continuation.nextCursor?.id).not.toBe(page.nextCursor?.id)
      } finally {
        h.setNow(at)
      }
    })
  },
)
