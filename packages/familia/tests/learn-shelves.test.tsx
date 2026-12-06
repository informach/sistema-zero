import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { SaveCourseButton } from '../src/components/familia/learn/save-course-button'
import { courseKicker, PARENTS_COURSE_KICKER, summarizeTrack } from '../src/lib/course-levels'
import {
  continueWatching,
  editorialShelves,
  type LearnCourse,
  learnCoursesOf,
  parentShelf,
  readLearnTab,
  savedShelf,
  shelfCourseState,
  trackCourses,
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

function track(id: string, courseIds: string[], featured = false) {
  return {
    id,
    name: `Trilha ${id}`,
    objective: 'Um passo possível na rotina da família.',
    featured,
    courses: courseIds.map((courseId) => ({
      courseId,
      slug: 'qualquer',
      title: 'Título da trilha',
      subtitle: null,
      coverImageUrl: null,
    })),
  }
}

describe('as trilhas editoriais', () => {
  test('cada curso é o MESMO do catálogo, na ordem sugerida pela autoria', () => {
    const a = course()
    const b = course({ progress: progress(2) })
    const [shelf] = editorialShelves([track('t1', [b.courseId, a.courseId])], [a, b])
    expect(shelf?.courses).toEqual([b, a])
    expect(shelf?.name).toBe('Trilha t1')
  })

  test('curso que o catálogo não mostra fica de fora; trilha sem curso não vira prateleira', () => {
    const a = course()
    const missing = '00000000-0000-4000-8000-999999999999'
    const shelves = editorialShelves(
      [track('t1', [missing, a.courseId]), track('t2', [missing])],
      [a],
    )
    expect(shelves.map((shelf) => shelf.id)).toEqual(['t1'])
    expect(shelves[0]?.courses).toEqual([a])
  })

  test('destacadas primeiro, sem mudar a ordem entre as demais', () => {
    const a = course()
    const shelves = editorialShelves(
      [
        track('t1', [a.courseId]),
        track('t2', [a.courseId], true),
        track('t3', [a.courseId]),
        track('t4', [a.courseId], true),
      ],
      [a],
    )
    expect(shelves.map((shelf) => shelf.id)).toEqual(['t2', 't4', 't1', 't3'])
  })
})

describe('as prateleiras', () => {
  test('aba desconhecida ou ausente é a de todas as trilhas', () => {
    expect(readLearnTab(null)).toBe('todas')
    expect(readLearnTab('qualquer')).toBe('todas')
    expect(readLearnTab('minha-lista')).toBe('minha-lista')
    expect(readLearnTab('trilha-3d')).toBe('trilha-3d')
  })

  test('Continue assistindo: só o começado, não concluído, com acesso e sem a trava da Jornada', () => {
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
      course({
        progress: progress(2),
        careerLock: { locked: true } as LearnCourse['careerLock'],
      }),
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

  test('estado do cartão: cadeado, trava da Jornada, concluído, em andamento, começar', () => {
    expect(shelfCourseState(course({ hasAccess: false }))).toBe('locked')
    expect(
      shelfCourseState(course({ careerLock: { locked: true } as LearnCourse['careerLock'] })),
    ).toBe('journey-locked')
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
    const all = withParentCourses([adulto], [pais, repetido])
    expect(all.map((item) => item.courseId)).toEqual([adulto.courseId, pais.courseId])
  })

  test('ficam fora das trilhas 2D/3D e formam a prateleira Para pais', () => {
    const adulto = course({ track: '2d' })
    const pais = { ...course(), forParents: true }
    const all = [adulto, pais]
    expect(parentShelf(all)).toEqual([pais])
    expect(trackCourses(all)).toEqual([adulto])
    expect(summarizeTrack(trackCourses(all), '2d').courses).toEqual([adulto])
  })

  test('o rótulo do cartão é "Curso para pais"', () => {
    expect(courseKicker({ forParents: true, track: '2d' })).toBe(PARENTS_COURSE_KICKER)
    expect(PARENTS_COURSE_KICKER).toBe('Curso para pais')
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
