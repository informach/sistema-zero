import { afterEach, describe, expect, test } from 'bun:test'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { cleanup, render, screen } from '@testing-library/react'
import { BadgeShowcase } from '../src/components/kids/badge-showcase'
import { BADGE_INFO, badgeTone } from '../src/components/kids/badges'
import { bandSteps, MyBands } from '../src/components/kids/my-bands'
import { completedTracks } from '../src/lib/band-tracks'
import type { GamificationMeView } from '../src/lib/types'

/**
 * As partes do Meu perfil (pranchas Kids-Perfil e GK-Perfil das propostas de 06/12/2026). O que se
 * prova aqui é o que o desenho promete à criança: em que faixa ela está, o que já fez nas
 * anteriores, o que já fez da próxima, e quais conquistas já são dela.
 */

afterEach(cleanup)

const conquistadas: Record<string, string> = {
  'first-lesson': '2026-10-02T12:00:00Z',
  'streak-7': '2026-10-07T12:00:00Z',
  'pensa-first-idea': '2026-10-02T14:00:00Z',
}

function gamificacao(): GamificationMeView {
  return {
    xp: 565,
    streak: { current: 10, best: 10, activeToday: true },
    badges: Object.keys(BADGE_INFO).map((slug) => ({
      slug,
      unlockedAt: conquistadas[slug] ?? null,
    })),
    level: null,
  }
}

function trilha(over: Partial<LearnerTrackView>): LearnerTrackView {
  return {
    id: 'trilha',
    name: 'Criação de Jogos · Faísca',
    objective: '',
    areaSlug: 'criacao-de-jogos',
    ageBand: 'faisca',
    goals: [],
    items: [],
    done: 0,
    total: 4,
    ...over,
  }
}

const VIEW: LearnerTracksView = {
  band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
  official: [
    trilha({
      id: 'jogos-e',
      name: 'Criação de Jogos · Explorador',
      ageBand: 'explorador',
      done: 2,
    }),
    trilha({ id: 'arte-e', name: 'Arte · Explorador', areaSlug: 'arte', ageBand: 'explorador' }),
  ],
  challenges: {
    band: 'construtor',
    items: [
      {
        kind: 'course',
        id: 'c1',
        slug: 'c1',
        title: 'Desafio',
        subtitle: null,
        coverImageUrl: null,
        ageBand: 'construtor',
        done: true,
        lessons: { done: 3, total: 3 },
        activity: null,
        trackId: 'jogos-c',
        trackName: 'Criação de Jogos · Construtor',
        trackAreaSlug: 'criacao-de-jogos',
      },
    ],
  },
  free: [],
  allAges: [],
  review: [
    trilha({ id: 'jogos-f', done: 4 }),
    trilha({ id: 'arte-f', name: 'Arte · Faísca', areaSlug: 'arte', done: 4 }),
    trilha({ id: 'mat-f', name: 'Matemática · Faísca', areaSlug: 'matematica', done: 1 }),
  ],
}

describe('Minhas faixas', () => {
  test('as anteriores com as trilhas completas, a de agora e a próxima com os desafios feitos', () => {
    expect(bandSteps(VIEW)).toEqual([
      { band: 'faisca', state: 'past', line: '2 trilhas completas' },
      { band: 'explorador', state: 'current', line: 'Você está aqui · 1 trilha começada' },
      { band: 'construtor', state: 'next', line: 'A próxima faixa · 1 desafio dela feito' },
    ])
  })

  test('a faixa anterior em que ela não fez nada fica de fora', () => {
    const steps = bandSteps({ ...VIEW, review: [] })
    expect(steps.map((step) => step.band)).toEqual(['explorador', 'construtor'])
  })

  test('sem faixa (sem data de nascimento), a parte some', () => {
    const { container } = render(
      <MyBands view={{ ...VIEW, band: { ...VIEW.band, band: null } }} catalog={null} />,
    )
    expect(container.textContent).toBe('')
  })

  test('a de agora é marcada como o passo atual', () => {
    render(<MyBands view={VIEW} catalog={null} />)
    const atual = screen.getByText('Explorador').closest('li')
    expect(atual?.getAttribute('aria-current')).toBe('step')
  })
})

describe('Minhas conquistas', () => {
  test('os selos das trilhas completas e as medalhas ganhas, com as duas próximas apagadas', () => {
    render(<BadgeShowcase gamification={gamificacao()} completedTracks={completedTracks(VIEW)} />)
    expect(screen.getByText('Selos de trilha')).toBeTruthy()
    expect(screen.getByText('Criação de Jogos · Faísca')).toBeTruthy()
    expect(screen.getByText('Arte · Faísca')).toBeTruthy()
    expect(screen.queryByText('Matemática · Faísca') === null).toBe(true)
    // Três medalhas ganhas e as duas próximas.
    expect(screen.getAllByText(/^Conquistada em/)).toHaveLength(3)
    expect(screen.getAllByText(/^Ainda não ganhou/)).toHaveLength(2)
  })

  test('sem trilha completa, sem a parte dos selos', () => {
    render(<BadgeShowcase gamification={gamificacao()} completedTracks={[]} />)
    expect(screen.queryByText('Selos de trilha') === null).toBe(true)
    expect(screen.getByText('Medalhas')).toBeTruthy()
  })

  test('a sequência escondida pelos pais tira as medalhas de dias seguidos', () => {
    render(
      <BadgeShowcase
        gamification={{
          ...gamificacao(),
          parentControls: { ...DEFAULT_PARENT_CONTROLS, streak: false },
        }}
        completedTracks={[]}
      />,
    )
    expect(screen.queryByText(BADGE_INFO['streak-7'].title) === null).toBe(true)
  })
})

describe('trilhas completas', () => {
  test('uma vez cada, pela régua da barra (feitos de total)', () => {
    expect(completedTracks(VIEW).map((track) => track.id)).toEqual(['jogos-f', 'arte-f'])
    expect(completedTracks({ ...VIEW, free: [VIEW.review[0] as LearnerTrackView] })).toHaveLength(2)
  })
})

describe('badgeTone', () => {
  test('toda conquista do catálogo ganha um ladrilho com fundo e tinta', () => {
    for (const slug of Object.keys(BADGE_INFO)) {
      const tom = badgeTone(slug)
      expect(tom.fundo).toMatch(/^var\(--/)
      expect(tom.tinta).toMatch(/^var\(--/)
    }
  })

  test('a família decide a cor: fogo, nota e aula não se confundem', () => {
    expect(badgeTone('streak-7')).not.toEqual(badgeTone('quiz-perfect'))
    expect(badgeTone('quiz-perfect')).not.toEqual(badgeTone('first-lesson'))
    expect(badgeTone('streak-7')).toEqual(badgeTone('streak-365'))
  })
})
