import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ACTIVITY_CATALOGUE_PAGE_LIMIT,
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
} from '@sistemazero/core/activity-attempts'
import { FAISCA_TRAILS } from '@sistemazero/core/activity-games/trilhas'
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
    const edited = await h.libraryRepo.updateLibrary(h.author, {
      requestId: randomUUID(),
      libraryId,
      expectedVersion: published.library.version,
      title: published.library.title,
      description: published.library.description,
      curriculumFramework: published.library.curriculumFramework,
      trailBadge: 'rocket',
    })
    expect(edited.trailBadge).toBe('rocket')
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
      .set({
        content: {
          ...content,
          trailBadge: 'games',
          record: { ...content.record, ageBand: 'construtor' },
        },
      })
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

    const separate = await tracks.create(
      'kids',
      {
        ...record,
        name: 'Uma atividade',
        areaSlug: null,
        ageBand: null,
        items: [{ kind: 'activity', id: firstActivity, challenge: false }],
      },
      randomUUID(),
      new Date(),
    )
    const published = await reader.byIds([banded.id, free.id, separate.id], 'kids')
    expect(published.find((track) => track.id === separate.id)?.items[0]?.trailBadge).toBe('games')
    const step = (trackId: string) =>
      published.find((track) => track.id === trackId)?.items.find((item) => item.kind === 'library')
    // Na trilha Construtor, só as atividades Construtor, na ordem da biblioteca.
    expect(step(banded.id)?.library?.activities.map((activity) => activity.id)).toEqual([
      firstActivity,
      extra[0]?.id ?? '',
    ])
    expect(step(banded.id)?.ageBand).toBe('construtor')
    expect(step(banded.id)?.trailBadge).toBe('rocket')
    expect(step(free.id)?.trailBadge).toBe('rocket')
    // Na trilha livre, todas as que estão no ar.
    expect(step(free.id)?.library?.activities).toHaveLength(3)
    const onlyFree = await reader.published('kids', { band: null })
    expect(onlyFree.some((track) => track.id === free.id)).toBe(true)
    expect(onlyFree.some((track) => track.id === banded.id)).toBe(false)
    expect(await reader.published('kids', { band: 'faisca', trackId: banded.id })).toEqual([])
    for (const band of ['construtor', 'realizador'] as const) {
      const selected = await reader.published('kids', { band, trackId: banded.id })
      expect(selected).toEqual(published.filter((track) => track.id === banded.id))
    }
    expect((await reader.byIds([banded.id], 'kids', 'construtor'))[0]?.items).toEqual([])
    expect(await reader.byIds([banded.id], 'kids', 'inventor')).toEqual([])
    // O adulto não vê a etapa biblioteca.
    expect((await reader.byIds([free.id], 'adult'))[0]?.items ?? []).toEqual([])

    // Depois: a biblioteca e as atividades dela saem da lista "fora de trilha".
    const after = await tracks.activitiesWithoutTrack(200)
    expect(after.some((item) => item.libraryId === libraryId)).toBe(false)
    expect((await tracks.itemsWithoutTrack(500)).some((item) => item.id === firstActivity)).toBe(
      false,
    )
  })
  test('Marco B (B5): as unidades gravadas com id estável, os itens nelas e as leituras', async () => {
    const tracks = new DrizzleBandTrackRepository(h.db)
    const reader = new DrizzleLearnerTrackReader(h.db)
    const u1 = randomUUID()
    const u2 = randomUUID()
    const record = {
      name: 'Trilha com unidades',
      objective: 'Conferir as unidades e o baú da unidade.',
      areaSlug: null,
      ageBand: null,
      nextTrackId: null,
      goals: [],
      items: [{ kind: 'library' as const, id: libraryId, challenge: false, unit: u2 }],
      status: 'published' as const,
      featured: false,
      archived: false,
      units: [
        { id: u1, title: 'Primeiros passos', chest: null, summary: '  Mover o herói.  ' },
        { id: u2, title: 'Regras de jogo', chest: { xp: 120, coins: 70 }, summary: '   ' },
      ],
    }
    const created = await tracks.create('kids', record, randomUUID(), new Date())
    expect(created.units?.map((unit) => [unit.id, unit.position, unit.chest])).toEqual([
      [u1, 0, null],
      [u2, 1, { xp: 120, coins: 70 }],
    ])
    expect(created.items[0]?.unitId).toBe(u2)
    // Marco B (B6): o resumo gravado sem espaços; vazio vira nulo; sem animação = nulo.
    expect(created.units?.map((unit) => [unit.summary, unit.animation])).toEqual([
      ['Mover o herói.', null],
      [null, null],
    ])
    const [published] = await reader.byIds([created.id], 'kids')
    expect(published?.units?.map((unit) => unit.title)).toEqual([
      'Primeiros passos',
      'Regras de jogo',
    ])
    expect(published?.items[0]?.unitId).toBe(u2)
    // Reordenar e tirar uma unidade guarda o id da que fica (a chave do baú aberto).
    const updated = await tracks.update(
      created.id,
      1,
      { ...record, units: [{ id: u2, title: 'Regras de jogo', chest: null }] },
      new Date(),
    )
    expect(updated?.units?.map((unit) => [unit.id, unit.position, unit.chest])).toEqual([
      [u2, 0, null],
    ])
    // A unidade de outra trilha não é tomada.
    const outra = await tracks
      .create(
        'kids',
        { ...record, name: 'Outra trilha', units: [{ id: u2, title: 'Roubada', chest: null }] },
        randomUUID(),
        new Date(),
      )
      .catch((error) => error)
    expect(outra).toBeInstanceOf(Error)
    const quem = randomUUID()
    expect([...(await reader.openedTrackChests(quem, 'kids', [u2]))]).toEqual([])
    expect((await reader.courseUnitChests(quem, 'kids', [randomUUID()])).size).toBe(0)
  })

  test('Explorador só troca a edição quando a expedição está completa, antes da primeira página e na trilha', async () => {
    const trail = FAISCA_TRAILS.find((t) => t.perfil === 'explorador' && t.level === 'basico')
    if (!trail) throw new Error('Trilha ausente')
    const lib = await h.libraryRepo.createLibrary(h.author, {
      requestId: randomUUID(),
      slug: 'matematica-explorador-basico',
      title: 'Matemática · Explorador · Básico',
      description: 'Biblioteca de teste',
      curriculumFramework: 'BNCC',
    })
    const { revision } = await h.authoring.publishApproved(lib)
    const kid = h.child()
    await h.libraryRepo.changeLibraryState(h.author, {
      requestId: randomUUID(),
      libraryId: lib.id,
      expectedVersion: lib.version,
      action: 'publish',
    })
    await h.grantLibrary(lib.id, kid.profileId)
    const path = `/members/activity-libraries/${lib.id}/activities`
    // As 32 paradas do Explorador atravessam a primeira página de 20.
    // A troca de edição precisa valer para todas, inclusive no limite entre páginas.
    const acervo = async () => {
      const items: ActivityCataloguePage['items'] = []
      let cursor: ActivityCatalogueCursor | null = null
      const maxPages = Math.ceil((trail.stops.length + 3) / ACTIVITY_CATALOGUE_PAGE_LIMIT)
      for (let i = 0; i < maxPages; i++) {
        const query = cursor ? `?after=${encodeURIComponent(JSON.stringify(cursor))}` : ''
        const page: ActivityCataloguePage = ActivityCataloguePageSchema.parse(
          (await h.call(h.studentHeaders(kid), 'GET', path + query)).body,
        )
        items.push(...page.items)
        if (!page.hasMore) return items
        cursor = page.nextCursor
      }
      throw new Error('A expedição contém mais páginas que o catálogo previsto.')
    }
    const content = await h.authoring.content()
    const labs = ['Um jardim na malha', 'O tempo da semana', 'O lanche da turma'].map(
      (nome, i) => `Laboratório ${i + 1} · ${nome}`,
    )
    for (const title of [...labs, 'Laboratório 4 · Outra edição']) {
      await h.authoring.publishApproved(lib, { ...content, title })
    }
    for (const [i, stop] of trail.stops.entries()) {
      if (i === trail.stops.length - 1)
        expect((await acervo()).some((item) => item.revisionId === revision.id)).toBe(true)
      await h.authoring.publishApproved(lib, { ...content, title: stop.title })
    }
    const catalog = await acervo()
    expect(catalog.some((item) => item.revisionId === revision.id)).toBe(false)
    const titles = [...trail.stops.map((s) => s.title), ...labs].sort()
    expect(catalog.map((x) => x.title).sort()).toEqual(titles)
    const tracks = new DrizzleBandTrackRepository(h.db)
    const track = await tracks.create(
      'kids',
      {
        name: 'Expedição',
        objective: 'Resolver os jogos da expedição.',
        areaSlug: null,
        ageBand: null,
        nextTrackId: null,
        goals: [],
        items: [{ kind: 'library', id: lib.id, challenge: false }],
        status: 'published',
        featured: false,
        archived: false,
      },
      randomUUID(),
      new Date(),
    )
    const [read] = await new DrizzleLearnerTrackReader(h.db).byIds([track.id], 'kids')
    expect(read?.items[0]?.library?.activities.map((x) => x.title).sort()).toEqual(titles)
  }, 60000)
})
