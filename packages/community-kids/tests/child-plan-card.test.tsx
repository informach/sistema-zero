import { afterEach, describe, expect, test } from 'bun:test'
import type { ChildPlanCardView } from '@sistemazero/core/institutions'
import { cleanup, render, screen } from '@testing-library/react'
import {
  ChildPlanCard,
  ChildPlanCards,
  childPlanCourseSlug,
  childPlanGreeting,
  readsChildPlans,
} from '../src/components/kids/child-plan-card'

/**
 * O cartão do plano combinado no Início da criança (Famílias e Escolas, lote 19; contrato
 * `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 10.4, 12.3 e 15.7; telas C5 e E5):
 * os estados das aulas, o botão com o slug do curso, o curso fora da lista sem botão, a sessão da
 * conta sem cartão e nenhuma palavra de preço ou compra.
 */

const PLAN_ID = '90000000-0000-4000-8000-000000000319'
const COURSE_ID = 'a0000000-0000-4000-8000-000000000319'
const LESSON = (n: number) => `b0000000-0000-4000-8000-00000000031${n}`
const COURSES = [
  { courseId: 'c0000000-0000-4000-8000-000000000001', courseSlug: 'cade-todo-mundo' },
  { courseId: COURSE_ID.toUpperCase(), courseSlug: 'a-chave-do-farol' },
]

function card(over: Partial<ChildPlanCardView> = {}): ChildPlanCardView {
  return {
    planId: PLAN_ID,
    institution: { name: 'Clínica Girassol', kind: 'clinica' },
    professionalShortName: 'Camila L.',
    objective: 'Pedir ajuda depois de tentar',
    lessonSetTitle: 'A Chave do Farol, aulas 3 a 6',
    course: { id: COURSE_ID, title: 'A Chave do Farol' },
    weeklyLessons: 2,
    lessons: [
      { id: LESSON(3), number: 3, title: 'A memória', state: 'feita' },
      { id: LESSON(4), number: 4, title: 'A porta', state: 'feita_na_semana' },
      { id: LESSON(5), number: 5, title: 'A posição', state: 'sua_vez' },
      { id: LESSON(6), number: 6, title: 'O farol', state: 'depois' },
      { id: LESSON(2), number: 2, title: 'O andar', state: 'fora_do_ar' },
    ],
    nextLessonId: LESSON(5),
    lessonsThisWeek: 1,
    progressUnavailable: false,
    ...over,
  }
}

afterEach(() => cleanup())
const page = () => document.body.textContent ?? ''

