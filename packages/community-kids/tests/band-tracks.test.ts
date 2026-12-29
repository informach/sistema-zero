import { describe, expect, test } from 'bun:test'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type {
  LearnerTrackItemView,
  LearnerTracksView,
  LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import {
  alsoIn,
  areaName,
  bandName,
  challengeGroups,
  itemHref,
  itemStatus,
  libraryActivityHref,
  mainTrack,
  nextItem,
  trackAction,
  trackProgressLine,
} from '../src/lib/band-tracks'
import { fromTrack } from '../src/lib/course-return'

/** Trilhas por faixa (U1): como as telas do Kids mostram as trilhas. */

const TRACK = '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3'

const curso = (id: string, done: boolean, lessons: { done: number; total: number }) =>
  ({
    kind: 'course',
    id,
    slug: id,
    title: `Curso ${id}`,
    subtitle: null,
    coverImageUrl: null,
    ageBand: 'explorador',
    done,
    lessons,
    activity: null,
  }) satisfies LearnerTrackItemView

const atividade = (id: string, done: boolean) =>
  ({
    kind: 'activity',
    id,
    slug: null,
    title: `Atividade ${id}`,
    subtitle: null,
    coverImageUrl: null,
    ageBand: 'explorador',
    done,
    lessons: null,
    activity: { libraryId: 'lib', revisionId: 'rev' },
  }) satisfies LearnerTrackItemView

const trilha = (
  id: string,
  areaSlug: string | null,
  items: LearnerTrackItemView[],
): LearnerTrackView => ({
  id,
  name: `Trilha ${id}`,
  objective: 'Objetivo',
  areaSlug,
  ageBand: 'explorador',
  goals: [],
  items,
  done: items.filter((item) => item.done).length,
  total: items.length,
})

const catalog: AgeBandsCatalog = {
  bands: [
    {
      band: 'explorador',
      displayName: 'Exploradores',
      ageLabel: '7 e 8 anos',
      minAge: 7,
      maxAge: 8,
      color: '#123456',
      phrase: 'Frase',
      suggestedGrades: [],
      guideCourseId: null,
      capabilities: ['studio', 'pinta', 'molda', 'pensa'],
    },
  ],
  areas: [
    {
      slug: 'criacao-de-jogos',
      name: 'Criação de Jogos',
      fromBand: 'faisca',
      toBand: 'realizador',
      audience: 'learners',
      sortOrder: 0,
      archived: false,
    },
  ],
}

describe('trilhas no Kids', () => {
  test('o nome da faixa e da área vêm da autoria; sem a leitura, o nome padrão', () => {
    expect(bandName('explorador', catalog)).toBe('Exploradores')
    expect(bandName('faisca', catalog)).toBe('Faísca')
    expect(bandName('explorador', null)).toBe('Explorador')
    expect(areaName('criacao-de-jogos', catalog)).toBe('Criação de Jogos')
    expect(areaName(null, catalog)).toBeNull()
  })

  test('cada item diz o que é, quanto falta e o que o botão faz', () => {
    expect(itemStatus(curso('a', true, { done: 3, total: 3 }))).toEqual({
      line: 'Curso · 3 aulas · você completou',
      action: 'Rever',
    })
    expect(itemStatus(curso('b', false, { done: 2, total: 4 }))).toEqual({
      line: 'Curso · 2 de 4 aulas',
      action: 'Continuar',
    })
    expect(itemStatus(curso('c', false, { done: 0, total: 1 }))).toEqual({
      line: 'Curso · 1 aula',
      action: 'Começar',
    })
    expect(itemStatus(atividade('d', true))).toEqual({
      line: 'Atividade · você já fez',
      action: 'Fazer de novo',
    })
  })

  test('o link do curso volta para a trilha; a atividade abre pela biblioteca', () => {
    expect(itemHref(curso('a', false, { done: 0, total: 1 }), fromTrack(TRACK))).toBe(
      `/cursos/a?de=trilha-${TRACK}`,
    )
    expect(itemHref(curso('a', false, { done: 0, total: 1 }))).toBe('/cursos/a')
    expect(itemHref(atividade('d', false))).toBe(
      '/bibliotecas/atividade/d?revisao=rev&biblioteca=lib',
    )
    expect(itemHref(atividade('d', false), fromTrack(TRACK))).toBe(
      `/bibliotecas/atividade/d?revisao=rev&biblioteca=lib&de=trilha-${TRACK}`,
    )
    expect(itemHref(atividade('d', false), 'https://fora.test')).toBe(
      '/bibliotecas/atividade/d?revisao=rev&biblioteca=lib',
    )
    expect(itemHref({ ...atividade('d', false), activity: null })).toBeNull()
  })

  test('o progresso e o próximo passo da trilha', () => {
    const t = trilha('t', 'criacao-de-jogos', [
      curso('a', true, { done: 1, total: 1 }),
      curso('b', false, { done: 1, total: 2 }),
      atividade('c', false),
    ])
    expect(nextItem(t)?.id).toBe('b')
    expect(trackProgressLine(t)).toBe('1 de 3 · agora: Curso b')
    expect(trackAction(t)).toBe('Continuar')
    expect(trackAction(trilha('n', null, [atividade('x', false)]))).toBe('Começar')
    expect(trackAction(trilha('f', null, [atividade('x', true)]))).toBe('Rever')
    expect(trackProgressLine(trilha('f', null, [atividade('x', true)]))).toBe('1 de 1')
  })

  test('a trilha principal é a de Criação de Jogos; os desafios por trilha de origem', () => {
    const jogos = trilha('jogos', 'criacao-de-jogos', [curso('a', false, { done: 0, total: 1 })])
    const mat = trilha('mat', 'matematica', [atividade('m', false)])
    const view: LearnerTracksView = {
      band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
      official: [mat, jogos],
      challenges: {
        band: 'construtor',
        items: [
          {
            ...curso('x', false, { done: 0, total: 2 }),
            trackId: 'cj',
            trackName: 'CJ',
            trackAreaSlug: 'criacao-de-jogos',
          },
          {
            ...curso('y', false, { done: 0, total: 2 }),
            trackId: 'cj',
            trackName: 'CJ',
            trackAreaSlug: 'criacao-de-jogos',
          },
          { ...atividade('z', false), trackId: 'mt', trackName: 'MT', trackAreaSlug: 'matematica' },
        ],
      },
      free: [trilha('livre', null, [curso('a', false, { done: 0, total: 1 })])],
      allAges: [],
      review: [],
    }
    expect(mainTrack(view)?.id).toBe('jogos')
    expect(
      challengeGroups(view).map((group) => [group.trackId, group.areaSlug, group.items.length]),
    ).toEqual([
      ['cj', 'criacao-de-jogos', 2],
      ['mt', 'matematica', 1],
    ])
    // O curso "a" também está na trilha livre.
    expect(alsoIn(view, curso('a', false, { done: 0, total: 1 }), 'jogos')).toEqual([
      'Trilha livre',
    ])
  })
})

describe('a etapa biblioteca inteira (Marco B)', () => {
  const LIB = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d'
  const A1 = '11111111-1111-4111-8111-111111111111'
  const A2 = '22222222-2222-4222-8222-222222222222'
  const A3 = '33333333-3333-4333-8333-333333333333'
  const biblioteca = (feitas: number) =>
    ({
      kind: 'library',
      id: LIB,
      slug: null,
      title: 'Regras de jogo',
      subtitle: null,
      coverImageUrl: null,
      ageBand: 'construtor',
      done: feitas === 3,
      lessons: null,
      activity: null,
      library: {
        libraryId: LIB,
        activities: [A1, A2, A3].map((id, index) => ({
          id,
          title: `Atividade ${index + 1}`,
          revisionId: id,
          done: index < feitas,
        })),
        done: feitas,
        total: 3,
      },
    }) satisfies LearnerTrackItemView

  test('a etapa abre a lista dentro da trilha; sem a trilha de origem, não abre', () => {
    expect(itemHref(biblioteca(0), fromTrack(TRACK))).toBe(`/trilhas/${TRACK}/biblioteca/${LIB}`)
    expect(itemHref(biblioteca(0))).toBeNull()
    expect(itemHref({ ...biblioteca(0), trackId: TRACK } as LearnerTrackItemView, 'desafio')).toBe(
      `/trilhas/${TRACK}/biblioteca/${LIB}`,
    )
  })

  test('uma única atividade vai direto à ficha, com a revisão publicada e a volta para a trilha', () => {
    const item = biblioteca(0)
    item.library.activities = [{ id: A1, revisionId: A2, title: 'Desafio', done: false }]
    // Uma lista parcial não é prova de atividade única.
    expect(itemHref(item, fromTrack(TRACK))).toBe(`/trilhas/${TRACK}/biblioteca/${LIB}`)
    item.library.total = 1
    expect(itemHref(item, fromTrack(TRACK))).toBe(
      `/bibliotecas/atividade/${A1}?revisao=${A2}&biblioteca=${LIB}&de=trilha-${TRACK}`,
    )
    expect(itemHref(item)).toBeNull()
    item.library.libraryId = A3
    expect(itemHref(item, fromTrack(TRACK))).toBe(`/trilhas/${TRACK}/biblioteca/${LIB}`)
  })

  test('a linha "12 atividades · 3 feitas" e o botão', () => {
    expect(itemStatus(biblioteca(0))).toEqual({
      line: 'Biblioteca · 3 atividades',
      action: 'Começar',
    })
    expect(itemStatus(biblioteca(1))).toEqual({
      line: 'Biblioteca · 3 atividades · 1 feita',
      action: 'Continuar',
    })
    expect(itemStatus(biblioteca(3)).action).toBe('Rever')
  })

  test('cada atividade abre voltando para a trilha', () => {
    expect(libraryActivityHref(TRACK, LIB, { id: A2, revisionId: 'r2' })).toBe(
      `/bibliotecas/atividade/${A2}?revisao=r2&biblioteca=${LIB}&de=trilha-${TRACK}`,
    )
  })
})
