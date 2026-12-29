import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  SharedLearningSessionListSchema,
  SharedLearningSessionViewSchema,
} from '@sistemazero/core/activity-attempts'
import {
  type ActivityPlayerHarness,
  type Child,
  openActivityPlayerHarness,
  type Parent,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

// PG/autoria/serviços/HTTP reais; Auth declarado como dublê do harness P1-11.
describe.skipIf(!accessRightsDatabaseUrl)(
  'FAM89: duplas dinâmicas não param na quinquagésima',
  () => {
    let h: ActivityPlayerHarness, first: Child, parent: Parent, oldest: string
    const ids: string[] = []
    beforeAll(async () => {
      h = await openActivityPlayerHarness()
      const published = await h.authoring.publishedLibrary(),
        family = randomUUID(),
        second = h.child(family)
      first = h.child(family)
      parent = h.parentOf(first, second)
      for (const child of [first, second])
        await h.grantLibrary(published.library.id, child.profileId)
      const variant = published.activity.publication.variants.find(
        (item) => item.audience === 'home',
      )
      if (!variant) throw new Error('Variante ausente')
      const at = h.now().getTime()
      for (let index = 0; index < 51; index++) {
        h.setNow(new Date(at + index))
        const response = await h.call(
          h.parentHeaders(parent),
          'POST',
          '/members/parents/shared-learning-sessions',
          {
            operationId: randomUUID(),
            revisionId: published.activity.revision.id,
            variantId: variant.id,
            profileIds: [first.profileId, second.profileId],
          },
        )
        if (response.status !== 200) throw new Error(`API create ${index}: ${response.status}`)
        const pair = SharedLearningSessionViewSchema.parse(response.body)
        ids.push(pair.id)
        if (index === 0) oldest = pair.id
      }
      const prior = ids[31],
        boundary = ids[30]
      if (!prior || !boundary) throw new Error('Missing boundary')
      await h.database.connection
        .sql`update members.shared_learning_sessions set created_at=(select created_at+interval '1 microsecond' from members.shared_learning_sessions where id=${prior}) where id=${boundary}`
    }, 120000)
    afterAll(async () => {
      await h?.close()
    }, 30000)
    async function collect(kind: 'guardian' | 'learner') {
      const sessions: ReturnType<typeof SharedLearningSessionViewSchema.parse>[] = []
      let cursor: ReturnType<typeof SharedLearningSessionListSchema.parse>['nextCursor'] = null
      let pages = 0
      do {
        const params = new URLSearchParams({ limit: '20' })
        if (cursor) params.set('after', JSON.stringify(cursor))
        const path =
          kind === 'guardian'
            ? `/members/parents/children/${first.profileId}/shared-learning-sessions`
            : '/members/shared-learning-sessions/mine'
        const response = await h.call(
          kind === 'guardian' ? h.parentHeaders(parent) : h.studentHeaders(first),
          'GET',
          `${path}?${params}`,
        )
        expect(response.status).toBe(200)
        const page = SharedLearningSessionListSchema.parse(response.body)
        expect(page.sessions.length).toBeLessThanOrEqual(20)
        if (pages === 0) expect(page.nextCursor?.createdAt.endsWith('001Z')).toBe(true)
        sessions.push(...page.sessions)
        cursor = page.nextCursor
        pages++
        if (pages > 3) throw new Error('Unbounded scan')
      } while (cursor)
      return sessions
    }
    for (const kind of ['guardian', 'learner'] as const)
      test(`${kind} alcança a dupla aberta antiga após51criações API em20+20+11`, async () => {
        const sessions = await collect(kind)
        expect(sessions).toHaveLength(51)
        expect(new Set(sessions.map((item) => item.id)).size).toBe(51)
        expect(sessions.some((item) => item.id === oldest)).toBe(true)
      }, 15000)
    test('cursor de outro perfil ou propósito e consulta ampliada não viram autorização', async () => {
      const base = `/members/parents/children/${first.profileId}/shared-learning-sessions`
      const valid = {
        kind: 'guardian_sessions',
        profileId: first.profileId,
        id: oldest,
        createdAt: '2026-12-04T00:00:00.000001Z',
      }
      for (const query of [
        'limit=21',
        'limit=0',
        'limit=1&limit=2',
        `profileId=${randomUUID()}`,
        ...[
          { ...valid, profileId: randomUUID() },
          { ...valid, kind: 'learner_sessions' },
          { ...valid, createdAt: '2026-12-04T00:00:00.001Z' },
        ].map((cursor) => `after=${encodeURIComponent(JSON.stringify(cursor))}`),
      ])
        expect((await h.call(h.parentHeaders(parent), 'GET', `${base}?${query}`)).status).toBe(400)
    })
    test('retirar um convite não apaga histórico parental nem trunca outros convites', async () => {
      const response = await h.call(
        h.parentHeaders(parent),
        'POST',
        `/members/parents/shared-learning-sessions/${oldest}/participants/${first.profileId}/withdraw`,
        { operationId: randomUUID(), expectedVersion: 1 },
      )
      expect(response.status).toBe(200)
      const sessions = await collect('guardian')
      expect(sessions).toHaveLength(51)
      expect(
        sessions
          .find((item) => item.id === oldest)
          ?.participants.find((item) => item.profileId === first.profileId)?.status,
      ).toBe('withdrawn')
    })
  },
)
