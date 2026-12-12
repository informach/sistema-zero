import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { Hand } from 'lucide-react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  Dias,
  diaPorExtenso,
  Escolha,
  faixaPequena,
  Interruptor,
  jeitoDoIcone,
  LinhaInterruptor,
  ListaDaEscolha,
  proximosDias,
  tocarDia,
} from '../src/components/ui/band-controls'

const nada = () => {}
const AGE = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const

describe('Interruptor', () => {
  test('é um switch de verdade, com o estado escrito só na Faísca e no Explorador', () => {
    for (const faixa of AGE) {
      const html = renderToStaticMarkup(
        <Interruptor ligado nome="Botões maiores" faixa={faixa} onMudar={nada} />,
      )
      expect(html).toContain('role="switch"')
      expect(html).toContain('aria-checked="true"')
      expect(html).toContain('aria-label="Botões maiores"')
      expect(html).toContain(`data-faixa="${faixa}"`)
      expect(html.includes('>Ligado<')).toBe(faixaPequena(faixa))
    }
    const desligado = renderToStaticMarkup(
      <Interruptor ligado={false} nome="x" faixa="explorador" onMudar={nada} />,
    )
    expect(desligado).toContain('>Desligado<')
    expect(desligado).toContain('data-on="false"')
  })

  test('a linha dá nome e frase ao interruptor e muda o jeito do ícone por faixa', () => {
    const html = renderToStaticMarkup(
      <LinhaInterruptor
        icone={<Hand />}
        cor="#1b5cf3"
        titulo="Botões maiores"
        frase="Os botões ficam maiores."
        ligado={false}
        faixa="arquiteto"
        onMudar={nada}
      />,
    )
    const rotulo = /aria-labelledby="([^"]+)"/.exec(html)?.[1]
    const descricao = /aria-describedby="([^"]+)"/.exec(html)?.[1]
    expect(html).toContain(`id="${rotulo}">Botões maiores</b>`)
    expect(html).toContain(`id="${descricao}">Os botões ficam maiores.</small>`)
    expect(html).toContain('data-jeito="marcador"')
    expect(html).toContain('sz-op-linha__marcador')
    expect(jeitoDoIcone('faisca')).toBe('ladrilho')
    expect(jeitoDoIcone('inventor')).toBe('ladrilho')
    expect(jeitoDoIcone('visionario')).toBe('marcador')
    expect(jeitoDoIcone('realizador')).toBe('traco')
    expect(jeitoDoIcone(null)).toBe('traco')
  })
})

