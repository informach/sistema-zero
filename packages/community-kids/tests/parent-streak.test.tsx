import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import type { GamificationDelta } from '../src/lib/types'
import { naFaixa } from './support/plataforma'

// Famílias e Escolas, lote 3: a sequência sem compra nem aviso de perda, a tela da criança com a
// sequência escondida pelos pais e o aviso, para a criança, de que os responsáveis acompanham. A
// chave dos pais (aba Limites) mudou para o Família (`packages/familia/tests/parent-streak.test.tsx`).

// O cartão do protetor usa `useRouter`. Mesma receita dos outros mocks do pacote: espalhe o módulo
// inteiro e não restaure no fim (o bun:test não isola mocks de módulo por arquivo).
const nav = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({ refresh: () => {}, push: () => {} }),
}))
const { LessonCelebration } = await import('../src/components/kids/lesson-celebration')
const { AcabouDeGanhar } = await import('../src/components/kids/espaco/conquistas')
const { DiasSeguidos } = await import('../src/components/kids/espaco/dias')

afterEach(() => {
  cleanup()
})

describe('a sequência escondida pelos pais', () => {
  test('a comemoração da aula não mostra os dias seguidos', () => {
    const delta: GamificationDelta = {
      xpAwarded: 10,
      totalXp: 130,
      streak: { current: 5, best: 9, extended: true },
      badgesUnlocked: [],
      unitCompleted: false,
    }
    const progress = { completedLessons: 1, totalLessons: 4, percent: 25, lastCompletedAt: null }
    const props = {
      progressBefore: progress,
      progressAfter: progress,
      publicationPending: false,
      gamification: delta,
      nextHref: null,
      courseHref: '/cursos/jogo',
      onClose: () => {},
    }
    const { container, unmount } = render(<LessonCelebration {...props} />)
    expect(container.textContent).toContain('5 dias')
    unmount()
    const hidden = render(<LessonCelebration {...props} streakHidden />)
    expect(hidden.container.textContent).toContain('+10 XP')
    expect(hidden.container.textContent?.includes('5 dias')).toBe(false)
  })

  test('a comemoração não anuncia conquista de dias seguidos com a sequência escondida', () => {
    const delta: GamificationDelta = {
      xpAwarded: 10,
      totalXp: 130,
      streak: { current: 7, best: 7, extended: true },
      badgesUnlocked: [
        { slug: 'streak-7', unlockedAt: '2026-11-28T12:00:00.000Z' },
        { slug: 'first-lesson', unlockedAt: '2026-11-28T12:00:00.000Z' },
      ],
      unitCompleted: false,
    }
    const progress = { completedLessons: 1, totalLessons: 4, percent: 25, lastCompletedAt: null }
    const props = {
      progressBefore: progress,
      progressAfter: progress,
      publicationPending: false,
      gamification: delta,
      nextHref: null,
      courseHref: '/cursos/jogo',
      onClose: () => {},
    }
    const visible = render(<LessonCelebration {...props} />)
    expect(visible.container.textContent).toContain('Semana em chamas')
    visible.unmount()
    const hidden = render(<LessonCelebration {...props} streakHidden />)
    expect(hidden.container.textContent?.includes('Semana em chamas')).toBe(false)
  })

  test('"Acabou de ganhar" tira as conquistas de dias seguidos', () => {
    const medalhas = [
      { slug: 'streak-7', unlockedAt: '2026-11-20T12:00:00.000Z' },
      { slug: 'first-lesson', unlockedAt: '2026-11-20T12:00:00.000Z' },
    ]
    const { container } = render(<AcabouDeGanhar medalhas={medalhas} comDias={false} />, {
      wrapper: naFaixa('construtor'),
    })
    expect(container.textContent?.includes('Semana em chamas')).toBe(false)
    expect(container.textContent).toContain('Primeiro passo')
  })
})

describe('os dias seguidos sem compra nem culpa', () => {
  test('o protetor chega de presente: nada à venda e nenhuma frase de perda', () => {
    const { container } = render(
      <DiasSeguidos
        fogo={{
          atual: 4,
          recorde: 9,
          semana: [true, true, false, false, false, false, false],
          protetores: 1,
          deFerias: false,
          feriasAte: null,
        }}
        somenteLeitura={false}
      />,
      { wrapper: naFaixa('construtor') },
    )
    expect(screen.queryByRole('button', { name: /Comprar/ }) === null).toBe(true)
    expect(container.textContent).not.toMatch(/moedas|perde|perdeu/)
    expect(container.textContent).toContain('Todo mês chega um de presente.')
    expect(container.textContent).toContain('Você tem 1')
  })
})
