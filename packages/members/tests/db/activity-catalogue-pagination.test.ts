import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityCataloguePageSchema,
  ActivityPlayerViewSchema,
  GuardianCataloguePageSchema,
  LearnerLibraryAccessSchema,
  LearnerLibraryCardSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  accessDecisionAudit,
  activities,
  activityEditorialReviews,
  activityLibraries,
  activityPreviews,
  activityRevisions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/** Real PG/rights/HTTP. One real publication + synthetic editorial volume, not 201 editorial accepts. */
const RECORD = {
  levels: { from: 0, to: 1 },
  suggestedAges: { from: 5, to: 7 },
  primaryArea: 'pc-padroes-classificacao',
  secondaryAreas: [],
} as const

describe.skipIf(!accessRightsDatabaseUrl)(
  'FAM-18: catalogue pages reach the whole candidate set',
  () => {
    let h: ActivityPlayerHarness, targetLibrary: string, hostLibrary: string, targetActivity: string
    const slugs: Record<number, string> = {
      0: 'matematica-faisca-basico',
      1: 'matematica-explorador-basico',
      2: 'computacao-faisca-basico',
      99: 'matematica-faisca-intermediario',
      199: 'avaliacao-olimpiada-faisca',
      200: 'matematica-faisca-avancado',
    }
    const ids = new Map<number, string>()
    beforeAll(async () => {
      h = await openActivityPlayerHarness()
      const published = await h.authoring.publishedLibrary()
      hostLibrary = published.library.id
      const [library] = await h.db
        .select()
        .from(activityLibraries)
        .where(eq(activityLibraries.id, hostLibrary))
      const [revision] = await h.db
        .select()
        .from(activityRevisions)
        .where(eq(activityRevisions.id, published.activity.revision.id))
      if (!library || !revision) throw new Error('Missing real publication fixture')
      const [preview] = await h.db
        .select()
        .from(activityPreviews)
        .where(eq(activityPreviews.id, revision.previewId))
      const [review] = await h.db
        .select()
        .from(activityEditorialReviews)
        .where(eq(activityEditorialReviews.id, revision.reviewId))
      if (!preview || !review) throw new Error('Missing editorial source fixture')
      const copies = Array.from({ length: 201 }, (_, index) => ({
        index,
        libraryId: randomUUID(),
        activityId: randomUUID(),
        revisionId: randomUUID(),
        previewId: randomUUID(),
        reviewId: randomUUID(),
        createdAt: new Date(h.now().getTime() + index + 1),
      }))
      for (const row of copies) ids.set(row.index, row.libraryId)
      targetLibrary = copies[200]?.libraryId ?? ''
      await h.db.transaction(async (tx) => {
        await tx.insert(activityLibraries).values(
          copies.map((row) => ({
            ...library,
            id: row.libraryId,
            slug: slugs[row.index] ?? `fam18-${row.libraryId}`,
            title: `A volume ${String(row.index).padStart(4, '0')}`,
            createdAt: row.createdAt,
          })),
        )
        await tx.insert(activities).values(
          copies.map((row) => ({
            id: row.activityId,
            libraryId: row.libraryId,
            currentRevisionId: null,
            createdBy: h.author,
            createdAt: row.createdAt,
            updatedAt: row.createdAt,
          })),
        )
        await tx
          .insert(activityPreviews)
          .values(copies.map((row) => ({ ...preview, id: row.previewId })))
        await tx
          .insert(activityEditorialReviews)
          .values(copies.map((row) => ({ ...review, id: row.reviewId, previewId: row.previewId })))
        await tx.insert(activityRevisions).values(
          copies.map((row) => ({
            ...revision,
            id: row.revisionId,
            activityId: row.activityId,
            libraryId: row.libraryId,
            previewId: row.previewId,
            reviewId: row.reviewId,
            // A última biblioteca leva a ficha: o catálogo lê só o nível do jsonb da revisão.
            content:
              row.index === 200
                ? { ...(revision.content as Record<string, unknown>), record: { ...RECORD } }
                : revision.content,
          })),
        )
        for (const row of copies)
          await tx
            .update(activities)
            .set({ currentRevisionId: row.revisionId })
            .where(eq(activities.id, row.activityId))
        // Same source snapshot, separate current activities in the host; no attribution of learning facts.
        const more = copies.map((row) => ({
          ...row,
          activityId: randomUUID(),
          revisionId: randomUUID(),
          previewId: randomUUID(),
          reviewId: randomUUID(),
        }))
        targetActivity = more[200]?.activityId ?? ''
        await tx.insert(activities).values(
          more.map((row) => ({
            id: row.activityId,
            libraryId: hostLibrary,
            currentRevisionId: null,
            createdBy: h.author,
            createdAt: row.createdAt,
            updatedAt: row.createdAt,
          })),
        )
        await tx
          .insert(activityPreviews)
          .values(more.map((row) => ({ ...preview, id: row.previewId })))
        await tx
          .insert(activityEditorialReviews)
          .values(more.map((row) => ({ ...review, id: row.reviewId, previewId: row.previewId })))
        await tx.insert(activityRevisions).values(
          more.map((row) => ({
            ...revision,
            id: row.revisionId,
            activityId: row.activityId,
            libraryId: hostLibrary,
            title: `A activity ${String(row.index).padStart(4, '0')}`,
            previewId: row.previewId,
            reviewId: row.reviewId,
          })),
        )
        for (const row of more)
          await tx
            .update(activities)
            .set({ currentRevisionId: row.revisionId })
            .where(eq(activities.id, row.activityId))
      })
    }, 120_000)
    afterAll(async () => {
      await h?.close()
    }, 30_000)

    const Page = z.object({
      items: z.array(z.unknown()),
      nextCursor: z.unknown().nullable(),
      hasMore: z.boolean(),
    })
    async function walk(path: string, headers: Record<string, string>) {
      const items: unknown[] = []
      let cursor: unknown = null
      for (let page = 0; page < 30; page++) {
        const query = new URLSearchParams({ limit: '20' })
        if (cursor !== null) query.set('after', JSON.stringify(cursor))
        const result = await h.call(headers, 'GET', `${path}?${query}`)
        expect(result.status).toBe(200)
        const value = Page.parse(result.body)
        expect(value.items.length).toBeLessThanOrEqual(20)
        items.push(...value.items)
        if (!value.hasMore) return items
        expect(value.nextCursor).not.toBeNull()
        cursor = value.nextCursor
      }
      throw new Error('Cursor did not make bounded forward progress')
    }

    test('the only owned library after position 201 is reachable, without a 24/200 global cutoff', async () => {
      const kid = h.child()
      await h.grantLibrary(targetLibrary, kid.profileId)
      const items = LearnerLibraryCardSchema.array().parse(
        await walk('/members/activity-libraries', h.studentHeaders(kid)),
      )
      expect(items.map((item) => item.libraryId)).toEqual([targetLibrary])
    }, 60_000)

    test('atalhos conferem só quatro candidatos em 202, sem liberar o intermediário sem licença', async () => {
      const kid = h.child()
      const headers = h.studentHeaders(kid)
      for (const i of [0, 1, 2, 199, 200]) await h.grantLibrary(ids.get(i) as string, kid.profileId)
      const path = '/members/activity-libraries?relatedTo='
      const response = await h.call(headers, 'GET', path + targetLibrary)
      expect(response.status).toBe(200)
      const page = LearnerLibraryPageSchema.parse(response.body)
      expect(page.items.map((item) => item.slug)).toEqual([slugs[0], slugs[199], slugs[200]])
      expect(page.hasMore).toBe(false)
      const decisions = await h.db
        .select({ id: accessDecisionAudit.id })
        .from(accessDecisionAudit)
        .where(eq(accessDecisionAudit.profileId, kid.profileId))
      expect(decisions).toHaveLength(4)
      const unknown = await h.call(headers, 'GET', path + randomUUID())
      expect(unknown.body).toEqual({ items: [], nextCursor: null, hasMore: false })
      expect((await h.call(headers, 'GET', path + 'invalido')).status).toBe(400)
    })

    test('a primeira página e o histórico usam uma decisão do perfil e não liberam outro', async () => {
      const kid = h.child()
      await h.grantLibrary(hostLibrary, kid.profileId)
      const path = `/members/activity-libraries/${hostLibrary}/activities?limit=1&withProgress=true`
      const count = async () =>
        (
          await h.db
            .select({ id: accessDecisionAudit.id })
            .from(accessDecisionAudit)
            .where(eq(accessDecisionAudit.profileId, kid.profileId))
        ).length
      const before = await count()
      const result = await h.call(h.studentHeaders(kid), 'GET', path)
      expect(result.status).toBe(200)
      const { page, progress } = z
        .strictObject({ page: ActivityCataloguePageSchema, progress: z.array(z.unknown()) })
        .parse(result.body)
      expect(page.items).toHaveLength(1)
      expect(progress).toEqual([])
      expect(await count()).toBe(before + 1)
      const withHint = path + '&withAssessmentHint=true'
      const partial = await h.call(h.studentHeaders(kid), 'GET', withHint)
      expect(partial.status).toBe(200)
      expect(partial.body).toEqual(result.body)
      expect(await count()).toBe(before + 2)
      expect((await h.call(h.studentHeaders(h.child()), 'GET', withHint)).status).toBe(403)
      expect((await h.call(h.studentHeaders(h.child()), 'GET', path)).status).toBe(403)
      expect((await h.call(h.studentHeaders(kid), 'GET', path + '&after=x')).status).toBe(400)
    })

    test('activity 201 is reachable by continuing real activity pages', async () => {
      const kid = h.child()
      await h.grantLibrary(hostLibrary, kid.profileId)
      const items = z
        .array(z.object({ activityId: z.string() }))
        .parse(
          await walk(
            `/members/activity-libraries/${hostLibrary}/activities`,
            h.studentHeaders(kid),
          ),
        )
      expect(items.some((item) => item.activityId === targetActivity)).toBe(true)
      expect(new Set(items.map((item) => item.activityId)).size).toBe(items.length)
    }, 60_000)
    test('an empty allowed page preserves continuation; point admission reaches an unloaded library', async () => {
      const kid = h.child()
      await h.grantLibrary(targetLibrary, kid.profileId)
      const first = await h.call(
        h.studentHeaders(kid),
        'GET',
        '/members/activity-libraries?limit=20',
      )
      const page = LearnerLibraryPageSchema.parse(first.body)
      expect(page.items).toHaveLength(0)
      expect(page.hasMore).toBe(true)
      expect(page.nextCursor).not.toBeNull()
      const access = await h.call(
        h.studentHeaders(kid),
        'GET',
        `/members/activity-libraries/${targetLibrary}/access`,
      )
      expect(access.status).toBe(200)
      const license = LearnerLibraryAccessSchema.parse(access.body)
      const activities = await h.call(
        h.studentHeaders(kid),
        'GET',
        `/members/activity-libraries/${targetLibrary}/activities`,
      )
      const activity = ActivityCataloguePageSchema.parse(activities.body).items[0]
      const variant = activity?.variants[0]
      if (!activity || !variant) throw new Error('Missing published activity')
      expect(activity.levels).toEqual(RECORD.levels)
      const started = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
        operationId: randomUUID(),
        revisionId: activity.revisionId,
        variantId: variant.id,
        origin: { kind: 'family_library', libraryLicenseId: license.libraryLicenseId },
      })
      expect(started.status).toBe(200)
      const outsider = h.child()
      expect(
        (
          await h.call(
            h.studentHeaders(outsider),
            'GET',
            `/members/activity-libraries/${targetLibrary}/access`,
          )
        ).status,
      ).toBe(403)
    }, 60_000)

    test('guardian library and activity pages reach position 201 without expanding every library', async () => {
      const family = randomUUID(),
        a = h.child(family),
        b = h.child(family),
        parent = h.parentOf(a, b)
      for (const kid of [a, b]) {
        await h.grantLibrary(hostLibrary, kid.profileId)
        await h.grantLibrary(targetLibrary, kid.profileId)
      }
      const headers = h.parentHeaders(parent)
      async function options(libraryId?: string) {
        const items: unknown[] = []
        let cursor: unknown = null
        for (let page = 0; page < 30; page++) {
          const query = new URLSearchParams({
            profileIds: `${a.profileId},${b.profileId}`,
            limit: '20',
          })
          if (libraryId) query.set('libraryId', libraryId)
          if (cursor) query.set('after', JSON.stringify(cursor))
          const response = await h.call(
            headers,
            'GET',
            `/members/parents/shared-learning-options?${query}`,
          )
          expect(response.status).toBe(200)
          const value = GuardianCataloguePageSchema.parse(response.body)
          expect(value.page.items.length).toBeLessThanOrEqual(20)
          items.push(...value.page.items)
          if (!value.page.hasMore) return items
          cursor = value.page.nextCursor
        }
        throw new Error('Guardian cursor did not progress')
      }
      expect(
        z
          .array(z.object({ libraryId: z.string() }))
          .parse(await options())
          .some((item) => item.libraryId === targetLibrary),
      ).toBe(true)
      expect(
        z
          .array(z.object({ activityId: z.string() }))
          .parse(await options(hostLibrary))
          .some((item) => item.activityId === targetActivity),
      ).toBe(true)
    }, 60_000)

    test('foreign cursor and unbounded limit are rejected; source outage is not empty', async () => {
      const kid = h.child()
      await h.grantLibrary(hostLibrary, kid.profileId)
      await h.grantLibrary(targetLibrary, kid.profileId)
      const first = await h.call(
        h.studentHeaders(kid),
        'GET',
        `/members/activity-libraries/${hostLibrary}/activities?limit=1`,
      )
      const cursor = ActivityCataloguePageSchema.parse(first.body).nextCursor
      if (!cursor) throw new Error('Missing cursor')
      expect(
        (
          await h.call(
            h.studentHeaders(kid),
            'GET',
            `/members/activity-libraries/${targetLibrary}/activities?after=${encodeURIComponent(JSON.stringify(cursor))}`,
          )
        ).status,
      ).toBe(400)
      expect(
        (await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries?limit=21')).status,
      ).toBe(400)
      // As atividades de uma biblioteca vêm até 100 por vez: o mapa espera o acervo inteiro.
      for (const [limit, status] of [
        [100, 200],
        [101, 400],
      ])
        expect(
          (
            await h.call(
              h.studentHeaders(kid),
              'GET',
              `/members/activity-libraries/${hostLibrary}/activities?limit=${limit}`,
            )
          ).status,
        ).toBe(status!)
      h.state.authDown = true
      try {
        expect(
          (await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')).status,
        ).toBe(503)
      } finally {
        h.state.authDown = false
      }
    }, 60_000)

    test('keyset preserves PG microseconds and equal-time UUID ordering across pages', async () => {
      const kid = h.child()
      await h.grantLibrary(hostLibrary, kid.profileId)
      // Metadata-only synthetic order fixture, no accepted learning fact is reassigned.
      await h.db.execute(sql`with ordered as (
        select id,row_number() over(order by id) as n from members.activities where library_id=${hostLibrary}::uuid
      ) update members.activities a set created_at='2026-12-01T00:00:00.000001Z'::timestamptz+
        ((o.n/2)::int*interval '1 microsecond') from ordered o where a.id=o.id`)
      let cursor: unknown = null
      const ids: string[] = []
      for (let index = 0; index < 250; index++) {
        const query = new URLSearchParams({ limit: '1' })
        if (cursor) query.set('after', JSON.stringify(cursor))
        const response = await h.call(
          h.studentHeaders(kid),
          'GET',
          `/members/activity-libraries/${hostLibrary}/activities?${query}`,
        )
        expect(response.status).toBe(200)
        const current = ActivityCataloguePageSchema.parse(response.body)
        // Revisão sem ficha: o nível vem nulo, nunca inventado.
        expect(current.items.every((item) => item.levels === null)).toBe(true)
        ids.push(...current.items.map((item) => item.activityId))
        if (!current.hasMore) break
        expect(current.nextCursor?.createdAt).toMatch(/\.\d{6}Z$/)
        cursor = current.nextCursor
      }
      const expected = await h.db.execute<{ id: string }>(
        sql`select id from members.activities where library_id=${hostLibrary}::uuid order by created_at,id`,
      )
      expect(ids).toEqual(Array.from(expected, (row) => row.id))
      expect(new Set(ids).size).toBe(ids.length)
    }, 60_000)

    test('restart resolves the current revision of activity 201 directly without admitting an old revision', async () => {
      const kid = h.child()
      await h.grantLibrary(hostLibrary, kid.profileId)
      const access = await h.call(
        h.studentHeaders(kid),
        'GET',
        `/members/activity-libraries/${hostLibrary}/access`,
      )
      const license = LearnerLibraryAccessSchema.parse(access.body)
      const [activity] = await h.db
        .select()
        .from(activities)
        .where(eq(activities.id, targetActivity))
      if (!activity?.currentRevisionId) throw new Error('Missing current activity')
      const [revision] = await h.db
        .select()
        .from(activityRevisions)
        .where(eq(activityRevisions.id, activity.currentRevisionId))
      if (!revision) throw new Error('Missing current revision')
      const pinned = await h.libraryRepo.pinnedRevision(revision.id)
      const variant = pinned?.content.variants.find((item) => item.audience === 'home')
      if (!variant) throw new Error('Missing home variant')
      const started = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
        operationId: randomUUID(),
        revisionId: revision.id,
        variantId: variant.id,
        origin: { kind: 'family_library', libraryLicenseId: license.libraryLicenseId },
      })
      expect(started.status).toBe(200)
      const first = ActivityPlayerViewSchema.parse(started.body).attempt
      // A later editorial edition in the volume fixture; the native writer must still qualify it.
      const nextId = randomUUID()
      const [preview] = await h.db
        .select()
        .from(activityPreviews)
        .where(eq(activityPreviews.id, revision.previewId))
      const [review] = await h.db
        .select()
        .from(activityEditorialReviews)
        .where(eq(activityEditorialReviews.id, revision.reviewId))
      if (!preview || !review) throw new Error('Missing editorial metadata')
      const previewId = randomUUID(),
        reviewId = randomUUID()
      await h.db.insert(activityPreviews).values({ ...preview, id: previewId })
      await h.db.insert(activityEditorialReviews).values({ ...review, id: reviewId, previewId })
      await h.db
        .insert(activityRevisions)
        .values({ ...revision, id: nextId, number: revision.number + 1, previewId, reviewId })
      await h.db
        .update(activities)
        .set({ currentRevisionId: nextId })
        .where(eq(activities.id, targetActivity))
      const restarted = await h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${first.id}/restarts`,
        { operationId: randomUUID(), expectedVersion: first.version, reason: 'learner_restart' },
      )
      expect(restarted.status).toBe(200)
      const next = ActivityPlayerViewSchema.parse(restarted.body).attempt
      expect(next.predecessorAttemptId).toBe(first.id)
      expect(next.revisionId).toBe(nextId)
    }, 60_000)

    test('U2: o filtro pela faixa roda no SQL (da faixa com as livres; desafio só a faixa pedida)', async () => {
      // Duas atividades novas na biblioteca de destino, copiando a revisão de ficha dela, com a
      // faixa na ficha; a original segue sem faixa (livre).
      const [source] = await h.db
        .select()
        .from(activityRevisions)
        .where(eq(activityRevisions.libraryId, targetLibrary))
      const [preview] = source
        ? await h.db
            .select()
            .from(activityPreviews)
            .where(eq(activityPreviews.id, source.previewId))
        : []
      const [review] = source
        ? await h.db
            .select()
            .from(activityEditorialReviews)
            .where(eq(activityEditorialReviews.id, source.reviewId))
        : []
      if (!source || !preview || !review) throw new Error('Missing target revision')
      const banded: Record<string, string> = {}
      for (const band of ['explorador', 'construtor'] as const) {
        const activityId = randomUUID(),
          revisionId = randomUUID(),
          previewId = randomUUID(),
          reviewId = randomUUID()
        banded[band] = activityId
        const at = new Date(h.now().getTime() + 10_000)
        await h.db.insert(activities).values({
          id: activityId,
          libraryId: targetLibrary,
          currentRevisionId: null,
          createdBy: h.author,
          createdAt: at,
          updatedAt: at,
        })
        await h.db.insert(activityPreviews).values({ ...preview, id: previewId })
        await h.db.insert(activityEditorialReviews).values({ ...review, id: reviewId, previewId })
        const content = source.content as { record?: Record<string, unknown> }
        await h.db.insert(activityRevisions).values({
          ...source,
          id: revisionId,
          activityId,
          previewId,
          reviewId,
          content: { ...content, record: { ...content.record, ageBand: band } },
        })
        await h.db
          .update(activities)
          .set({ currentRevisionId: revisionId })
          .where(eq(activities.id, activityId))
      }
      const kid = h.child(randomUUID()),
        parent = h.parentOf(kid)
      await h.grantLibrary(targetLibrary, kid.profileId)
      async function ids(filter: string) {
        const response = await h.call(
          h.parentHeaders(parent),
          'GET',
          `/members/parents/children/${kid.profileId}/activity-libraries?libraryId=${targetLibrary}&limit=20${filter}`,
        )
        expect(response.status).toBe(200)
        const page = GuardianCataloguePageSchema.parse(response.body)
        return new Set(
          z
            .array(z.object({ activityId: z.string() }))
            .parse(page.page.items)
            .map((item) => item.activityId),
        )
      }
      const all = await ids('')
      expect(all.size).toBe(3)
      const ofBand = await ids('&band=explorador&bandMode=faixa')
      expect(ofBand.size).toBe(2)
      expect(ofBand.has(banded.explorador ?? '')).toBe(true)
      expect(ofBand.has(banded.construtor ?? '')).toBe(false)
      expect([...(await ids('&band=construtor&bandMode=desafio'))]).toEqual([
        banded.construtor ?? '',
      ])
      expect(
        (
          await h.call(
            h.parentHeaders(parent),
            'GET',
            `/members/parents/children/${kid.profileId}/activity-libraries?band=explorador&bandMode=faixa`,
          )
        ).status,
      ).toBe(400)
    }, 60_000)
  },
)
