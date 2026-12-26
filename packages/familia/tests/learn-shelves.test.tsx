import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { SaveCourseButton } from '../src/components/familia/learn/save-course-button'
import { courseKicker, PARENTS_COURSE_KICKER } from '../src/lib/course-levels'
import {
  bandTrackCards,
  continueWatching,
  type LearnCourse,
  learnCoursesOf,
  nextTrackCourse,
  readLearnTab,
  savedShelf,
  shelfCourseState,
  trackItemsNoun,
  withParentCourses,
} from '../src/lib/learn-shelves'

/**
 * O Aprender em prateleiras (proposta Família 1.8): o que entra em "Continue assistindo" e em
 * "Minha lista", o estado de cada cartão e o botão que guarda o curso (privado; nada de acesso).
 */
let seq = 0
function course(overrides: Partial<LearnCourse> = {}): LearnCourse {
  seq += 1
  return {
    courseId: `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
    courseSlug: `curso-${seq}`,
    title: `Curso ${seq}`,
    subtitle: null,
    coverImageUrl: null,
    hasAccess: true,
    salesPageUrl: null,
    progress: null,
    ...overrides,
  }
}
const progress = (completedLessons: number, totalLessons = 4) => ({
  completedLessons,
  totalLessons,
  percent: Math.round((completedLessons / totalLessons) * 100),
})

describe('as trilhas do adulto (trilhas por faixa, U2)', () => {
  const trilha = (id: string, total: number, done = 0) => ({
    id,
    name: `Trilha ${id}`,
    objective: 'Um passo possível na rotina da família.',
    areaSlug: 'criacao-de-jogos',
    ageBand: 'realizador' as const,
    goals: [],
    items: [],
    done,
    total,
  })
  test('as da faixa Realizador e as livres, uma vez cada, sem a trilha vazia', () => {
    const cards = bandTrackCards({
      band: { band: 'realizador', source: 'adult', classEndsOn: null, stale: false },
      official: [trilha('t1', 14, 2), trilha('t2', 0)],
      free: [trilha('t3', 5), trilha('t1', 14, 2)],
      allAges: [],
      review: [],
      challenges: null,
    })
    expect(cards.map((card) => [card.id, card.done, card.total])).toEqual([
      ['t1', 2, 14],
      ['t3', 0, 5],
    ])
  })
  test('sem a leitura, nenhum cartão', () => {
    expect(bandTrackCards(null)).toEqual([])
  })
  test('os itens da trilha pelo que ela tem: cursos, atividades ou itens', () => {
    expect(trackItemsNoun(['course', 'course'], 2)).toBe('cursos')
    expect(trackItemsNoun(['activity'], 1)).toBe('atividade')
    expect(trackItemsNoun(['course', 'activity'], 3)).toBe('itens')
    expect(trackItemsNoun([], 0)).toBe('cursos')
  })
})

describe('o próximo curso do Início (lote FC1)', () => {
  const mine = (courseSlug: string, completedLessons: number, totalLessons = 4) => ({
    courseSlug,
    continueLessonId: null,
    progress: { completedLessons, totalLessons },
  })
  const view = (
    official: { slug: string; done: boolean; kind?: 'course' | 'activity' }[],
    free: { slug: string; done: boolean }[] = [],
  ) =>
    ({
      band: { band: 'realizador', source: 'adult', classEndsOn: null, stale: false },
      official: [{ id: 'o', items: official.map((item) => ({ kind: 'course', ...item })) }],
      free: [{ id: 'l', items: free.map((item) => ({ kind: 'course', ...item })) }],
      allAges: [],
      review: [],
      challenges: null,
    }) as unknown as Parameters<typeof nextTrackCourse>[0]
  test('segue a ordem das trilhas: o primeiro curso não feito que a pessoa tem', () => {
    const courses = [mine('andamento', 2), mine('b', 0), mine('livre', 0)]
    expect(
      nextTrackCourse(
        view([
          { slug: 'a', done: true },
          { slug: 'atividade', done: false, kind: 'activity' },
          { slug: 'sem-acesso', done: false },
          { slug: 'b', done: false },
        ]),
        courses,
      )?.courseSlug,
    ).toBe('b')
    expect(
      nextTrackCourse(view([{ slug: 'b', done: true }], [{ slug: 'livre', done: false }]), courses)
        ?.courseSlug,
    ).toBe('livre')
  })
  test('o avulso não fica atrás de uma trilha nova e não substitui uma aula em andamento', () => {
    const track = view([{ slug: 'trilha', done: false }])
    const bought = { ...mine('compra', 0), accessReason: 'direct-purchase' }
    expect(nextTrackCourse(track, [mine('trilha', 0), bought])).toBe(bought)
    expect(nextTrackCourse(track, [mine('trilha', 1), bought])?.courseSlug).toBe('trilha')
    const ongoing = { ...bought, ...mine('avulso', 1) }
    expect(nextTrackCourse(track, [mine('trilha', 0), bought, ongoing])).toBe(ongoing)
  })
  test('sem trilha, o continuar de sempre; concluído e vazio não são alvo', () => {
    const courses = [mine('feito', 4), mine('vazio', 0, 0), mine('novo', 0), mine('andamento', 1)]
    expect(nextTrackCourse(null, courses)?.courseSlug).toBe('andamento')
    expect(nextTrackCourse(view([{ slug: 'feito', done: false }]), courses)?.courseSlug).toBe(
      'andamento',
    )
    expect(nextTrackCourse(null, [mine('feito', 4), mine('novo', 0)])?.courseSlug).toBe('novo')
    expect(nextTrackCourse(null, [mine('feito', 4), mine('vazio', 0, 0)])).toBeNull()
  })
})

describe('as prateleiras', () => {
  test('aba desconhecida ou ausente é a de todas as trilhas', () => {
    expect(readLearnTab(null)).toBe('todas')
    expect(readLearnTab('qualquer')).toBe('todas')
    expect(readLearnTab('minha-lista')).toBe('minha-lista')
    // As abas 2D e 3D eram a escada da Jornada, que saiu.
    expect(readLearnTab('trilha-3d')).toBe('todas')
  })

  test('Continue assistindo: só o começado, não concluído e com acesso', () => {
    const started = course({ progress: progress(1) })
    const list = [
      course(),
      started,
      course({ progress: progress(4) }),
      course({
        progress: progress(2),
        milestones: { completed: true } as LearnCourse['milestones'],
      }),
      course({ progress: progress(2), hasAccess: false }),
    ]
    expect(continueWatching(list)).toEqual([started])
  })

  test('Minha lista segue a ordem da lista e omite o que o catálogo não mostra mais', () => {
    const a = course()
    const b = course()
    const gone = '99999999-0000-4000-8000-000000000000'
    expect(
      savedShelf([{ courseId: b.courseId }, { courseId: gone }, { courseId: a.courseId }], [a, b]),
    ).toEqual([b, a])
  })

  test('primeira aula acessada sem conclusão já permite continuar, sem inventar acesso ou conclusão', () => {
    const firstLesson = course({ progress: progress(0), continueLessonId: 'first-lesson' })
    const locked = course({
      progress: progress(0),
      continueLessonId: 'first-lesson',
      hasAccess: false,
    })
    expect(continueWatching([course({ progress: progress(0) }), firstLesson, locked])).toEqual([
      firstLesson,
    ])
    expect(shelfCourseState(firstLesson)).toBe('progress')
    expect(firstLesson.progress?.completedLessons).toBe(0)
  })

  test('estado do cartão: cadeado, concluído, em andamento, começar', () => {
    expect(shelfCourseState(course({ hasAccess: false }))).toBe('locked')
    expect(shelfCourseState(course({ progress: progress(4) }))).toBe('done')
    expect(shelfCourseState(course({ progress: progress(1) }))).toBe('progress')
    expect(shelfCourseState(course())).toBe('start')
  })
})

describe('os cursos para pais no Aprender (#32)', () => {
  test('progresso pertence ao ID do curso, mesmo que o slug seja reutilizado ou renomeado', () => {
    const original = course({ courseSlug: 'mesmo-slug' })
    const replacement = course({ courseSlug: original.courseSlug })
    const mine = [
      {
        courseId: original.courseId,
        courseSlug: original.courseSlug,
        progress: progress(2),
        continueLessonId: 'aula-original',
      },
    ]
    expect(learnCoursesOf([replacement], mine)[0]?.progress).toBeNull()
    expect(learnCoursesOf([{ ...original, courseSlug: 'renomeado' }], mine)[0]?.progress).toEqual(
      progress(2),
    )
    expect(learnCoursesOf([replacement], mine)[0]?.continueLessonId).toBeNull()
  })

  test('o progresso e a aula de continuar vêm de Meus cursos dos pais; a marca é forParents', () => {
    const guia = course({ courseSlug: 'vilao-em-aliado' })
    const [parent] = learnCoursesOf(
      [guia],
      [
        {
          courseId: guia.courseId,
          courseSlug: guia.courseSlug,
          progress: progress(1),
          continueLessonId: 'aula-2',
        },
      ],
      { forParents: true },
    )
    expect(parent?.forParents).toBe(true)
    expect(parent?.progress?.completedLessons).toBe(1)
    expect(parent?.continueLessonId).toBe('aula-2')
    const [adult] = learnCoursesOf([course()], [])
    expect(adult?.forParents).toBeUndefined()
    expect(adult?.progress).toBeNull()
  })

  test('entram depois da vitrine adulta, sem repetir curso', () => {
    const adulto = course()
    const pais = { ...course(), forParents: true }
    const repetido = { ...adulto, forParents: true }
    const all = withParentCourses([adulto, adulto], [pais, repetido, pais])
    expect(all.map((item) => item.courseId)).toEqual([adulto.courseId, pais.courseId])
  })

  test('a capa pública completa o catálogo sem dar acesso ou substituir uma capa cadastrada', () => {
    const slug = 'pensar-tambem-se-treina'
    const semCapa = course({ courseSlug: slug, coverImageUrl: null, hasAccess: false })
    const [item] = learnCoursesOf([semCapa], [], { forParents: true })
    expect(item?.coverImageUrl).toBe(`/marca/cursos/${slug}.jpg`)
    expect(item?.hasAccess).toBe(false)
    const capa = '/minha-capa.png'
    expect(
      learnCoursesOf([{ ...semCapa, coverImageUrl: capa }], [], { forParents: true })[0]
        ?.coverImageUrl,
    ).toBe(capa)
  })

  test('o rótulo do cartão é "Curso para você"', () => {
    expect(courseKicker({ forParents: true, track: '2d' })).toBe(PARENTS_COURSE_KICKER)
    expect(PARENTS_COURSE_KICKER).toBe('Curso para você')
    expect(courseKicker({ track: '2d' })).not.toBe(PARENTS_COURSE_KICKER)
  })
})

describe('o botão Minha lista', () => {
  const originalFetch = globalThis.fetch
  let calls: { path: string; method: string }[] = []
  let status = 200

  beforeEach(() => {
    calls = []
    status = 200
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ path: String(input), method: init?.method ?? 'GET' })
        return status === 200
          ? Response.json({ saved: init?.method === 'PUT' })
          : Response.json(
              { error: { code: 'COURSE_NOT_FOUND', message: 'Curso não encontrado.' } },
              { status },
            )
      }),
      { preconnect: originalFetch.preconnect },
    )
  })
  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  function Harness({ initial = false }: { initial?: boolean }) {
    const [saved, setSaved] = useState(initial)
    return (
      <SaveCourseButton
        courseSlug="farol e cia"
        courseTitle="Farol"
        saved={saved}
        onChange={setSaved}
      />
    )
  }

  test('guarda com PUT e tira com DELETE, no caminho do curso', async () => {
    render(<Harness />)
    const button = screen.getByRole('button', { name: 'Guardar Farol na Minha lista' })
    expect(button.getAttribute('aria-pressed')).toBe('false')
    await act(async () => fireEvent.click(button))
    await waitFor(() =>
      expect(
        screen
          .getByRole('button', { name: 'Tirar Farol da Minha lista' })
          .getAttribute('aria-pressed'),
      ).toBe('true'),
    )
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Tirar Farol da Minha lista' })),
    )
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Guardar Farol na Minha lista' })).toBeTruthy(),
    )
    expect(calls).toEqual([
      { path: '/api/members/courses/farol%20e%20cia/saved', method: 'PUT' },
      { path: '/api/members/courses/farol%20e%20cia/saved', method: 'DELETE' },
    ])
  })

  test('recusa do servidor: volta atrás e a frase fica para o leitor de tela', async () => {
    status = 404
    render(<Harness />)
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Guardar Farol na Minha lista' })),
    )
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe('Curso não encontrado.'),
    )
    const button = screen.getByRole('button', { name: 'Guardar Farol na Minha lista' })
    expect(button.getAttribute('aria-pressed')).toBe('false')
  })
})
