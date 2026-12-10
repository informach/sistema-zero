import { afterEach, describe, expect, test } from 'bun:test'
import type { SchoolBandTrackItemView, SchoolBandTracksView } from '@sistemazero/core/institutions'
import { cleanup, render, screen, within } from '@testing-library/react'
import { type TrilhasData, TrilhasView } from '../src/components/screens/trilhas-screen'

/**
 * Trilhas por faixa (U3, prancha Esc-Trilhas): a tela das Trilhas do professor (happy-dom). Compara
 * textos e booleanos (nunca o elemento num `expect` que falha).
 */
afterEach(() => cleanup())

const TURMA = '11111111-1111-4111-8111-111111111111'
const lesson = (n: number, done = false) => ({
  lessonId: `bbbbbbbb-bbbb-4bbb-8bbb-${String(n).padStart(12, '0')}`,
  title: `Aula ${n}`,
  number: n,
  minutes: 40,
  completedAt: done ? '2027-03-01T12:00:00.000Z' : null,
})
const item = (
  n: number,
  title: string,
  over: Partial<SchoolBandTrackItemView> = {},
): SchoolBandTrackItemView => ({
  kind: 'course',
  id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, '0')}`,
  slug: title.toLowerCase().replaceAll(' ', '-'),
  title,
  subtitle: null,
  description: null,
  lessons: [lesson(n * 10 + 1), lesson(n * 10 + 2)],
  schoolLibrary: false,
  done: false,
  bnccCodes: [],
  socioSkills: [],
  ...over,
})

const tracks: SchoolBandTracksView = {
  band: 'explorador',
  areas: [
    { slug: 'criacao-de-jogos', name: 'Criação de Jogos' },
    { slug: 'matematica', name: 'Matemática' },
  ],
  tracks: [
    {
      id: 'dddddddd-dddd-4ddd-8ddd-000000000001',
      name: 'Criação de Jogos · Explorador',
      objective: '',
      areaSlug: 'criacao-de-jogos',
      goals: [],
      items: [
        item(1, 'Moedas no caminho', { done: true }),
        item(2, 'A sequência dos símbolos', {
          kind: 'activity',
          slug: null,
          lessons: null,
          schoolLibrary: true,
        }),
        item(3, 'A Chave do Farol', {
          description: 'O aluno usa "se" e "senão".',
          bnccCodes: ['EF03CO01', 'EF03CI02'],
          socioSkills: ['persistir-diante-do-erro'],
        }),
        item(4, 'A Ilha do Farol'),
        item(5, 'O segredo da cabana'),
        item(6, 'O Jardim Secreto'),
        item(7, 'O Lago'),
      ],
    },
    {
      id: 'dddddddd-dddd-4ddd-8ddd-000000000002',
      name: 'Matemática · Explorador',
      objective: '',
      areaSlug: 'matematica',
      goals: [],
      items: [item(8, 'Grupos que multiplicam')],
    },
  ],
  challenges: {
    band: 'construtor',
    items: [
      {
        ...item(9, 'Nave Contra Asteroides'),
        trackId: 'dddddddd-dddd-4ddd-8ddd-000000000003',
        trackName: 'Criação de Jogos · Construtor',
      },
    ],
  },
  guide: null,
}

const data = (over: Partial<TrilhasData> = {}): TrilhasData => ({
  band: 'explorador',
  classBands: [{ band: 'explorador', classNames: ['3º A', '3º B'] }],
  tracks,
  area: null,
  item: null,
  classId: TURMA,
  all: false,
  activities: [],
  ...over,
})

describe('as Trilhas do professor (U3)', () => {
  test('a faixa das turmas, as áreas e a trilha da área com os cinco primeiros itens', () => {
    render(<TrilhasView data={data()} />)
    const text = document.body.textContent ?? ''
    expect(text).toContain('Explorador · 3º A e 3º B')
    expect(text).toContain('Outras faixas')
    expect(screen.getByRole('navigation', { name: 'Áreas' }).textContent).toContain('Matemática')
    const trilha = screen.getByRole('region', { name: 'Criação de Jogos · Explorador' })
    expect(within(trilha).getByText('7 itens · você fez 1 de 6 cursos')).toBeTruthy()
    expect(within(trilha).queryByText('O Lago') === null).toBe(true)
    expect(trilha.textContent).toContain('E mais 2 itens, até O Lago.')
    // A outra área não aparece junto.
    expect(text.includes('Grupos que multiplicam')).toBe(false)
  })

  test('Fazer e Atribuir: o curso abre com as aulas; a atividade da Biblioteca Escolar vai ao P5', () => {
    render(<TrilhasView data={data()} />)
    // O feito não pede Fazer; o curso por fazer leva ao curso nas Trilhas.
    expect(screen.queryByRole('link', { name: 'Fazer: Moedas no caminho' }) === null).toBe(true)
    expect(screen.getByRole('link', { name: 'Fazer: A Chave do Farol' }).getAttribute('href')).toBe(
      '/trilhas/cursos/a-chave-do-farol',
    )
    expect(
      screen.getByRole('link', { name: 'Atribuir: A Chave do Farol' }).getAttribute('href'),
    ).toBe(`/trilhas?faixa=explorador&item=${item(3, 'x').id}&turma=${TURMA}`)
    expect(
      screen.getByRole('link', { name: 'Atribuir: A sequência dos símbolos' }).getAttribute('href'),
    ).toBe(`/atividades/atribuir?atividade=${item(2, 'x').id}&turma=${TURMA}`)
  })

  test('o cartão ao lado abre no próximo item: o tempo, a BNCC, as competências e cada aula', () => {
    render(<TrilhasView data={data()} />)
    const card = screen.getByRole('region', { name: 'A sequência dos símbolos' })
    // O próximo por fazer é a atividade (o curso 1 está feito).
    expect(card.textContent).toContain('A escola atribui')
    cleanup()
    render(<TrilhasView data={data({ item: item(3, 'x').id })} />)
    const aberto = screen.getByRole('region', { name: 'A Chave do Farol' })
    const text = aberto.textContent ?? ''
    expect(text).toContain('2 aulas de 40 min')
    expect(text).toContain('EF03CO01')
    expect(text).toContain('Persistir diante do erro')
    expect(text).toContain('O aluno usa "se" e "senão".')
    expect(
      screen.getByRole('link', { name: 'Atribuir a aula 31: Aula 31' }).getAttribute('href'),
    ).toBe(`/atividades/atribuir?aula=${lesson(31).lessonId}&turma=${TURMA}`)
  })

  test('os desafios da faixa à frente, para atribuir a alguns alunos', () => {
    render(<TrilhasView data={data()} />)
    const desafios = screen.getByRole('region', { name: 'Desafios desta faixa' })
    expect(desafios.textContent).toContain('Da trilha Construtor')
    // O curso de desafio abre o cartão; as aulas dele vão ao P5 em "alguns alunos".
    expect(within(desafios).getByRole('link', { name: /Atribuir a alguns alunos/ })).toBeTruthy()
    cleanup()
    render(<TrilhasView data={data({ item: item(9, 'x').id })} />)
    expect(
      screen.getByRole('link', { name: 'Atribuir a aula 91: Aula 91' }).getAttribute('href'),
    ).toBe(`/atividades/atribuir?aula=${lesson(91).lessonId}&turma=${TURMA}&para=alunos`)
  })

  test('a trilha sem área visível fica na aba Outras; a contagem do feito é dos cursos', () => {
    const solta = {
      ...tracks.tracks[1]!,
      id: 'dddddddd-dddd-4ddd-8ddd-000000000009',
      name: 'Trilha solta',
      areaSlug: null,
    }
    render(
      <TrilhasView
        data={data({
          tracks: { ...tracks, tracks: [...tracks.tracks, solta] },
          area: 'outras',
        })}
      />,
    )
    expect(screen.getByRole('navigation', { name: 'Áreas' }).textContent).toContain('Outras')
    expect(screen.getByRole('region', { name: 'Trilha solta' })).toBeTruthy()
    cleanup()
    render(<TrilhasView data={data()} />)
    // A trilha tem uma atividade: "você fez 1 de 6 cursos".
    expect(document.body.textContent ?? '').toContain('7 itens · você fez 1 de 6 cursos')
  })

  test('sem trilha publicada e sem leitura: o recado certo, nunca uma lista inventada', () => {
    render(<TrilhasView data={data({ tracks: { ...tracks, tracks: [], challenges: null } })} />)
    expect(document.body.textContent ?? '').toContain(
      'A faixa Explorador ainda não tem trilha publicada',
    )
    cleanup()
    render(<TrilhasView data={data({ tracks: null })} />)
    expect(document.body.textContent ?? '').toContain('As trilhas não carregaram agora.')
  })
})
