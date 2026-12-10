import { describe, expect, test } from 'bun:test'
import type { ActivityAttemptCard } from '@sistemazero/core/activity-attempts'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { homeModel } from '../src/lib/home-model'
import { emptyHome, homeCourse, homeCreation } from './fixtures/home-data'

const attempt = (state: ActivityAttemptCard['state']): ActivityAttemptCard => ({
  attemptId: '11111111-1111-4111-8111-111111111111',
  activityId: '22222222-2222-4222-8222-222222222222',
  libraryId: '33333333-3333-4333-8333-333333333333',
  activityTitle: 'Meu caminho',
  sharedSessionId: null,
  updatedAt: '2026-12-10T12:00:00Z',
  state,
})

describe('o Início considera aprendizagem e criação em separado', () => {
  test('sem histórico confirmado oferece uma ação real para começar', () => {
    const result = homeModel(emptyHome())
    expect(result.state).toBe('start')
    expect(result.primary?.href).toBe('/pinta')
  })
  test('um curso disponível ainda não é um curso iniciado', () => {
    const result = homeModel({ ...emptyHome(), courses: [homeCourse()] })
    expect(result.state).toBe('start')
    expect(result.primary?.href).toBe('/cursos/meu-jogo?de=inicio')
  })
  test('aula aberta e sem conclusão já permite retomar', () => {
    const result = homeModel({ ...emptyHome(), courses: [homeCourse(0, 'aula-aberta')] })
    expect(result.state).toBe('resume')
    expect(result.primary?.href).toBe('/cursos/meu-jogo/aulas/aula-aberta')
  })
  test('atividade pausada é retomada mesmo sem cursos', () => {
    const result = homeModel({ ...emptyHome(), attempts: [attempt('paused')] })
    expect(result.state).toBe('resume')
    expect(result.primary?.title).toBe('Meu caminho')
    expect(result.primary?.href).toContain('/bibliotecas/tentativa/')
  })
  test('criação livre existe sem curso e sem atividade', () => {
    const result = homeModel({
      ...emptyHome(),
      creations: [{ items: [homeCreation], complete: true }],
    })
    expect(result.state).toBe('resume')
    expect(result.primary?.href).toBe(homeCreation.href)
  })
  test('falha parcial conserva a ação conhecida e informa a lacuna', () => {
    const result = homeModel({ ...emptyHome(), courses: null, attempts: [attempt('paused')] })
    expect(result.state).toBe('resume')
    expect(result.hasReadFailure).toBe(true)
    expect(result.primary?.title).toBe('Meu caminho')
  })
  test('falha ou página só de lápides com cursor não comprovam primeira experiência', () => {
    expect(homeModel({ ...emptyHome(), attempts: null }).state).toBe('unavailable')
    expect(homeModel({ ...emptyHome(), creations: [{ items: [], complete: false }] }).state).toBe(
      'unavailable',
    )
  })
  test('conclusão oferece outra proposta sem transformar publicar em requisito', () => {
    const result = homeModel({ ...emptyHome(), courses: [homeCourse(3)] })
    expect(result.state).toBe('review')
    expect(result.primary?.href).toBe('/pinta')
    expect(result.alternatives.some((action) => action.href.includes('/cursos/meu-jogo'))).toBe(
      true,
    )
  })
  test('escolher criação livre preserva o curso como alternativa', () => {
    const sources = {
      ...emptyHome(),
      courses: [homeCourse(1, 'aula')],
      creations: [{ items: [homeCreation], complete: true }],
    }
    expect(homeModel(sources).primary?.kind).toBe('course')
    const explore = homeModel(sources, 'explore')
    expect(explore.primary?.kind).toBe('creation')
    expect(explore.alternatives.some((action) => action.kind === 'course')).toBe(true)
  })
  test('proposta inicial respeita a trilha curricular recebida', () => {
    const tracks: LearnerTracksView = {
      band: { band: 'inventor', source: 'class', stale: false, classEndsOn: null },
      official: [
        {
          id: 'trilha',
          name: 'Minha trilha',
          objective: 'Objetivo',
          areaSlug: 'criacao-de-jogos',
          ageBand: 'inventor',
          goals: [],
          done: 0,
          total: 1,
          items: [
            {
              id: 'curso',
              slug: 'curso-da-turma',
              title: 'Curso da turma',
              subtitle: null,
              coverImageUrl: null,
              kind: 'course',
              ageBand: 'inventor',
              done: false,
              lessons: { done: 0, total: 3 },
              activity: null,
            },
          ],
        },
      ],
      free: [],
      review: [],
      allAges: [],
      challenges: null,
    }
    const result = homeModel({ ...emptyHome(), tracks })
    expect(result.primary?.href).toContain('/cursos/curso-da-turma')
    expect(result.primary?.href).toContain('de=')
    expect(tracks.band.band).toBe('inventor')
  })
})

for (const state of ['abandoned', 'blocked_by_policy', 'closed_pending_validation'] as const) {
  test(`histórico ${state} não vira primeira visita nem conclusão`, () => {
    const result = homeModel({ ...emptyHome(), attempts: [attempt(state)] })
    expect(result.state).toBe('return')
    expect(result.primary?.href).toBe('/pinta')
    expect(result.alternatives.some((action) => action.kind === 'activity')).toBe(true)
  })
}
