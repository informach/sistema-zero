import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ArchiveItems, MiniaturaDoTrabalho } from '../src/components/kids/archive-items'
import { readCreationsGrid } from '../src/lib/home-data-read'

/**
 * Marco C (C3b): a miniatura do trabalho nas listas de criações (Criar > Minhas criações, Início,
 * Meu acervo, criações do Arquiteto), também a do quadro do Pensa; sem ela, o ícone da ferramenta.
 */
afterEach(cleanup)

const MINIATURA = 'data:image/png;base64,iVBORw0KGgo='
const QUADRO = 'data:image/svg+xml,%3Csvg%2F%3E'

describe('as miniaturas das criações', () => {
  test('com a miniatura guardada, a imagem; sem ela, a imagem da ferramenta', () => {
    const com = renderToStaticMarkup(<MiniaturaDoTrabalho thumb={MINIATURA} tool="pinta" />)
    expect(com).toContain(`src="${MINIATURA}"`)
    expect(com).toContain('data-miniatura="imagem"')
    const sem = renderToStaticMarkup(<MiniaturaDoTrabalho thumb={null} tool="pinta" />)
    expect(sem).toContain('data-miniatura="icone"')
    // Marco C (C7): a imagem aprovada da ferramenta.
    expect(sem).toContain('data-tool-art="pinta"')
    // O que não é imagem em data URL não vira <img>.
    const estranha = renderToStaticMarkup(
      <MiniaturaDoTrabalho thumb="https://exemplo.com/x.png" tool="molda" />,
    )
    expect(estranha).not.toContain('<img')
  })

  test('Criar > Minhas criações: a miniatura ao lado do nome, e o nome segue sendo o do link', () => {
    const view = render(
      <ArchiveItems
        initialItems={[
          { itemId: 'a', name: 'Minha casa', thumb: MINIATURA },
          { itemId: 'b', name: 'Antigo', thumb: null },
        ]}
        tool="pinta"
        viewerId="v"
        editorHref="/pinta"
        parameter="desenho"
      />,
    )
    const link = view.getByRole('link', { name: 'Minha casa' })
    expect(link.querySelector('img')?.getAttribute('src')).toBe(MINIATURA)
    expect(
      view.getByRole('link', { name: 'Antigo' }).querySelector('[data-miniatura="icone"]') !== null,
    ).toBe(true)
  })

  test('Faísca: a miniatura grande é o principal do cartão, o nome pequeno embaixo', () => {
    const view = render(
      <ArchiveItems
        initialItems={[{ itemId: 'q', name: 'Meu castelo', thumb: QUADRO }]}
        tool="pensa"
        viewerId="v"
        editorHref="/pensa"
        parameter="quadro"
        grande
      />,
    )
    const link = view.getByRole('link', { name: 'Meu castelo' })
    expect(link.className).toContain('flex-col')
    expect(link.firstElementChild?.className).toContain('aspect-[8/5]')
    expect(link.querySelector('img')?.getAttribute('src')).toBe(QUADRO)
  })

  test('o quadro do Pensa chega ao Início e às listas com a miniatura desenhada', async () => {
    const read = (async (path: string) => {
      if (path === '/members/pensa/boards')
        return {
          status: 200,
          body: [
            {
              id: '00000000-0000-4000-8000-000000000001',
              title: 'Castelo',
              revision: 2,
              updatedAt: '2026-12-12T10:00:00.000Z',
              thumb: QUADRO,
            },
          ],
        }
      return { status: 503, body: null }
    }) as unknown as Parameters<typeof readCreationsGrid>[0]['read']
    const grade = await readCreationsGrid({ read, editable: () => true })
    const quadro = grade.items.find((item) => item.tool === 'pensa')
    expect(quadro?.coverImageUrl).toBe(QUADRO)
  })
})
