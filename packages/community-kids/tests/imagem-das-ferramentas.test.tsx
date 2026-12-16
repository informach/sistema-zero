import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { MiniaturaDoTrabalho } from '../src/components/kids/archive-items'
import { FaiscaEscolhas, FaiscaFerramentas } from '../src/components/kids/faisca/faisca-criar'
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

  test('os blocos e os cartões do Criar da Faísca e do Explorador usam a imagem', () => {
    const ferramentas = FERRAMENTAS.map((id) => ({ id, nome: id, frase: 'f', href: `/${id}` }))
    const escolhas = FERRAMENTAS.map((id) => ({
      id,
      frase: 'f',
      estado: { tipo: 'abre' as const, href: `/${id}` },
    }))
    for (const [faixa, html] of [
      ['faisca', renderToStaticMarkup(<FaiscaEscolhas escolhas={escolhas} />)],
      ['explorador', renderToStaticMarkup(<FaiscaFerramentas ferramentas={ferramentas} />)],
    ] as const) {
      for (const tool of FERRAMENTAS)
        expect([faixa, tool, html.includes(`data-tool-art="${tool}"`)]).toEqual([faixa, tool, true])
      expect(html).not.toContain('lucide-pencil')
      // Só a imagem da ferramenta (12/12): sem as bolinhas de tinta, o gato e a estrela ao lado,
      // num ladrilho branco sem relevo.
      expect(html.includes('<img')).toBe(false)
      expect(html.includes('rounded-full')).toBe(false)
      expect(html.match(/fx-peca fx-peca--plana/g)?.length).toBe(FERRAMENTAS.length)
    }
  })

  test('o trabalho sem miniatura mostra a imagem da ferramenta num ladrilho claro', () => {
    const html = renderToStaticMarkup(<MiniaturaDoTrabalho thumb={null} tool="molda" />)
    expect(html).toContain('data-tool-art="molda"')
  })

  test('o Início e o Criar das outras faixas usam a imagem; o menu não', () => {
    for (const arquivo of [
      'components/kids/home/faisca-home.tsx',
      'components/kids/explorador/explorador-home.tsx',
      'app/(app)/criar/page.tsx',
      'components/kids/arquiteto/arquiteto-criacoes.tsx',
    ])
      expect([arquivo, ler(arquivo).includes('<ToolArt')]).toEqual([arquivo, true])
    for (const arquivo of ['components/kids/app-sidebar.tsx', 'components/kids/mobile-nav.tsx'])
      expect([arquivo, ler(arquivo).includes('ToolArt')]).toEqual([arquivo, false])
  })
})