describe('lote 19: o cartão do plano no Início da criança', () => {
  test('a origem, o objetivo, o ritmo, as aulas com o estado e o botão da aula da vez', () => {
    render(<ChildPlanCard plan={card()} courseSlug="a-chave-do-farol" />)
    expect(page()).toContain('Clínica Girassol · plano combinado com Camila L.')
    expect(screen.getByRole('heading', { name: 'Pedir ajuda depois de tentar' }) !== null).toBe(
      true,
    )
    expect(page()).toContain(
      'A Chave do Farol, aulas 3 a 6. O combinado são 2 aulas por semana. Você fez 1 das 2 desta semana.',
    )
    const lessons = [...document.querySelectorAll('li')].map((li) => li.textContent)
    expect(lessons).toEqual([
      'Aula 3 · Feita',
      'Aula 4 · Feita nesta semana!',
      'Aula 5 · É a sua vez.',
      'Aula 6 · Vem depois.',
      'Aula 2 · Saiu do ar',
    ])
    expect(screen.getByRole('link', { name: 'Continuar a aula 5' }).getAttribute('href')).toBe(
      `/cursos/a-chave-do-farol/aulas/${LESSON(5)}`,
    )
  })

  test('as duas da semana feitas e o ritmo de 1 aula por semana', () => {
    render(<ChildPlanCard plan={card({ lessonsThisWeek: 2 })} courseSlug="a-chave-do-farol" />)
    expect(page()).toContain('Você já fez as 2 desta semana!')
    cleanup()
    render(
      <ChildPlanCard
        plan={card({ weeklyLessons: 1, lessonsThisWeek: 0 })}
        courseSlug="a-chave-do-farol"
      />,
    )
    expect(page()).toContain(
      'O combinado é 1 aula por semana. Você ainda não fez a aula desta semana.',
    )
    cleanup()
    render(<ChildPlanCard plan={card({ weeklyLessons: null })} courseSlug="a-chave-do-farol" />)
    expect(page()).toContain('A Chave do Farol, aulas 3 a 6.')
    expect(page().includes('O combinado')).toBe(false)
  })

  test('tudo feito: a frase de parabéns, sem botão', () => {
    const lessons = card().lessons.map((lesson) => ({
      ...lesson,
      state: lesson.state === 'fora_do_ar' ? lesson.state : ('feita' as const),
    }))
    render(
      <ChildPlanCard plan={card({ lessons, nextLessonId: null })} courseSlug="a-chave-do-farol" />,
    )
    expect(page()).toContain('Você fez todas as aulas do plano!')
    expect(screen.queryByRole('link') === null).toBe(true)
  })

  test('sem andamento: as aulas sem estado e sem a frase da semana; o botão segue a próxima', () => {
    render(
      <ChildPlanCard
        plan={card({
          progressUnavailable: true,
          lessonsThisWeek: null,
          lessons: card().lessons.map((lesson) => ({ ...lesson, state: null })),
        })}
        courseSlug="a-chave-do-farol"
      />,
    )
    expect([...document.querySelectorAll('li')].map((li) => li.textContent)).toEqual([
      'Aula 3',
      'Aula 4',
      'Aula 5',
      'Aula 6',
      'Aula 2',
    ])
    expect(page().includes('desta semana')).toBe(false)
    expect(screen.getByRole('link', { name: 'Continuar a aula 5' }) !== null).toBe(true)
  })

  test('sem profissional: a origem e a saudação sem nome', () => {
    render(<ChildPlanCard plan={card({ professionalShortName: null })} courseSlug={null} />)
    expect(page()).toContain('Clínica Girassol · plano combinado')
    expect(childPlanGreeting([card({ professionalShortName: null })])).toBe(
      'Você tem um plano combinado.',
    )
    expect(childPlanGreeting([card()])).toBe('Você tem um plano combinado com Camila L.')
    expect(childPlanGreeting([])).toBeNull()
    expect(childPlanGreeting(null)).toBeNull()
  })

  test('o curso fora da lista da criança: sem botão, só o texto', () => {
    expect(childPlanCourseSlug(card(), COURSES)).toBe('a-chave-do-farol')
    expect(
      childPlanCourseSlug(card({ course: { id: crypto.randomUUID(), title: 'X' } }), COURSES),
    ).toBeNull()
    render(
      <ChildPlanCards
        plans={[card({ course: { id: crypto.randomUUID(), title: 'Outro' } })]}
        courses={COURSES}
      />,
    )
    expect(page()).toContain('Pedir ajuda depois de tentar')
    expect(screen.queryByRole('link') === null).toBe(true)
  })

  test('no máximo dois cartões; sem planos (ou leitura falha), nada', () => {
    const plans = [1, 2, 3].map((n) =>
      card({ planId: `90000000-0000-4000-8000-00000000032${n}`, objective: `Objetivo ${n}` }),
    )
    render(<ChildPlanCards plans={plans} courses={COURSES} />)
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual([
      'Objetivo 1',
      'Objetivo 2',
    ])
    cleanup()
    expect(render(<ChildPlanCards plans={null} courses={COURSES} />).container.innerHTML).toBe('')
    cleanup()
    expect(render(<ChildPlanCards plans={[]} courses={COURSES} />).container.innerHTML).toBe('')
  })

  test('só a sessão de perfil com vínculo de aluno numa clínica ou projeto lê os planos', () => {
    const profile = { id: 'p', name: 'Theo' }
    const inst = crypto.randomUUID()
    expect(
      readsChildPlans({
        activeProfile: profile,
        institutions: [{ i: inst, k: 'clinica', r: 'aluno' }],
      }),
    ).toBe(true)
    expect(
      readsChildPlans({
        activeProfile: profile,
        institutions: [{ i: inst, k: 'parceira', r: 'aluno' }],
      }),
    ).toBe(true)
    // Sem vínculo, ou só com a escola: o Início nem vai à borda.
    expect(readsChildPlans({ activeProfile: profile })).toBe(false)
    expect(readsChildPlans({ activeProfile: profile, institutions: [] })).toBe(false)
    expect(
      readsChildPlans({
        activeProfile: profile,
        institutions: [{ i: inst, k: 'escola', r: 'aluno' }],
      }),
    ).toBe(false)
    // A sessão da conta (sem perfil), mesmo com vínculo, fica sem cartão.
    expect(
      readsChildPlans({
        activeProfile: null,
        institutions: [{ i: inst, k: 'clinica', r: 'aluno' }],
      }),
    ).toBe(false)
    expect(readsChildPlans({})).toBe(false)
    expect(readsChildPlans(null)).toBe(false)
  })

  test('sem objetivo, o título é o nome do conjunto de aulas', () => {
    render(<ChildPlanCards plans={[card({ objective: '' })]} courses={COURSES} />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading.textContent).toBe(card().lessonSetTitle)
  })

  test('a criança nunca vê preço, oferta nem compra', () => {
    render(
      <ChildPlanCards plans={[card(), card({ planId: crypto.randomUUID() })]} courses={COURSES} />,
    )
    expect(/R\$|preço|oferta|compr|assin|pag|plano da família|cortesia/i.test(page())).toBe(false)
  })
})
