import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  GuardianCataloguePageSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import { sql } from 'drizzle-orm'
import {
  type ActivityPlayerHarness,
  type Child,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/**
 * Mesa da família, lote 4 (Bibliotecas), no PostgreSQL real com as migrations oficiais: como a
 * família tem a biblioteca (assinatura ou avulsa, pela concessão que cobre), o andamento da criança
 * escolhida e a idade sugerida da ficha. Dublê rotulado: o Auth, como no harness da P1-11.
 */
describe.skipIf(!accessRightsDatabaseUrl)('bibliotecas do responsável: lote 4', () => {
  let h: ActivityPlayerHarness
  let published: Awaited<ReturnType<ActivityPlayerHarness['authoring']['publishedLibrary']>>
  let homeVariant: string

  beforeAll(async () => {
    h = await openActivityPlayerHarness()
    published = await h.authoring.publishedLibrary()
    const home = published.activity.publication.variants.find((item) => item.audience === 'home')
    if (!home) throw new Error('fixture sem variante de casa')
    homeVariant = home.id
  }, 120_000)
  afterAll(async () => {
    await h?.close()
  }, 30_000)

  const libraryId = () => published.library.id
  const activityId = () => published.activity.revision.activityId
  const childPath = (kid: Child, rest: string) =>
    `/members/parents/children/${kid.profileId}${rest}`

  async function read(kid: Child, parent: ReturnType<ActivityPlayerHarness['parentOf']>) {
    const libraries = await h.call(
      h.parentHeaders(parent),
      'GET',
      childPath(kid, '/activity-libraries'),
    )
    const activities = await h.call(
      h.parentHeaders(parent),
      'GET',
      childPath(kid, `/activity-libraries?libraryId=${libraryId()}`),
    )
    expect([libraries.status, activities.status]).toEqual([200, 200])
    return {
      libraries: GuardianCataloguePageSchema.parse(libraries.body),
      activities: GuardianCataloguePageSchema.parse(activities.body),
    }
  }

  test('avulsa x assinatura, andamento da criança e idade da ficha', async () => {
    const bought = h.child(),
      subscribed = h.child()
    const parent = h.parentOf(bought, subscribed)
    await h.grantLibrary(libraryId(), bought.profileId)
    await h.grantLibrary(libraryId(), subscribed.profileId, 30, true)

    const first = await read(bought, parent)
    if (first.libraries.kind !== 'libraries' || first.activities.kind !== 'activities')
      throw new Error('páginas trocadas')
    expect(first.libraries.page.items.find((item) => item.libraryId === libraryId())?.access).toBe(
      'standalone',
    )
    expect(first.activities.access).toBe('standalone')
    const item = first.activities.page.items.find((row) => row.activityId === activityId())
    expect(item?.learnerProgress).toBe('not_started')
    // A revisão sem idade na ficha: `null`, nunca deduzida do nível ou da faixa.
    expect(item?.suggestedAges).toBeNull()

    const viaPlan = await read(subscribed, parent)
    if (viaPlan.libraries.kind !== 'libraries' || viaPlan.activities.kind !== 'activities')
      throw new Error('páginas trocadas')
    expect(viaPlan.libraries.page.items.find((row) => row.libraryId === libraryId())?.access).toBe(
      'included',
    )
    expect(viaPlan.activities.access).toBe('included')

    // A criança começa: o andamento muda só para ela, nunca para a irmã.
    const listed = await h.call(h.studentHeaders(bought), 'GET', '/members/activity-libraries')
    const license = LearnerLibraryPageSchema.parse(listed.body).items.find(
      (row) => row.libraryId === libraryId(),
    )?.libraryLicenseId
    if (!license) throw new Error('biblioteca não listada para a criança')
    const started = await h.call(h.studentHeaders(bought), 'POST', '/members/activity-attempts', {
      operationId: randomUUID(),
      revisionId: published.activity.revision.id,
      variantId: homeVariant,
      origin: { kind: 'family_library', libraryLicenseId: license },
    })
    expect(started.status).toBe(200)
    const after = await read(bought, parent)
    const sister = await read(subscribed, parent)
    if (after.activities.kind !== 'activities' || sister.activities.kind !== 'activities')
      throw new Error('páginas trocadas')
    expect(
      after.activities.page.items.find((row) => row.activityId === activityId())?.learnerProgress,
    ).toBe('in_progress')
    expect(
      sister.activities.page.items.find((row) => row.activityId === activityId())?.learnerProgress,
    ).toBe('not_started')

    // A idade sugerida da ficha chega ao responsável e nunca à página da criança.
    await h.db.execute(sql`
      update members.activity_revisions
      set content = jsonb_set(content, '{record}',
        coalesce(content->'record', '{}'::jsonb) || '{"suggestedAges":{"from":7,"to":8}}'::jsonb, true)
      where id = ${published.activity.revision.id}::uuid`)
    const aged = await read(bought, parent)
    if (aged.activities.kind !== 'activities') throw new Error('página trocada')
    expect(
      aged.activities.page.items.find((row) => row.activityId === activityId())?.suggestedAges,
    ).toEqual({ from: 7, to: 8 })
    const forChild = await h.call(
      h.studentHeaders(bought),
      'GET',
      `/members/activity-libraries/${libraryId()}/activities`,
    )
    expect(forChild.status).toBe(200)
    expect(JSON.stringify(forChild.body).includes('suggestedAges')).toBe(false)
    expect(JSON.stringify(forChild.body).includes('learnerProgress')).toBe(false)

    // Quem não acompanha a criança não lê nada dela.
    const stranger = h.parentOf()
    const refused = await h.call(
      h.parentHeaders(stranger),
      'GET',
      childPath(bought, `/activity-libraries?libraryId=${libraryId()}`),
    )
    expect(refused.status).toBe(404)
  }, 60_000)
})
