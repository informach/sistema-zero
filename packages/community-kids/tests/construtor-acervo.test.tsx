import { afterEach, expect, test } from 'bun:test'
import { cleanup, fireEvent, render } from '@testing-library/react'
import {
  ConstrutorAcervo,
  quandoComHora,
  quandoFoi,
} from '../src/components/kids/construtor/construtor-acervo'
import { readCreationArchive } from '../src/lib/home-data-read'

afterEach(cleanup)

const criacao = (
  title: string,
  tool: 'estudio-completo' | 'pinta' | 'pensa',
  updatedAt: string,
) => ({
  kind: 'creation' as const,
  title,
  href: `/abrir/${title}`,
  description: '',
  coverImageUrl: null,
  updatedAt,
  tool,
})

test('quando foi: hoje, ontem, o dia da semana e depois a data', () => {
  const agora = new Date(2026, 11, 11, 15)
  expect(quandoFoi(new Date(2026, 11, 11, 9).toISOString(), agora)).toBe('hoje')
  expect(quandoFoi(new Date(2026, 11, 10, 22).toISOString(), agora)).toBe('ontem')
  expect(quandoFoi(new Date(2026, 11, 7, 10).toISOString(), agora)).toBe('segunda')
  expect(quandoFoi(new Date(2026, 10, 20).toISOString(), agora)).toContain('20')
  expect(quandoFoi('não é data', agora)).toBe('')
})

test('o acervo numa lista só, com os filtros das ferramentas que têm criação', () => {
  const view = render(
    <ConstrutorAcervo
      completo
      criacoes={[
        criacao('Coleta na floresta', 'estudio-completo', '2026-12-11T10:00:00Z'),
        criacao('Herói em 4 quadros', 'pinta', '2026-12-10T10:00:00Z'),
      ]}
    />,
  )
  expect(view.getAllByRole('listitem')).toHaveLength(2)
  expect(view.getByRole('button', { name: 'Tudo' }).getAttribute('aria-pressed')).toBe('true')
  expect(view.queryByRole('button', { name: 'Molda' }) === null).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Pinta' }))
  expect(view.getAllByRole('listitem')).toHaveLength(1)
  expect(view.getByRole('link', { name: 'Abrir Herói em 4 quadros' }).getAttribute('href')).toBe(
    '/abrir/Herói em 4 quadros',
  )
})

test('o leitor junta as ferramentas da mais nova para a mais antiga', async () => {
  const pagina = (name: string, itemUpdatedAt: string) => ({
    status: 200,
    body: { items: [{ itemId: name, name, itemUpdatedAt }], nextCursor: null },
  })
  const acervo = await readCreationArchive({
    read: (async (path: string) =>
      path === '/members/pensa/boards'
        ? { status: 200, body: [] }
        : { status: 500, body: null }) as never,
    cloudIndex: async (tool) =>
      tool === 'pinta'
        ? pagina('desenho', '2026-12-11T10:00:00Z')
        : tool === 'studio'
          ? pagina('jogo', '2026-12-09T10:00:00Z')
          : pagina('ponte', '2026-12-10T10:00:00Z'),
    available: ['estudio-completo', 'pinta'],
    plannerAvailable: false,
  })
  expect(acervo.items.map((item) => item.title)).toEqual(['desenho', 'ponte', 'jogo'])
  expect(acervo.items.find((item) => item.title === 'ponte')?.href).toBe('/criar#acervo')
  expect(acervo.complete).toBe(true)
})

test('Inventor: o formato de cada criação e quando mudou com a hora', () => {
  const agora = new Date(2026, 11, 11, 15)
  expect(quandoComHora(new Date(2026, 11, 10, 19, 40).toISOString(), agora)).toBe('ontem às 19h40')
  expect(quandoComHora('não é data', agora)).toBe('')
  const view = render(
    <ConstrutorAcervo
      completo
      inventor
      criacoes={[
        criacao('Estação Órbita', 'estudio-completo', '2026-12-11T10:00:00Z'),
        criacao('Plano', 'pensa', '2026-12-10T10:00:00Z'),
      ]}
    />,
  )
  expect(view.getByText(/Projeto do Estúdio · editável/)).toBeTruthy()
  expect(view.getByText(/Quadro do Pensa · editável/)).toBeTruthy()
  expect(
    view.getByRole('link', { name: 'Abrir Estação Órbita' }).className.includes('fx-botao--in'),
  ).toBe(true)
})
