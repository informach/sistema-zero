import { afterEach, describe, expect, mock, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { GamificationDelta, GamificationMeView } from '../src/lib/types'

// Famílias e Escolas, lote 3: a sequência sem compra nem aviso de perda, a chave dos pais que a
// esconde e o aviso, para a criança, de que os responsáveis acompanham.

// O cartão do protetor usa `useRouter`. Mesma receita dos outros mocks do pacote: espalhe o módulo
// inteiro e não restaure no fim (o bun:test não isola mocks de módulo por arquivo).
const nav = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({ refresh: () => {}, push: () => {} }),
}))
const { ChildLimits } = await import('../src/app/pais/_components/child-limits')
const { StreakProtection } = await import('../src/components/kids/streak-protection')
const { StreakWidget } = await import('../src/components/kids/streak-widget')
const { LessonCelebration } = await import('../src/components/kids/lesson-celebration')
const { FamilyWatchNotice } = await import('../src/components/kids/family-watch-notice')
const { BadgeShowcase } = await import('../src/components/kids/badge-showcase')

const originalFetch = globalThis.fetch
const PERFIL = '11111111-1111-4111-8111-111111111111'

afterEach(() => {
  globalThis.fetch = originalFetch
  cleanup()
})

function gamification(streakOn?: boolean): GamificationMeView {
  return {
    xp: 120,
    streak: { current: 4, best: 9, activeToday: true },
    badges: [],
    level: null,
    coins: { balance: 30 },
    ...(streakOn === undefined
      ? {}
      : { parentControls: { ...DEFAULT_PARENT_CONTROLS, streak: streakOn } }),
  } as GamificationMeView
}

describe('aba Limites: dias seguidos', () => {
  test('a chave da sequência grava { streak: false } e a página diz que a criança sabe', async () => {
    const calls: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ url: String(input), init })
        return init?.method === 'PUT'
          ? Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, streak: false } })
          : Response.json({ controls: DEFAULT_PARENT_CONTROLS })
      }),
      { preconnect: originalFetch.preconnect },
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const chave = await screen.findByRole('switch', {
      name: /Mostrar a sequência de dias para Gabriel/,
    })
    expect((chave as HTMLInputElement).checked).toBe(true)
    expect(document.body.textContent).toContain('Falhar um dia não tira nada')
    expect(document.body.textContent).toContain('Gabriel sabe que você acompanha')
    fireEvent.click(chave)
    await waitFor(() => expect(calls.some((call) => call.init?.method === 'PUT')).toBe(true))
    const put = calls.find((call) => call.init?.method === 'PUT')
    expect(JSON.parse(String(put?.init?.body))).toEqual({ streak: false })
    await waitFor(() => expect((chave as HTMLInputElement).checked === false).toBe(true))
  })

  test('enquanto uma chave grava, a outra espera (a tela nunca mostra o que não foi salvo)', async () => {
    let soltar: (() => void) | undefined
    globalThis.fetch = Object.assign(
      mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method !== 'PUT') return Response.json({ controls: DEFAULT_PARENT_CONTROLS })
        await new Promise<void>((resolve) => {
          soltar = resolve
        })
        return Response.json({ controls: { ...DEFAULT_PARENT_CONTROLS, aiChat: false } })
      }),
      { preconnect: originalFetch.preconnect },
    )
    render(<ChildLimits profileId={PERFIL} name="Gabriel" />)
    const zappy = await screen.findByRole('switch', { name: /conversar com o Zappy/ })
    const sequencia = screen.getByRole('switch', { name: /sequência de dias/ })
    fireEvent.click(zappy)
    await waitFor(() => expect((sequencia as HTMLInputElement).disabled).toBe(true))
    soltar?.()
    await waitFor(() => expect((sequencia as HTMLInputElement).disabled).toBe(false))
    expect((sequencia as HTMLInputElement).checked).toBe(true)
  })
})

describe('a sequência escondida pelos pais', () => {
  test('o menu tira o fogo e fica com o XP e as moedas', () => {
    const { container } = render(<StreakWidget gamification={gamification(false)} />)
    const group = screen.getByRole('group')
    expect(group.getAttribute('aria-label')).not.toContain('Sequência')
    expect(group.getAttribute('aria-label')).toContain('120 pontos de experiência')
    expect(container.textContent).toContain('120 XP')
    expect(container.textContent?.includes('4')).toBe(false)
  })

  test('sem a chave (members antigo) ou com ela ligada, o fogo continua', () => {
    for (const streakOn of [undefined, true]) {
      render(<StreakWidget gamification={gamification(streakOn)} />)
      expect(screen.getByRole('group').getAttribute('aria-label')).toContain('Sequência de 4 dias')
      cleanup()
    }
  })

  test('o menu do celular também tira o fogo, e o XP fica no lugar dele em qualquer largura', () => {
    const { container } = render(<StreakWidget gamification={gamification(false)} compact />)
    expect(screen.getByRole('group').getAttribute('aria-label')).not.toContain('Sequência')
    const xp = Array.from(container.querySelectorAll('span')).find((s) => s.textContent === '120')
    expect(xp?.className.includes('hidden')).toBe(false)
  })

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

  test('a vitrine de conquistas tira as de dias seguidos e o recorde', () => {
    const gam = {
      ...gamification(false),
      badges: [
        { slug: 'streak-7', unlockedAt: '2026-11-20T12:00:00.000Z' },
        { slug: 'first-lesson', unlockedAt: '2026-11-20T12:00:00.000Z' },
      ],
    } as GamificationMeView
    const { container } = render(<BadgeShowcase gamification={gam} />)
    expect(container.textContent?.includes('Semana em chamas')).toBe(false)
    expect(container.textContent?.includes('Recorde')).toBe(false)
    expect(container.textContent).toContain('120 XP')
  })
})

describe('proteção da sequência sem compra', () => {
  test('o cartão não vende protetor e diz que faltar não tira o que foi ganho', () => {
    const { container } = render(
      <StreakProtection freezesAvailable={1} onVacation={false} vacationUntil={null} />,
    )
    expect(screen.queryByRole('button', { name: /Comprar/ }) === null).toBe(true)
    expect(container.textContent?.includes('moedas')).toBe(false)
    expect(container.textContent).toContain('nada do que você ganhou sai')
    expect(container.textContent).toContain('1 protetor')
  })
})

describe('aviso de que os responsáveis acompanham', () => {
  test('diz à criança quem acompanha e para quê', () => {
    render(<FamilyWatchNotice />)
    expect(screen.getByRole('heading', { name: 'Seus responsáveis acompanham' })).toBeTruthy()
    expect(document.body.textContent).toContain(
      'Eles veem o que você faz aqui e quanto tempo você usa.',
    )
  })
})
