import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  GuardianCataloguePageSchema,
  SharedLearningSessionListSchema,
} from '@sistemazero/core/activity-attempts'
import {
  ActivityMediationGuideSchema,
  GuardianActivitySuggestionListSchema,
  GuardianActivitySuggestionSchema,
} from '@sistemazero/core/activity-guidance'
import { activityGuardianAuthFixture } from '../support/activity-guardian-auth-fixture'

const base = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !base)
  throw new Error('URL local obrigatória')
describe.skipIf(!base)('FAM88: biblioteca via Gateway/JWT, Auth e Members PG reais', () => {
  let h: Awaited<ReturnType<typeof activityGuardianAuthFixture>>
  beforeAll(async () => {
    if (!base) throw new Error('URL ausente')
    h = await activityGuardianAuthFixture(base)
  }, 120000)
  afterAll(async () => {
    await h?.close()
  }, 30000)
  const path = (suffix: string) => `/members/parents/children/${h.child.id}${suffix}`
  const command = () => ({
    operationId: randomUUID(),
    revisionId: h.published.activity.revision.id,
    variantId: null,
  })
  const effects = async () => {
    const [row] = await h.members.connection.sql<
      { suggestions: number; operations: number }[]
    >`select (select count(*)::int from members.activity_suggestions) as suggestions,(select count(*)::int from members.activity_attempt_operations) as operations`
    if (!row) throw new Error('Contagem ausente')
    return row
  }
  test('sessão regular B acompanha filho de A, lê guia e sugere/repete/retira sem Study falso', async () => {
    expect(h.actor.userId === h.child.creator.id).toBe(false)
    const pairs = await h.request(path('/shared-learning-sessions'))
    expect(pairs.status).toBe(200)
    expect(SharedLearningSessionListSchema.parse(await pairs.json()).sessions).toEqual([])
    const catalogue = await h.request(path('/activity-libraries'))
    expect(catalogue.status).toBe(200)
    const page = GuardianCataloguePageSchema.parse(await catalogue.json())
    expect(page.kind).toBe('libraries')
    if (page.kind === 'libraries')
      expect(page.page.items.map((item) => item.libraryId)).toContain(h.published.library.id)
    const activities = await h.request(
      path(`/activity-libraries?libraryId=${h.published.library.id}&limit=1`),
    )
    expect(activities.status).toBe(200)
    const activityPage = GuardianCataloguePageSchema.parse(await activities.json())
    expect(activityPage.kind).toBe('activities')
    const guide = await h.request(
      path(
        `/activity-libraries/${h.published.library.id}/activities/${h.published.activity.revision.activityId}/guide`,
      ),
    )
    expect(guide.status).toBe(200)
    ActivityMediationGuideSchema.parse(await guide.json())
    const body = command(),
      create = await h.request(path('/activity-suggestions'), { method: 'POST', body })
    expect(create.status).toBe(200)
    const suggestion = GuardianActivitySuggestionSchema.parse(await create.json())
    const replay = await h.request(path('/activity-suggestions'), { method: 'POST', body })
    expect(replay.status).toBe(200)
    expect(GuardianActivitySuggestionSchema.parse(await replay.json()).suggestionId).toBe(
      suggestion.suggestionId,
    )
    const listed = await h.request(path('/activity-suggestions?limit=1'))
    expect(listed.status).toBe(200)
    const suggestions = GuardianActivitySuggestionListSchema.parse(await listed.json())
    expect(suggestions.suggestions.map((item) => item.suggestionId)).toContain(
      suggestion.suggestionId,
    )
    const withdrawn = await h.request(
      path(`/activity-suggestions/${suggestion.suggestionId}/withdraw`),
      { method: 'POST', body: { operationId: randomUUID() } },
    )
    expect(withdrawn.status).toBe(200)
    expect(GuardianActivitySuggestionSchema.parse(await withdrawn.json()).state).toBe('withdrawn')
    expect(
      h.observed.every(
        (item) => item.sid === h.actor.sessionId && item.expiry === h.actor.sessionExpiresAt,
      ),
    ).toBe(true)
    const [rows] = await h.members.connection.sql<
      { owner: string; profileId: string }[]
    >`select suggested_by_account_id as owner, profile_id as "profileId" from members.activity_suggestions where id=${suggestion.suggestionId}`
    expect(rows).toEqual({ owner: h.actor.userId, profileId: h.child.id })
  }, 15000)

  test('outro adulto não herda guarda nem por headers forjados; zero novos efeitos', async () => {
    const other = await h.auth.session(),
      before = await effects()
    const response = await h.request(path('/activity-suggestions'), {
      method: 'POST',
      body: command(),
      token: other.tokens.accessToken,
      headers: { 'x-auth-user-id': h.actor.userId, 'x-auth-regular-session-id': h.actor.sessionId },
    })
    expect(response.status).toBe(404)
    expect(await effects()).toEqual(before)
  })

  for (const fault of ['404', 'timeout'] as const)
    test(`falha factual de transporte Auth ${fault} não vira guarda/vazio nem escreve`, async () => {
      const before = await effects()
      h.setFault(fault)
      try {
        const response = await h.request(path('/activity-suggestions'), {
          method: 'POST',
          body: command(),
        })
        expect(response.status).toBe(503)
        const body: unknown = await response.json()
        expect(body).toMatchObject({ error: { code: 'PARENT_AUTHORITY_UNAVAILABLE' } })
        expect(JSON.stringify(body).includes(h.actor.sessionId)).toBe(false)
        expect(await effects()).toEqual(before)
      } finally {
        h.setFault('none')
      }
    }, 15000)

  test('retirada factual de organize_activities recusa com JWT original ainda válido', async () => {
    const before = await effects()
    await h.auth.connection
      .sql`update auth.profile_guardians set permissions=array['read_progress']::text[] where profile_id=${h.child.id} and user_id=${h.actor.userId}`
    try {
      const response = await h.request(path('/activity-suggestions'), {
        method: 'POST',
        body: command(),
      })
      expect(response.status).toBe(404)
      expect(await effects()).toEqual(before)
    } finally {
      await h.auth.connection
        .sql`update auth.profile_guardians set permissions=array['read_progress','organize_activities']::text[] where profile_id=${h.child.id} and user_id=${h.actor.userId}`
    }
  })
  test('SID revogado no Auth recusa a lista e a escrita com JWT antigo; zero efeitos', async () => {
    const before = await effects()
    await h.auth.connection
      .sql`update auth.refresh_token_families set revoked_at=now() where id=${h.actor.sessionId}`
    const list = await h.request(path('/shared-learning-sessions'))
    expect(list.status).toBe(404)
    const response = await h.request(path('/activity-suggestions'), {
      method: 'POST',
      body: command(),
    })
    expect(response.status).toBe(404)
    expect(await effects()).toEqual(before)
  })
})
