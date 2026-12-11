import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  CREATOR_GALLERY_BAND_COPY,
  CreatorGalleryBandIntro,
  CreatorGalleryBlock,
  CreatorGalleryRow,
  creatorGalleryWhen,
  sortCreatorGallery,
} from '../src/components/ui/creator-gallery-band'

const css = await Bun.file(join(import.meta.dir, '../src/styles/tool-chrome.css')).text()

describe('a tela inicial das ferramentas por faixa', () => {
  test('Faísca: o Zappy com uma frase e o botão de começar enorme de cada ferramenta', () => {
    for (const [tool, start] of [
      ['estudio', 'Criar um jogo'],
      ['pinta', 'Desenhar'],
      ['molda', 'Montar'],
      ['pensa', 'Guardar uma ideia'],
    ] as const) {
      const html = renderToStaticMarkup(
        <CreatorGalleryBandIntro tool={tool} visual="faisca" onStart={() => {}} />,
      )
      expect(html).toContain('sz-tool-band-start--faisca')
      expect(html).toContain(start)
      expect(html).toContain(CREATOR_GALLERY_BAND_COPY[tool].faisca.text)
      expect(html).toContain('src="/zappy/happy.webp"')
      expect(html).not.toContain('Na sua faixa')
    }
  })

  test('Explorador: a frase do que fazer e o "Novo" grande, sem o Zappy', () => {
    const html = renderToStaticMarkup(
      <CreatorGalleryBandIntro tool="pinta" visual="explorador" onStart={() => {}} />,
    )
    expect(html).toContain('Desenhe, copie e mude partes.')
    expect(html).toContain('Novo desenho')
    expect(html).not.toContain('sz-tool-band-start--faisca')
    expect(html).not.toContain('<img')
  })

  test('Construtor: o nível de cada ferramenta na faixa e o "Novo projeto"', () => {
    for (const [tool, level] of [
      ['estudio', 'Jogo 2D'],
      ['pinta', 'Completo'],
      ['molda', 'Intermediário'],
    ] as const) {
      const html = renderToStaticMarkup(
        <CreatorGalleryBandIntro tool={tool} visual="construtor" onStart={() => {}} />,
      )
      expect(html).toContain(`Na sua faixa: ${level}`)
      expect(html).toContain('Novo projeto')
    }
  })

  test('o bloco da Faísca abre pela miniatura e guarda as ações no "⋯" (fechado)', () => {
    const html = renderToStaticMarkup(
      <CreatorGalleryBlock
        name="gato"
        openLabel="Abrir gato"
        onOpen={() => {}}
        actions={[{ id: 'rename', label: 'Renomear', onSelect: () => {} }]}
      >
        <span>miniatura</span>
      </CreatorGalleryBlock>,
    )
    expect(html).toContain('aria-label="Abrir gato"')
    expect(html).toContain('aria-label="Mais para gato"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).not.toContain('Renomear')
  })

  test('a linha do Construtor mostra quando mudou', () => {
    const now = new Date(2026, 11, 11, 15).getTime()
    const html = renderToStaticMarkup(
      <CreatorGalleryRow
        name="Coleta"
        openLabel="Abrir Coleta"
        onOpen={() => {}}
        thumb={null}
        updatedAt={new Date(2026, 11, 10, 9).getTime()}
        now={now}
      />,
    )
    expect(html).toContain('Mudou ontem')
  })

  test('quando mudou e a ordem', () => {
    const now = new Date(2026, 11, 11, 15).getTime()
    expect(creatorGalleryWhen(new Date(2026, 11, 11, 8).getTime(), now)).toBe('hoje')
    expect(creatorGalleryWhen(new Date(2026, 11, 8, 8).getTime(), now)).toBe('há 3 dias')
    expect(creatorGalleryWhen(0, now)).toBe('')
    const items = [
      { name: 'b', updatedAt: 2 },
      { name: 'A', updatedAt: 3 },
      { name: 'c', updatedAt: 1 },
    ]
    const names = (order: 'recentes' | 'nome' | 'antigos') =>
      sortCreatorGallery(items, order, (item) => item).map((item) => item.name)
    expect(names('recentes')).toEqual(['A', 'b', 'c'])
    expect(names('nome')).toEqual(['A', 'b', 'c'])
    expect(names('antigos')).toEqual(['c', 'b', 'A'])
    expect(items.map((item) => item.name)).toEqual(['b', 'A', 'c'])
  })

  test('os alvos da faixa são de 56px ou mais (o "⋯", os itens dele e o começar)', () => {
    const bloco = (ancora: string) => {
      const i = css.indexOf(ancora)
      return css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i))
    }
    expect(bloco('.sz-tool-band-more {')).toContain('width: 3.5rem')
    expect(bloco('.sz-tool-band-more {')).toContain('height: 3.5rem')
    expect(bloco('.sz-tool-band-menu__item {')).toContain('min-height: 3.5rem')
    expect(bloco('.sz-tool-band-start {')).toContain('min-height: 3.5rem')
    expect(bloco('.sz-tool-band-start--faisca {')).toContain('min-height: 5rem')
    expect(bloco('.sz-tool-row__thumb {')).toContain('height: 4.5rem')
  })
})
