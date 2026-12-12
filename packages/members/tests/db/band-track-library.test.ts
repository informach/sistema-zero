import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { DrizzleBandTrackRepository } from '../../src/infrastructure/persistence/drizzle/band-track.repository'
import { DrizzleLearnerTrackReader } from '../../src/infrastructure/persistence/drizzle/learner-track.reader'
import {
  activities,
  activityEditorialReviews,
  activityPreviews,
  activityRevisions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/**
 * A biblioteca inteira como etapa da trilha (Marco B, migration 0328) no Postgres real: o CHECK do
 * tipo, a leitura de quem aprende (as atividades no ar da biblioteca, em ordem, e na trilha com
 * faixa só as da faixa), as referências da autoria e a lista "Atividades fora de trilha". Opt-in
 * por `ACCESS_RIGHTS_TEST_DATABASE_URL`.
 */
describe.skipIf(!accessRightsDatabaseUrl)('a biblioteca inteira na trilha (Postgres)', () => {
  let h: ActivityPlayerHarness
  let libraryId: string
  let firstActivity: string
  const extra: { id: string; band: string; title: string }[] = []

  beforeAll(async () => {
    h = await openActivityPlayerHarness()
    const published = await h.authoring.publishedLibrary()
    libraryId = published.library.id
    const [revision] = await h.db
      .select()
      .from(activityRevisions)
      .where(eq(activityRevisions.id, published.activity.revision.id))
    if (!revision) throw new Error('Sem a publicação real')
    firstActivity = revision.activityId
    const [preview] = await h.db
      .select()
      .from(activityPreviews)
      .where(eq(activityPreviews.id, revision.previewId))
    const [review] = await h.db
      .select()
      .from(activityEditorialReviews)
      .where(eq(activityEditorialReviews.id, revision.reviewId))
    if (!preview || !review) throw new Error('Sem a revisão editorial')
    const content = revision.content as { record?: Record<string, unknown> }
    // A primeira atividade fica Construtor; mais duas: uma Construtor, outra Inventor.
    await h.db
      .update(activityRevisions)
      .set({ content: { ...content, record: { ...content.record, ageBand: 'construtor' } } })
      .where(eq(activityRevisions.id, revision.id))
    for (const [index, band] of ['construtor', 'inventor'].entries()) {
      const id = randomUUID()
      const revisionId = randomUUID()
      const previewId = randomUUID()
      const reviewId = randomUUID()
      const at = new Date(h.now().getTime() + 1000 * (index + 1))
      const title = `Etapa ${index + 2}`
      extra.push({ id, band, title })
      await h.db.transaction(async (tx) => {
        await tx.insert(activities).values({
          id,
          libraryId,
          currentRevisionId: null,
          createdBy: h.author,
          createdAt: at,
          updatedAt: at,
        })
        await tx.insert(activityPreviews).values({ ...preview, id: previewId })
        await tx.insert(activityEditorialReviews).values({ ...review, id: reviewId, previewId })
        await tx.insert(activityRevisions).values({
          ...revision,
          id: revisionId,
          activityId: id,
          libraryId,
          previewId,
          reviewId,
          title,
          content: { ...content, record: { ...content.record, ageBand: band } },
        })
        await tx
          .update(activities)
          .set({ currentRevisionId: revisionId })
          .where(eq(activities.id, id))
      })
    }
  }, 120_000)

  afterAll(async () => {
    await h?.close()
  })

  test('autoria, leitura de quem aprende e "fora de trilha"', async () => {
    const tracks = new DrizzleBandTrackRepository(h.db)
    const reader = new DrizzleLearnerTrackReader(h.db)
    // Antes: as três atividades e a biblioteca aparecem fora de trilha.
    const before = await tracks.activitiesWithoutTrack(200)
    expect(before.filter((item) => item.libraryId === libraryId).map((item) => item.kind)).toEqual(
      expect.arrayContaining(['activity', 'activity', 'activity', 'library']),
    )
    const library = before.find((item) => item.kind === 'library' && item.id === libraryId)
    expect([library?.activities, library?.ageBand]).toEqual([3, null])

    const [ref] = await tracks.itemRefs([{ kind: 'library', id: libraryId }])
    expect(ref).toMatchObject({ kind: 'library', id: libraryId, published: true })
    expect(ref?.kind === 'library' ? [...ref.liveBands].sort() : []).toEqual([
      'construtor',
      'inventor',
    ])

    const record = {
      name: 'Criação de Jogos · Construtor',
      objective: 'Fazer jogos com placar, vidas e repetição.',
      areaSlug: 'criacao-de-jogos',
      ageBand: 'construtor' as const,
      nextTrackId: null,
      goals: [],
      items: [{ kind: 'library' as const, id: libraryId, challenge: false }],
      status: 'published' as const,
      featured: false,
      archived: false,
    }
    const banded = await tracks.create('kids', record, randomUUID(), new Date())
    expect(banded.items).toEqual([
      expect.objectContaining({
        kind: 'library',
        id: libraryId,
        state: 'live',
        libraryActivities: 3,
      }),
    ])
    const free = await tracks.create(
      'kids',
      { ...record, name: 'Livre com biblioteca', areaSlug: null, ageBand: null },
      randomUUID(),
      new Date(),
    )

    const published = await reader.byIds([banded.id, free.id], 'kids')
    const step = (trackId: string) =>
      published.find((track) => track.id === trackId)?.items.find((item) => item.kind === 'library')
    // Na trilha Construtor, só as atividades Construtor, na ordem da biblioteca.
    expect(step(banded.id)?.library?.activities.map((activity) => activity.id)).toEqual([
      firstActivity,
      extra[0]?.id,
    ])
    expect(step(banded.id)?.ageBand).toBe('construtor')
    // Na trilha livre, todas as que estão no ar.
    expect(step(free.id)?.library?.activities).toHaveLength(3)
    // O adulto não vê a etapa biblioteca.
    expect((await reader.byIds([free.id], 'adult'))[0]?.items ?? []).toEqual([])

    // Depois: a biblioteca e as atividades dela saem da lista "fora de trilha".
    const after = await tracks.activitiesWithoutTrack(200)
    expect(after.some((item) => item.libraryId === libraryId)).toBe(false)
    expect((await tracks.itemsWithoutTrack(500)).some((item) => item.id === firstActivity)).toBe(
      false,
    )
  })
  test('Marco B (B4): o prêmio do baú do fim gravado na trilha e as leituras dos baús', async () => {
    const tracks = new DrizzleBandTrackRepository(h.db)
    const reader = new DrizzleLearnerTrackReader(h.db)
    const created = await tracks.create(
      'kids',
      {
        name: 'Trilha com baú',
        objective: 'Conferir o baú do fim da trilha.',
        areaSlug: null,
        ageBand: null,
        nextTrackId: null,
        goals: [],
        items: [{ kind: 'library', id: libraryId, challenge: false }],
        status: 'published',
        featured: false,
        archived: false,
        chest: { xp: 120, coins: 70 },
      },
      randomUUID(),
      new Date(),
    )
    expect(created.chest).toEqual({ xp: 120, coins: 70 })
    expect((await reader.byIds([created.id], 'kids'))[0]?.chest).toEqual({ xp: 120, coins: 70 })
    const quem = randomUUID()
    expect([...(await reader.openedTrackChests(quem, 'kids', [created.id]))]).toEqual([])
    expect((await reader.courseUnitChests(quem, 'kids', [randomUUID()])).size).toBe(0)
  })
})
