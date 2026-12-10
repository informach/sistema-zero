import { describe, expect, test } from 'bun:test'
import type { SchoolStudentActivityView } from '@sistemazero/core/institutions'
import { render, screen, within } from '@testing-library/react'
import { ActivitiesView, activityTabOf } from '../src/components/escola/activities-view'
import { schoolActivityTitle, schoolDueDay } from '../src/lib/school-tablet'

/**
 * Lote K (K7): Atividades com Para fazer, Minhas bibliotecas e Continuar, e o "Da escola" separado.
 * No tablet da escola, só o "Da escola"; em casa, as bibliotecas e o "Continuar" da família, e o
 * "Da escola" e o "De casa" não aparecem (dependem da frente Família). Compara textos e booleanos.
 */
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
const tabs = () =>
  within(screen.getByRole('navigation', { name: 'Atividades' }))
    .getAllByRole('link')
    .map((a) => [a.textContent, a.getAttribute('href'), a.getAttribute('aria-current')])

describe('Atividades no tablet da escola (K7)', () => {
  test('só o Para fazer, com o "Da escola" separado e cada atividade levando à dela', () => {
    render(
      <ActivitiesView
        sections={{ school: [farol, grupos], home: null, libraries: null, continuing: null }}
        tab="para-fazer"
        basePath="/escola/atividades"
        schoolHref={(id) => `/escola/atividades/${id}`}
        institutionName="Escola Ipê Amarelo"
        atHome={false}
      />,
    )
    expect(tabs()).toEqual([['Para fazer · 2', '/escola/atividades', 'page']])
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
    // Nada de "De casa", bibliotecas ou "Continuar" da família no tablet.
    expect(has('De casa')).toBe(false)
    expect(has('Minhas bibliotecas')).toBe(false)
    expect(has('Cada coisa no seu lugar')).toBe(false)
  })

  test('sem atividade e com a leitura falhando: os dois estados em texto', () => {
    const { unmount } = render(
      <ActivitiesView
        sections={{ school: [], home: null, libraries: null, continuing: null }}
        tab="para-fazer"
        basePath="/escola/atividades"
        schoolHref={(id) => id}
        atHome={false}
      />,
    )
    expect(has('Nada para fazer agora')).toBe(true)
    expect(has('Quando a professora pedir uma atividade, ela aparece aqui.')).toBe(true)
    unmount()
    render(
      <ActivitiesView
        sections={{ school: [], schoolFailed: true, home: null, libraries: null, continuing: null }}
        tab="para-fazer"
        basePath="/escola/atividades"
        schoolHref={(id) => id}
        atHome={false}
      />,
    )
    expect(has('As atividades da escola não carregaram agora.')).toBe(true)
    expect(has('Nada para fazer agora')).toBe(false)
  })
})

describe('Atividades em casa (K7)', () => {
  const libraries = [
    {
      libraryId: 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
      title: 'Mercadinho',
      description: 'Contas de troco.',
      libraryLicenseId: 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1',
    },
  ]
  const continuing = [
    {
      attemptId: '91919191-9191-4919-8919-919191919191',
      activityId: 'x',
      libraryId: libraries[0]?.libraryId ?? '',
      activityTitle: 'Mercadinho do troco',
      state: 'paused' as const,
      sharedSessionId: null,
      updatedAt: '2027-03-09T12:00:00Z',
    },
    {
      attemptId: '92929292-9292-4929-8929-929292929292',
      activityId: 'y',
      libraryId: libraries[0]?.libraryId ?? '',
      activityTitle: 'Feira concluída',
      state: 'completed' as const,
      sharedSessionId: null,
      updatedAt: '2027-03-09T12:00:00Z',
    },
  ]
  const sections = { school: null, home: null, libraries, continuing }

  test('as três partes; o Para fazer sem o "Da escola" e o "De casa" (dependem da frente Família)', () => {
    render(
      <ActivitiesView
        sections={sections}
        tab="para-fazer"
        basePath="/atividades"
        schoolHref={(id) => id}
        atHome
      />,
    )
    expect(tabs()).toEqual([
      ['Para fazer', '/atividades', 'page'],
      ['Minhas bibliotecas', '/atividades?parte=bibliotecas', null],
      ['Continuar', '/atividades?parte=continuar', null],
    ])
    expect(has('Da escola')).toBe(false)
    expect(has('De casa')).toBe(false)
    expect(has('Nada para fazer agora')).toBe(true)
    expect(has('Cada coisa no seu lugar')).toBe(true)
  })

  test('Minhas bibliotecas e Continuar (só o que está pela metade)', () => {
    const { unmount } = render(
      <ActivitiesView
        sections={sections}
        tab="bibliotecas"
        basePath="/atividades"
        schoolHref={(id) => id}
        atHome
      />,
    )
    expect(screen.getByRole('link', { name: /Mercadinho/ }).getAttribute('href')).toBe(
      `/bibliotecas/${libraries[0]?.libraryId}`,
    )
    // Lista completa: nada de "Ver todas".
    expect(screen.queryByRole('link', { name: 'Ver todas as bibliotecas' }) === null).toBe(true)
    unmount()
    // Mais bibliotecas do que o primeiro lote: o link leva à lista inteira.
    const more = render(
      <ActivitiesView
        sections={{ ...sections, librariesMoreHref: '/bibliotecas' }}
        tab="bibliotecas"
        basePath="/atividades"
        schoolHref={(id) => id}
        atHome
      />,
    )
    expect(
      screen.getByRole('link', { name: 'Ver todas as bibliotecas' }).getAttribute('href'),
    ).toBe('/bibliotecas')
    more.unmount()
    render(
      <ActivitiesView
        sections={sections}
        tab="continuar"
        basePath="/atividades"
        schoolHref={(id) => id}
        atHome
      />,
    )
    expect(has('Mercadinho do troco')).toBe(true)
    expect(has('Em pausa')).toBe(true)
    expect(has('Feira concluída')).toBe(false)
  })

  test('a parte do endereço: só as três valem; o resto volta ao Para fazer', () => {
    expect(activityTabOf('bibliotecas')).toBe('bibliotecas')
    expect(activityTabOf('continuar')).toBe('continuar')
    expect(activityTabOf('outra')).toBe('para-fazer')
    expect(activityTabOf(undefined)).toBe('para-fazer')
  })

  test('o nome e o prazo como o aluno lê', () => {
    expect(schoolActivityTitle(farol.content)).toBe('A Chave do Farol · aula 3: A luz do farol')
    expect(schoolActivityTitle(grupos.content)).toBe('Biblioteca Escolar · Grupos que multiplicam')
    expect(schoolDueDay('2027-03-16')).toBe('terça, 16 de março')
    expect(schoolDueDay(null)).toBeNull()
    expect(schoolDueDay('16/03/2027')).toBeNull()
  })
})
