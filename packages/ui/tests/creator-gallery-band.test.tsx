import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { creatorGalleryLook } from '@sistemazero/core/creator-tools/band-visual'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  CREATOR_GALLERY_BAND_COPY,
  CREATOR_GALLERY_EMPTY,
  CreatorGalleryBandIntro,
  CreatorGalleryBlock,
  CreatorGalleryEmpty,
  CreatorGalleryMeta,
  CreatorGalleryRow,
  CreatorGalleryTable,
  creatorGalleryHasNewCard,
  creatorGalleryLayout,
  creatorGalleryListClass,
  creatorGalleryWhen,
  sortCreatorGallery,
} from '../src/components/ui/creator-gallery-band'
import { CreatorGalleryOrderChoice } from '../src/components/ui/creator-gallery-order'

const css = await Bun.file(join(import.meta.dir, '../src/styles/tool-chrome.css')).text()

describe('a tela inicial das ferramentas por faixa', () => {
  test('Faísca: o Zappy com uma frase e o botão de começar enorme de cada ferramenta', () => {
    for (const [tool, start] of [
      ['estudio', 'Criar um jogo'],
      ['pinta', 'Desenhar'],
      ['molda', 'Montar'],
      ['pensa', 'Nova ideia'],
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

  test('Faísca: a fala trocada e o "Ouvir" dentro do balão (o Pensa, 16/12/2026)', () => {
    const plain = renderToStaticMarkup(
      <CreatorGalleryBandIntro tool="pensa" visual="faisca" onStart={() => {}} />,
    )
    // Sem as props novas, a marcação de sempre: o balão é o <p> com a frase da faixa.
    expect(plain).toContain(
      `<p class="sz-tool-band-intro__bubble">${CREATOR_GALLERY_BAND_COPY.pensa.faisca.text}</p>`,
    )
    expect(plain).not.toContain('sz-tool-band-intro__bubble--say')
    const html = renderToStaticMarkup(
      <CreatorGalleryBandIntro
        tool="pensa"
        visual="faisca"
        onStart={() => {}}
        text="Vamos contar uma ideia?"
        say={<button type="button">Ouvir o Zappy</button>}
      />,
    )
    expect(html).toContain(
      '<div class="sz-tool-band-intro__bubble sz-tool-band-intro__bubble--say"><p>Vamos contar uma ideia?</p><button type="button">Ouvir o Zappy</button></div>',
    )
    expect(html).not.toContain(CREATOR_GALLERY_BAND_COPY.pensa.faisca.text)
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
    // As ações dos cartões (C3): o ícone com o nome embaixo, no alvo da ferramenta (o toque da
    // faixa; nunca menos de 44px com o dedo), e o secundário com o contorno e o degrau da faixa.
    expect(bloco('.sz-tool-act {')).toContain('min-height: var(--sz-tool-hit)')
    expect(css).toContain('[data-band] .sz-tool-bands :is(.sz-tool-band-more, .sz-tool-act)')
    // Rótulos dos filtros sem caixa-alta nas faixas.
    expect(bloco('[data-band] .sz-tool-chips > legend {')).toContain('text-transform: none')
  })

  test('as 7 faixas: bloco, tabela, portfólio e um só começo (o cartão "Novo" só sem faixa)', () => {
    const looks = AGE_BANDS.map((band) => creatorGalleryLook(band))
    expect(looks.map(creatorGalleryLayout)).toEqual([
      'block',
      'card',
      'row',
      'row',
      'card',
      'card',
      'row',
    ])
    expect(creatorGalleryListClass('visionario')).toContain('sz-tool-grid--portfolio')
    expect(creatorGalleryListClass('realizador')).toContain('sz-tool-table--tipo')
    for (const look of looks) expect(creatorGalleryHasNewCard(look)).toBe(false)
    expect(creatorGalleryHasNewCard(null)).toBe(true)
  })

  test('o estado vazio: o Zappy até o Inventor e só o texto do Arquiteto em diante', () => {
    const faisca = renderToStaticMarkup(<CreatorGalleryEmpty tool="pinta" look="faisca" />)
    expect(faisca).toContain('<img')
    expect(faisca).toContain('Toque em Desenhar e faça o primeiro!')
    const inventor = renderToStaticMarkup(
      <CreatorGalleryEmpty tool="pinta" look={creatorGalleryLook('inventor') ?? 'faisca'} />,
    )
    expect(inventor).toContain('<img')
    for (const look of ['arquiteto', 'visionario', 'realizador'] as const) {
      const html = renderToStaticMarkup(<CreatorGalleryEmpty tool="molda" look={look} />)
      expect(html).not.toContain('<img')
      expect(html).toContain('Criar novo')
    }
    // Cada frase cita o botão de começar daquela faixa.
    for (const tool of ['estudio', 'pinta', 'molda', 'pensa'] as const) {
      for (const look of ['faisca', 'explorador', 'construtor'] as const) {
        expect(CREATOR_GALLERY_EMPTY[tool][look][1]).toContain(
          CREATOR_GALLERY_BAND_COPY[tool][look].start,
        )
      }
    }
  })

  test('versões e "Publicado" só quando o dado existe', () => {
    expect(renderToStaticMarkup(<CreatorGalleryMeta />)).toBe('')
    expect(renderToStaticMarkup(<CreatorGalleryMeta versions={0} published={false} />)).toBe('')
    const html = renderToStaticMarkup(<CreatorGalleryMeta versions={3} />)
    expect(html).toContain('3 versões')
    expect(html).not.toContain('Publicado')
    expect(renderToStaticMarkup(<CreatorGalleryMeta versions={1} published />)).toContain(
      'Publicado',
    )
  })

  test('o "Ordenar" é a Escolha (botões com aria-pressed), sem lista nativa', () => {
    const html = renderToStaticMarkup(
      <CreatorGalleryOrderChoice value="nome" onChange={() => {}} />,
    )
    expect(html).not.toContain('<select')
    expect(html).toContain('Ordenar')
    expect(html).toContain('aria-pressed="true"')
    expect(html.match(/aria-pressed=/g)).toHaveLength(3)
  })

  test('a tabela do Realizador tem a coluna Tipo', () => {
    const html = renderToStaticMarkup(
      <CreatorGalleryTable label="Meus quadros" tipo>
        {null}
      </CreatorGalleryTable>,
    )
    expect(html).toContain('sz-tool-table--tipo')
    expect(html).toContain('>Tipo<')
    expect(
      renderToStaticMarkup(<CreatorGalleryTable label="x">{null}</CreatorGalleryTable>),
    ).not.toContain('Tipo')
  })

  test('na Faísca com a galeria vazia, o Zappy sai da abertura (fala o do estado vazio)', () => {
    const html = renderToStaticMarkup(
      <CreatorGalleryBandIntro tool="estudio" visual="faisca" zappy={false} onStart={() => {}} />,
    )
    expect(html).not.toContain('<img')
    expect(html).toContain('Criar um jogo')
  })
})
