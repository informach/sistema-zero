import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { CreatorGalleryCard } from '../src/components/kids/creator-gallery-card'
import { FaiscaBloco } from '../src/components/kids/faisca/faisca-parts'

/**
 * Marco C (C2b): nos cartões e blocos de ENTRAR a seta virou a mãozinha (`Pointer`): o bloco da
 * Faísca (Início, Criar, Meu espaço), os cartões das galerias do Criar e o "Meu acervo" do Início
 * do Explorador ao Inventor. As listas em linhas continuam com a setinha.
 */
describe('a mãozinha de entrar', () => {
  test('o bloco de cor da Faísca', () => {
    const html = renderToStaticMarkup(
      <FaiscaBloco href="/trilhas" parte="aprender" titulo="Aprender" desenho={<span />} />,
    )
    expect(html).toContain('lucide-pointer')
    expect(html).not.toContain('lucide-arrow-right')
  })

  test('os cartões das galerias do Criar, com e sem faixa', () => {
    for (const visual of ['construtor', null] as const) {
      const html = renderToStaticMarkup(
        <CreatorGalleryCard id="pinta" title="Pinta" linkLabel="Abrir o Pinta" visual={visual}>
          <p>Desenhos</p>
        </CreatorGalleryCard>,
      )
      expect([visual, html.includes('lucide-pointer')]).toEqual([visual, true])
      expect([visual, html.includes('lucide-chevron-right')]).toEqual([visual, false])
    }
  })

  test('o Início do Explorador ao Inventor não tem mais a seta de entrar', () => {
    const fonte = readFileSync(
      join(import.meta.dir, '..', 'src', 'components', 'kids', 'explorador', 'explorador-home.tsx'),
      'utf8',
    )
    expect(fonte.includes('ChevronRight')).toBe(false)
    expect(fonte).toContain('<Pointer')
  })
})