describe('Escolha', () => {
  const duas = [
    { valor: 'guided', rotulo: 'Uma proposta', icone: <Hand />, cor: '#0b7a54' },
    { valor: 'explore', rotulo: 'Minhas criações', icone: <Hand />, cor: '#6d3bf5' },
  ] as const

  test('até 4 opções: botões lado a lado com aria-pressed; cartões só na Faísca e no Explorador', () => {
    for (const faixa of AGE) {
      const html = renderToStaticMarkup(
        <Escolha
          rotulo="Ao abrir o Início"
          opcoes={duas}
          valor="guided"
          faixa={faixa}
          onMudar={nada}
        />,
      )
      expect(html).toContain('role="group"')
      expect(html.match(/aria-pressed="true"/g)?.length).toBe(1)
      expect(html.match(/aria-pressed="false"/g)?.length).toBe(1)
      expect(html.includes('data-cartoes="true"')).toBe(faixaPequena(faixa))
      expect(html).not.toContain('listbox')
    }
  })

  test('mais de 4 opções vira a lista que abre por baixo', () => {
    const muitas = ['a', 'b', 'c', 'd', 'e'].map((valor) => ({ valor, rotulo: `Opção ${valor}` }))
    const html = renderToStaticMarkup(
      <Escolha rotulo="Cor" opcoes={muitas} valor="c" onMudar={nada} />,
    )
    expect(html).toContain('aria-haspopup="listbox"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('role="listbox"')
    expect(html.match(/role="option"/g)?.length).toBe(5)
    expect(html).toContain('aria-selected="true"')
    // O botão mostra a opção marcada e a lista começa fechada.
    expect(html).toContain('<b>Opção c</b>')
    expect(html).toMatch(/role="listbox"[^>]*hidden=""|hidden=""[^>]*role="listbox"/)
  })
})

describe('Dias', () => {
  const hoje = new Date(2027, 2, 11) // quinta, 11 de março de 2027

  test('a fila dos próximos 14 dias, com o dia por extenso como nome', () => {
    const dias = proximosDias(hoje, 14)
    expect(dias).toHaveLength(14)
    expect(dias[0]).toBe('2027-03-11')
    expect(dias[13]).toBe('2027-03-24')
    expect(diaPorExtenso('2027-03-13')).toBe('sábado, 13 de março')
    // A virada do mês também.
    expect(proximosDias(new Date(2027, 0, 30), 3)).toEqual([
      '2027-01-30',
      '2027-01-31',
      '2027-02-01',
    ])
  })

  test('tocar marca o começo, depois o fim; antes do começo, os dois trocam; o terceiro recomeça', () => {
    let periodo = tocarDia({ inicio: null, fim: null }, '2027-03-15')
    expect(periodo).toEqual({ inicio: '2027-03-15', fim: null })
    expect(tocarDia(periodo, '2027-03-13')).toEqual({ inicio: '2027-03-13', fim: '2027-03-15' })
    periodo = tocarDia(periodo, '2027-03-16')
    expect(periodo).toEqual({ inicio: '2027-03-15', fim: '2027-03-16' })
    expect(tocarDia(periodo, '2027-03-20')).toEqual({ inicio: '2027-03-20', fim: null })
  })

  test('as pontas e o meio ficam marcados (aria-pressed) e o resto não', () => {
    const html = renderToStaticMarkup(
      <Dias
        rotulo="Próximos 14 dias"
        hoje={hoje}
        periodo={{ inicio: '2027-03-13', fim: '2027-03-16' }}
        faixa="faisca"
        onMudar={nada}
      />,
    )
    expect(html.match(/data-ponta="true"/g)?.length).toBe(2)
    expect(html.match(/data-meio="true"/g)?.length).toBe(2)
    expect(html.match(/aria-pressed="true"/g)?.length).toBe(4)
    expect(html.match(/aria-pressed="false"/g)?.length).toBe(10)
    expect(html).toContain('aria-label="sábado, 13 de março"')
  })
})

describe('band-controls.css', () => {
  test('chega pelo tool-chrome, numa camada components, e lê os tokens da faixa', async () => {
    const chrome = await Bun.file(join(import.meta.dir, '../src/styles/tool-chrome.css')).text()
    expect(chrome).toContain('@import "./band-controls.css";')
    const css = (
      await Bun.file(join(import.meta.dir, '../src/styles/band-controls.css')).text()
    ).replace(/\/\*[\s\S]*?\*\//g, '')
    expect(css.match(/@layer components \{/g)?.length).toBe(1)
    for (const token of ['--fx-int-w', '--fx-int-h', '--fx-toque', '--fx-raio', '--fx-relevo'])
      expect(css).toContain(`var(${token}`)
    expect(css).not.toContain('!important')
    expect(css).not.toContain('in oklch')
  })
})

describe('a lista que é uma ação (C4)', () => {
  test('sem valor, o botão mostra o convite de quem chama (o "Mover para grupo…" do Molda)', () => {
    const html = renderToStaticMarkup(
      <ListaDaEscolha
        rotulo="Mover para grupo"
        rotuloOculto
        vazio="Mover para grupo…"
        valor={null}
        onMudar={nada}
        opcoes={[{ valor: 'root', rotulo: 'Fora dos grupos' }]}
      />,
    )
    expect(html).toContain('Mover para grupo…')
    expect(html).not.toContain('Escolha uma opção')
    expect(html).not.toContain('<select')
  })
})
