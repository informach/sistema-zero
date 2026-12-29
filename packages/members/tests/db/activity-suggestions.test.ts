import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  GuardianCataloguePageSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import {
  ActivityMediationGuideSchema,
  GuardianActivitySuggestionListSchema,
  GuardianActivitySuggestionSchema,
  LearnerActivitySuggestionListSchema,
} from '@sistemazero/core/activity-guidance'
import { eq } from 'drizzle-orm'
import {
  activityAttemptOperations,
  activitySuggestions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  type Child,
  openActivityPlayerHarness,
  type Parent,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/**
 * Bibliotecas no Família (Etapa 3) no PostgreSQL real com as migrations oficiais (0254 incluída):
 * autoria da P1-10, cobertura e decisão da P1-03 e rotas HTTP reais. Dublê rotulado: o Auth
 * (guarda, identidade e sessão de estudo), como no harness da P1-11.
 */
describe.skipIf(!accessRightsDatabaseUrl)('bibliotecas no Família: guia e sugestões', () => {
  let h: ActivityPlayerHarness
  let published: Awaited<ReturnType<ActivityPlayerHarness['authoring']['publishedLibrary']>>
  let homeVariant: string
  let professionalVariant: string

  beforeAll(async () => {
    h = await openActivityPlayerHarness()
    published = await h.authoring.publishedLibrary()
    const variants = published.activity.publication.variants
    const home = variants.find((variant) => variant.audience === 'home')
    const professional = variants.find((variant) => variant.audience === 'professional')
    if (!home || !professional) throw new Error('fixture sem variantes')
    homeVariant = home.id
    professionalVariant = professional.id
  }, 120_000)

  afterAll(async () => {
    await h?.close()
  }, 30_000)

  const libraryId = () => published.library.id
  const activityId = () => published.activity.revision.activityId
  const revisionId = () => published.activity.revision.id
  const childPath = (kid: Child, rest: string) =>
    `/members/parents/children/${kid.profileId}${rest}`

  async function family(granted = true) {
    const kid = h.child()
    const parent = h.parentOf(kid)
    if (granted) await h.grantLibrary(libraryId(), kid.profileId)
    return { kid, parent }
  }

  const suggest = (parent: Parent, kid: Child, body: Record<string, unknown>) =>
    h.call(h.parentHeaders(parent), 'POST', childPath(kid, '/activity-suggestions'), body)

  test('catálogo: só a biblioteca que a licença cobre para o filho; outro adulto não vê o filho', async () => {
    const { kid, parent } = await family()
    const listed = await h.call(
      h.parentHeaders(parent),
      'GET',
      childPath(kid, '/activity-libraries'),
    )
    expect(listed.status).toBe(200)
    const page = GuardianCataloguePageSchema.parse(listed.body)
    expect(page.kind).toBe('libraries')
    if (page.kind === 'libraries')
      expect(page.page.items.map((item) => item.libraryId)).toContain(libraryId())
    const inside = await h.call(
      h.parentHeaders(parent),
      'GET',
      childPath(kid, `/activity-libraries?libraryId=${libraryId()}`),
    )
    expect(inside.status).toBe(200)
    const activities = GuardianCataloguePageSchema.parse(inside.body)
    expect(activities.kind).toBe('activities')

    const uncovered = await family(false)
    const none = GuardianCataloguePageSchema.parse(
      (
        await h.call(
          h.parentHeaders(uncovered.parent),
          'GET',
          childPath(uncovered.kid, '/activity-libraries'),
        )
      ).body,
    )
    if (none.kind === 'libraries')
      expect(none.page.items.map((item) => item.libraryId)).not.toContain(libraryId())
    const closed = await h.call(
      h.parentHeaders(uncovered.parent),
      'GET',
      childPath(uncovered.kid, `/activity-libraries?libraryId=${libraryId()}`),
    )
    expect(closed.status).toBe(403)

    const stranger = h.parentOf()
    const refused = await h.call(
      h.parentHeaders(stranger),
      'GET',
      childPath(kid, '/activity-libraries'),
    )
    expect(refused.status).toBe(404)
    // A criança nunca alcança a área do responsável.
    const asChild = await h.call(
      h.studentHeaders(kid),
      'GET',
      childPath(kid, '/activity-libraries'),
    )
    expect(asChild.status).toBeGreaterThanOrEqual(400)
  })

  test('guia de mediação: só variantes para casa, sem solução nem projeto base', async () => {
    const { kid, parent } = await family()
    const response = await h.call(
      h.parentHeaders(parent),
      'GET',
      childPath(kid, `/activity-libraries/${libraryId()}/activities/${activityId()}/guide`),
    )
    expect(response.status).toBe(200)
    const guide = ActivityMediationGuideSchema.parse(response.body)
    expect(guide.revisionId).toBe(revisionId())
    expect(guide.variants.map((variant) => variant.variantId)).toEqual([homeVariant])
    const text = JSON.stringify(response.body)
    expect(text).not.toContain('solution')
    expect(text).not.toContain('baseline')
    expect(text).not.toContain('ruleRef')
    expect(text).not.toContain(professionalVariant)

    const uncovered = await family(false)
    const closed = await h.call(
      h.parentHeaders(uncovered.parent),
      'GET',
      childPath(
        uncovered.kid,
        `/activity-libraries/${libraryId()}/activities/${activityId()}/guide`,
      ),
    )
    expect(closed.status).toBe(403)
  })

  test('sugerir: uma por atividade, replay pela operação, conflito com outro pedido e o "Para fazer"', async () => {
    const { kid, parent } = await family()
    const command = { operationId: randomUUID(), revisionId: revisionId(), variantId: homeVariant }
    const first = await suggest(parent, kid, command)
    expect(first.status).toBe(200)
    const view = GuardianActivitySuggestionSchema.parse(first.body)
    expect(view).toMatchObject({
      profileId: kid.profileId,
      activityId: activityId(),
      variantId: homeVariant,
      state: 'open',
      progress: 'not_started',
      mine: true,
    })
    // Mesma operação: a mesma resposta, sem outra linha.
    const replay = await suggest(parent, kid, command)
    expect(GuardianActivitySuggestionSchema.parse(replay.body).suggestionId).toBe(view.suggestionId)
    // Mesma operação com outro pedido: conflito.
    const conflict = await suggest(parent, kid, { ...command, variantId: null })
    expect(conflict.status).toBe(409)
    // Outra operação para a mesma atividade devolve a sugestão aberta.
    const again = await suggest(parent, kid, { ...command, operationId: randomUUID() })
    expect(GuardianActivitySuggestionSchema.parse(again.body).suggestionId).toBe(view.suggestionId)
    const rows = await h.db
      .select()
      .from(activitySuggestions)
      .where(eq(activitySuggestions.profileId, kid.profileId))
    expect(rows).toHaveLength(1)

    // A criança vê no "Para fazer", sem quem sugeriu.
    const mine = await h.call(h.studentHeaders(kid), 'GET', '/members/activity-suggestions/mine')
    expect(mine.status).toBe(200)
    const todo = LearnerActivitySuggestionListSchema.parse(mine.body)
    expect(todo.suggestions).toHaveLength(1)
    expect(todo.suggestions[0]).toMatchObject({
      suggestionId: view.suggestionId,
      revisionId: revisionId(),
      variantId: homeVariant,
      attempt: null,
    })
    expect(JSON.stringify(mine.body)).not.toContain(parent.userId)

    // Começar pela licença da biblioteca muda o andamento visto pelo responsável.
    const listed = LearnerLibraryPageSchema.parse(
      (await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')).body,
    )
    const license = listed.items.find((item) => item.libraryId === libraryId())?.libraryLicenseId
    if (!license) throw new Error('biblioteca não listada')
    const started = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
      operationId: randomUUID(),
      revisionId: revisionId(),
      variantId: homeVariant,
      origin: { kind: 'family_library', libraryLicenseId: license },
    })
    expect(started.status).toBe(200)
    const progress = GuardianActivitySuggestionListSchema.parse(
      (await h.call(h.parentHeaders(parent), 'GET', childPath(kid, '/activity-suggestions'))).body,
    )
    expect(progress.suggestions.map((item) => item.progress)).toEqual(['in_progress'])
    const todoNow = LearnerActivitySuggestionListSchema.parse(
      (await h.call(h.studentHeaders(kid), 'GET', '/members/activity-suggestions/mine')).body,
    )
    expect(todoNow.suggestions[0]?.attempt?.state).toBe('created')

    // Retirar: some da lista dos dois lados; repetir com outra operação não muda nada.
    const withdrawPath = childPath(kid, `/activity-suggestions/${view.suggestionId}/withdraw`)
    const withdrawn = await h.call(h.parentHeaders(parent), 'POST', withdrawPath, {
      operationId: randomUUID(),
    })
    expect(withdrawn.status).toBe(200)
    expect(GuardianActivitySuggestionSchema.parse(withdrawn.body).state).toBe('withdrawn')
    const twice = await h.call(h.parentHeaders(parent), 'POST', withdrawPath, {
      operationId: randomUUID(),
    })
    expect(GuardianActivitySuggestionSchema.parse(twice.body).state).toBe('withdrawn')
    expect(
      LearnerActivitySuggestionListSchema.parse(
        (await h.call(h.studentHeaders(kid), 'GET', '/members/activity-suggestions/mine')).body,
      ).suggestions,
    ).toEqual([])
    expect(
      GuardianActivitySuggestionListSchema.parse(
        (await h.call(h.parentHeaders(parent), 'GET', childPath(kid, '/activity-suggestions')))
          .body,
      ).suggestions,
    ).toEqual([])
    // Depois de retirar, sugerir de novo abre outra.
    const reopened = await suggest(parent, kid, { ...command, operationId: randomUUID() })
    expect(GuardianActivitySuggestionSchema.parse(reopened.body).suggestionId).not.toBe(
      view.suggestionId,
    )
    const ledger = await h.db
      .select()
      .from(activityAttemptOperations)
      .where(eq(activityAttemptOperations.actorId, parent.userId))
    expect(ledger.map((row) => row.kind).sort()).toEqual([
      'suggestion.create',
      'suggestion.create',
      'suggestion.create',
      'suggestion.withdraw',
      'suggestion.withdraw',
    ])
  })

  test('recusas: sem licença, variante profissional, revisão desconhecida e sugestão de outro filho', async () => {
    const uncovered = await family(false)
    const noLicense = await suggest(uncovered.parent, uncovered.kid, {
      operationId: randomUUID(),
      revisionId: revisionId(),
    })
    expect(noLicense.status).toBe(403)

    const { kid, parent } = await family()
    const professional = await suggest(parent, kid, {
      operationId: randomUUID(),
      revisionId: revisionId(),
      variantId: professionalVariant,
    })
    expect(professional.status).toBe(403)
    const unknown = await suggest(parent, kid, {
      operationId: randomUUID(),
      revisionId: randomUUID(),
    })
    expect(unknown.status).toBe(403)
    const extra = await suggest(parent, kid, {
      operationId: randomUUID(),
      revisionId: revisionId(),
      profileId: randomUUID(),
    })
    expect(extra.status).toBe(400)

    const created = GuardianActivitySuggestionSchema.parse(
      (await suggest(parent, kid, { operationId: randomUUID(), revisionId: revisionId() })).body,
    )
    expect(created.variantId).toBeNull()
    const sibling = h.child()
    const both = h.parentOf(kid, sibling)
    const wrongChild = await h.call(
      h.parentHeaders(both),
      'POST',
      childPath(sibling, `/activity-suggestions/${created.suggestionId}/withdraw`),
      { operationId: randomUUID() },
    )
    expect(wrongChild.status).toBe(404)
    // O outro responsável vê a sugestão, sem ser dele.
    const seen = GuardianActivitySuggestionListSchema.parse(
      (await h.call(h.parentHeaders(both), 'GET', childPath(kid, '/activity-suggestions'))).body,
    )
    expect(seen.suggestions.map((item) => item.mine)).toEqual([false])
  })

  test('"Para fazer" esconde a sugestão quando a licença acaba', async () => {
    const kid = h.child()
    const parent = h.parentOf(kid)
    await h.grantLibrary(libraryId(), kid.profileId, 1)
    const created = await suggest(parent, kid, {
      operationId: randomUUID(),
      revisionId: revisionId(),
    })
    expect(created.status).toBe(200)
    expect(
      LearnerActivitySuggestionListSchema.parse(
        (await h.call(h.studentHeaders(kid), 'GET', '/members/activity-suggestions/mine')).body,
      ).suggestions,
    ).toHaveLength(1)
    const before = h.now()
    h.setNow(new Date(before.getTime() + 2 * 86_400_000))
    try {
      const after = await h.call(h.studentHeaders(kid), 'GET', '/members/activity-suggestions/mine')
      expect(after.status).toBe(200)
      expect(LearnerActivitySuggestionListSchema.parse(after.body).suggestions).toEqual([])
    } finally {
      h.setNow(before)
    }
  })
})
