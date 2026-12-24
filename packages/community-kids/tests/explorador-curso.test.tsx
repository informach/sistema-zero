import { afterEach, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import {
  aulasDoCurso,
  ExploradorCurso,
  premiosDoCurso,
} from '../src/components/kids/explorador/explorador-curso'
import type { StudyCourseDetailView } from '../src/lib/types'

afterEach(cleanup)

const aula = (id: string, completed: boolean, locked: boolean) => ({
  id,
  slug: id,
  title: `Aula ${id}`,
  sortOrder: 0,
  estimatedMinutes: 8,
  completed,
  locked,
})
const curso = (extra: Partial<StudyCourseDetailView> = {}) =>
  ({
    viewMode: 'study',
    ratingState: 'known',
    accessPeriod: null,
    slug: 'repete-tres-vezes',
    title: 'Repete três vezes',
    subtitle: 'Faça o gato andar três casas com um bloco só.',
    description: null,
    coverImageUrl: null,
    access: {} as StudyCourseDetailView['access'],
    progress: { completedLessons: 1, totalLessons: 4 } as StudyCourseDetailView['progress'],
    continueLessonId: 'b',
    myRating: null,
    salesPageUrl: null,
    hasCertificate: true,
    modules: [
      {
        id: 'm1',
        title: 'Módulo',
        summary: null,
        sortOrder: 0,
        chest: { unlocked: false, claimed: false, xp: 20, coins: 15 },
        lessons: [aula('a', true, false), aula('b', false, false), aula('c', false, true)],
      },
      {
        id: 'm2',
        title: 'Módulo 2',
        summary: null,
        sortOrder: 1,
        chest: null,
        lessons: [aula('d', false, true)],
      },
    ],
    ...extra,
  }) as StudyCourseDetailView

test('as aulas do curso: feita, a de agora, e as trancadas pela ordem', () => {
  expect(aulasDoCurso(curso()).map((a) => a.estado)).toEqual([
    'feito',
    'agora',
    'trancada',
    'trancada',
  ])
  // A aula de retomada trancada não vira "agora": vale a primeira aberta.
  expect(aulasDoCurso(curso({ continueLessonId: 'c' })).map((a) => a.estado)[1]).toBe('agora')
})

test('o que o curso dá: 10 XP por aula mais os baús, as moedas dos baús e o certificado', () => {
  expect(premiosDoCurso(curso())).toEqual({ xp: 60, moedas: 15, certificado: true })
  expect(premiosDoCurso(curso({ hasCertificate: undefined })).certificado).toBe(false)
})

test('a tela: o Continuar vai à aula de agora e as trancadas não são links', () => {
  const view = render(<ExploradorCurso course={curso()} faixa="construtor" />)
  expect(view.getByRole('heading', { level: 1, name: 'Repete três vezes' })).toBeTruthy()
  expect(view.getByRole('link', { name: /Continuar/ }).getAttribute('href')).toBe(
    '/cursos/repete-tres-vezes/aulas/b',
  )
  const links = view.getAllByRole('link').map((link) => link.getAttribute('href'))
  expect(links.includes('/cursos/repete-tres-vezes/aulas/c')).toBe(false)
  expect(view.getByText('60 XP')).toBeTruthy()
  expect(view.getByText('Certificado')).toBeTruthy()
})

test('Construtor: o mesmo curso, com "As aulas do curso" e sem o Ouvir', () => {
  const view = render(<ExploradorCurso course={curso()} faixa="construtor" />)
  expect(view.getByRole('heading', { name: 'As aulas do curso' })).toBeTruthy()
  expect(view.queryByRole('button', { name: /Ouvir/ }) === null).toBe(true)
  expect(view.getByRole('link', { name: /Continuar/ }).className).toContain('fx-botao--co')
})

test('Inventor: o herói no roxo da faixa, o Continuar no tamanho dele e sem o Ouvir', () => {
  const view = render(<ExploradorCurso course={curso()} faixa="inventor" />)
  const heroi = view
    .getByRole('heading', { level: 1, name: 'Repete três vezes' })
    .closest('section')
  expect(heroi?.className.includes('fx-hero')).toBe(true)
  expect(heroi?.getAttribute('style')?.includes('#6b3fd1')).toBe(true)
  expect(view.getByRole('heading', { name: 'As aulas do curso' })).toBeTruthy()
  expect(view.queryByRole('button', { name: /Ouvir/ }) === null).toBe(true)
  const continuar = view.getByRole('link', { name: /Continuar/ })
  expect(continuar.className.includes('fx-botao--in')).toBe(true)
})

test('Inventor: "Antes de começar" com as trilhas para relembrar, só quando há', () => {
  const view = render(
    <ExploradorCurso
      course={curso()}
      faixa="inventor"
      antesDeComecar={[{ id: 't1', title: 'Construtor: jogos com regras' }]}
    />,
  )
  expect(view.getByRole('heading', { name: 'Antes de começar' })).toBeTruthy()
  expect(
    view.getByRole('link', { name: 'Construtor: jogos com regras' }).getAttribute('href'),
  ).toBe('/trilhas/t1')
  view.unmount()
  const sem = render(<ExploradorCurso course={curso()} faixa="inventor" />)
  expect(sem.queryByRole('heading', { name: 'Antes de começar' }) === null).toBe(true)
})

test('Faísca: as aulas abaixo do herói, em blocos; a trancada não é link', async () => {
  const { FaiscaAulasDoCurso } = await import('../src/components/kids/faixa/curso-faixa')
  const view = render(<FaiscaAulasDoCurso course={curso()} />)
  expect(view.getByRole('heading', { name: 'As aulas' })).toBeTruthy()
  const links = view.getAllByRole('link').map((link) => link.getAttribute('href'))
  expect(links.includes('/cursos/repete-tres-vezes/aulas/b')).toBe(true)
  expect(links.includes('/cursos/repete-tres-vezes/aulas/c')).toBe(false)
  expect(view.getByText('Agora')).toBeTruthy()
})
