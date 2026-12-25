import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { ToolArt } from '../src/components/kids/tool-art'

/**
 * Marco C (C7): a imagem representativa aprovada de cada ferramenta nos cartões e blocos de ENTRAR
 * (Criar e Início de todas as faixas) e onde a ferramenta é figura num ladrilho claro. O menu
 * lateral continua com os ícones de linha.
 */
const FERRAMENTAS = ['pinta', 'molda', 'estudio-completo', 'pensa'] as const
const raiz = join(import.meta.dir, '..', 'src')
const ler = (arquivo: string) => readFileSync(join(raiz, arquivo), 'utf8')

describe('a imagem de cada ferramenta', () => {
  test('um SVG 100×100 decorativo, com as cores aprovadas', () => {
    const cores = {
      pinta: '#6C3AF5',
      molda: '#3ED1BF',
      'estudio-completo': '#0D64FF',
      pensa: '#FCB005',
    }
    for (const tool of FERRAMENTAS) {
      const html = renderToStaticMarkup(<ToolArt tool={tool} className="size-10" />)
      expect(html).toContain('viewBox="0 0 100 100"')
      expect(html).toContain('aria-hidden="true"')
      expect(html).toContain(`data-tool-art="${tool}"`)
      expect(html).toContain(cores[tool])
    }
  })

  test('o Início e o Criar das outras faixas usam a imagem; o menu do lado não', () => {
    for (const arquivo of [
      'components/kids/home/faisca-home.tsx',
      'components/kids/explorador/explorador-home.tsx',
      'components/kids/criar/escolhas.tsx',
      'components/kids/criar/cartao-da-criacao.tsx',
      'components/kids/criar/por-ferramenta.tsx',
    ])
      expect([arquivo, ler(arquivo).includes('<ToolArt')]).toEqual([arquivo, true])
    const menu = 'components/kids/moldura/menu-lateral.tsx'
    expect([menu, ler(menu).includes('ToolArt')]).toEqual([menu, false])
  })
})
