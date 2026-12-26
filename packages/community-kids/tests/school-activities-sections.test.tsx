import { describe, expect, test } from 'bun:test'
import type { SchoolStudentActivityView } from '@sistemazero/core/institutions'
import { render, screen } from '@testing-library/react'
import { ActivitiesView } from '../src/components/escola/activities-view'
import { schoolActivityTitle, schoolDueDay } from '../src/lib/school-tablet'

/** Lote K (K7): Atividades no tablet da escola, só o "Da escola". Compara textos e booleanos. */
const farol: SchoolStudentActivityView = {
  id: 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1',
  className: '5º ano B',
  content: {
    kind: 'jornada_aula',
    id: 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1',
    revisionId: 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1',
    title: 'A luz do farol',
    parentId: 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1',
    parentTitle: 'A Chave do Farol',
    number: 3,
  },
  instruction: { version: 1, text: 'Teste com e sem a chave.', createdAt: '2027-03-09T12:00:00Z' },
  dueAt: '2027-03-17T03:00:00.000Z',
  dueOn: '2027-03-16',
  mayContinueAtHome: true,
  teacherName: 'Paula',
  unreadMessages: 1,
}
const grupos: SchoolStudentActivityView = {
  ...farol,
  id: 'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2',
  content: {
    ...farol.content,
    kind: 'biblioteca_atividade',
    title: 'Grupos que multiplicam',
    parentTitle: 'Biblioteca Escolar',
    number: null,
  },
  dueOn: null,
  unreadMessages: 0,
}
const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0
describe('Atividades no tablet da escola (K7)', () => {
  test('o "Da escola", com cada atividade levando à dela', () => {
    render(<ActivitiesView activities={[farol, grupos]} institutionName="Escola Ipê Amarelo" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Da escola' }).textContent).toBe(
      'Da escola',
    )
    expect(has('Escola Ipê Amarelo')).toBe(true)
    expect(has('A Chave do Farol · aula 3: A luz do farol')).toBe(true)
    expect(has('Biblioteca Escolar · Grupos que multiplicam')).toBe(true)
    expect(has('Professora Paula · até terça, 16 de março')).toBe(true)
    expect(has('1 recado novo da professora')).toBe(true)
    expect(
      screen.getAllByRole('link', { name: /Continuar/ }).map((a) => a.getAttribute('href')),
    ).toEqual([`/escola/atividades/${farol.id}`, `/escola/atividades/${grupos.id}`])
  })

  test('sem atividade e com a leitura falhando: os dois estados em texto', () => {
    const { unmount } = render(<ActivitiesView activities={[]} />)
    expect(has('Nada para fazer agora')).toBe(true)
    expect(has('Quando a professora pedir uma atividade, ela aparece aqui.')).toBe(true)
    unmount()
    render(<ActivitiesView activities={null} />)
    expect(has('As atividades da escola não carregaram agora.')).toBe(true)
    expect(has('Nada para fazer agora')).toBe(false)
  })

  test('o nome e o prazo como o aluno lê', () => {
    expect(schoolActivityTitle(farol.content)).toBe('A Chave do Farol · aula 3: A luz do farol')
    expect(schoolActivityTitle(grupos.content)).toBe('Biblioteca Escolar · Grupos que multiplicam')
    expect(schoolDueDay('2027-03-16')).toBe('terça, 16 de março')
    expect(schoolDueDay(null)).toBeNull()
    expect(schoolDueDay('16/03/2027')).toBeNull()
  })
})
