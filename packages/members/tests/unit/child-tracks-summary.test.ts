import { describe, expect, test } from 'bun:test'
import type { LearnerTrackItemView, LearnerTracksView } from '@sistemazero/core/band-tracks'
import { childTracksSummary } from '../../src/application/guardians/get-guardian-dashboard.service'

const item = (id: string, title: string, done: boolean): LearnerTrackItemView => ({
  kind: 'course',
  id,
  slug: id,
  title,
  subtitle: null,
  coverImageUrl: null,
  ageBand: 'explorador',
  done,
  lessons: { done: done ? 3 : 0, total: 3 },
  activity: null,
})

describe('o que o responsável vê das trilhas do filho (U2)', () => {
  test('cada trilha da faixa com o feito e o próximo item; a trilha desafio em números', () => {
    const view: LearnerTracksView = {
      band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
      official: [
        {
          id: 't1',
          name: 'Criação de Jogos · Explorador',
          objective: '',
          areaSlug: 'criacao-de-jogos',
          ageBand: 'explorador',
          goals: [],
          items: [item('a', 'A Ilha', true), item('b', 'A Chave do Farol', false)],
          done: 1,
          total: 2,
        },
      ],
      challenges: {
        band: 'construtor',
        items: [
          {
            ...item('c', 'Nave', true),
            trackId: 't2',
            trackName: 'Criação de Jogos · Construtor',
            trackAreaSlug: 'criacao-de-jogos',
          },
        ],
      },
      free: [],
      allAges: [],
      review: [],
    }
    expect(childTracksSummary(view)).toEqual({
      band: view.band,
      tracks: [
        {
          id: 't1',
          name: 'Criação de Jogos · Explorador',
          areaSlug: 'criacao-de-jogos',
          ageBand: 'explorador',
          done: 1,
          total: 2,
          next: 'A Chave do Farol',
        },
      ],
      challenges: { band: 'construtor', done: 1, total: 1 },
    })
  })
})
