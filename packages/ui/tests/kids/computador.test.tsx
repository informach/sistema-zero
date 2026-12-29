import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Folder, Table2 } from 'lucide-react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import {
  ArquivosEmFiguras,
  BarraDoComputador,
  Computador,
  eixoRedondo,
  ListaDeArquivos,
  PecaDoPc,
  PerguntaDoPc,
  Programa,
  ProgramasDaMesa,
} from '../../src/kids/computador'
import { inicial } from '../../src/kids/computador/oficina/partida'
import { Projeto } from '../../src/kids/computador/oficina/projeto'
import { lerPedido } from '../../src/kids/computador/oficina/quitanda'

const PROGRAMAS = [
  { id: 'arquivos', nome: 'Arquivos', icone: Folder, cor: 'azul' as const },
  { id: 'planilha', nome: 'Planilha', icone: Table2, cor: 'verde' as const },
]
const nada = () => {}

describe('o computador das atividades', () => {
  test('leva a faixa nele mesmo, porque o Admin e o Família o mostram fora do Kids', () => {
    const tela = html(
      <Computador faixa="explorador" barra={<i>barra</i>} embaixo={<i>pergunta</i>}>
        <i>mesa</i>
      </Computador>,
    )
    expect(tela).toMatch(
      /kz-computador[^>]*data-band="explorador"|data-band="explorador"[^>]*kz-computador/,
    )
    expect(tela.indexOf('mesa')).toBeLessThan(tela.indexOf('barra'))
    expect(tela.indexOf('barra')).toBeLessThan(tela.indexOf('pergunta'))
  })

  test('a barra diz quem está aberto e o estado da internet em palavras', () => {
    const barra = (internet: boolean | undefined) =>
      html(
        <BarraDoComputador
          programas={PROGRAMAS}
          abertos={['planilha']}
          atual="planilha"
          onAbrir={nada}
          menuAberto={false}
          onMenu={nada}
          internet={internet}
          ampliado={false}
          onAmpliar={nada}
        />,
      )
    expect(barra(true)).toContain('Internet ligada')
    expect(barra(false)).toContain('Sem internet')
    // Na Faísca a internet não aparece.
    expect(barra(undefined)).not.toMatch(/internet/i)
    expect(barra(true)).toContain('Planilha')
    expect(barra(true)).not.toContain('>Arquivos<')
  })

  test('cada programa da mesa tem nome, e o que serve ao passo da vez fica em destaque', () => {
    const mesa = html(<ProgramasDaMesa programas={PROGRAMAS} onAbrir={nada} sugerido="planilha" />)
    expect(mesa.match(/<button/g)).toHaveLength(2)
    expect(mesa.match(/data-destaque/g)).toHaveLength(1)
  })

  test('a janela sem Minimizar nem Aumentar mostra só Fechar', () => {
    const janela = html(
      <Programa programa={PROGRAMAS[0] as (typeof PROGRAMAS)[number]} emUso onFechar={nada}>
        dentro
      </Programa>,
    )
    expect(janela).toContain('aria-label="Fechar"')
    expect(janela).not.toContain('Minimizar')
    expect(janela).not.toContain('Aumentar')
  })

  test('o arquivo escolhido é dito também para quem não vê a cor', () => {
    const arquivos = [
      { id: 'a', nome: 'Mapa', tipo: 'texto' as const, escolhido: true, colunas: ['Texto'] },
      { id: 'b', nome: 'Fotos', tipo: 'pasta' as const, escolhido: false, colunas: ['Pasta'] },
    ]
    const comum = { rotulo: 'Arquivos em Este PC', arquivos, onEscolher: nada }
    for (const tela of [
      html(<ArquivosEmFiguras {...comum} />),
      html(<ListaDeArquivos {...comum} colunas={['Nome', 'Tipo']} />),
    ]) {
      expect(tela.match(/aria-pressed="true"/g)).toHaveLength(1)
      expect(tela).toContain('aria-label="Arquivos em Este PC"')
    }
  })

  test('a peça sem toque não é botão, e a resposta que não serviu fica marcada', () => {
    expect(html(<PecaDoPc nome="Sol" />)).not.toContain('<button')
    const pergunta = html(
      <PerguntaDoPc
        pergunta="Quantos votos?"
        respostas={[{ texto: '14' }, { texto: '16' }]}
        escolhida="14"
        resposta="quase"
        onEscolher={nada}
      />,
    )
    expect(pergunta).toMatch(
      /aria-pressed="true"[^>]*data-resposta="quase"|data-resposta="quase"[^>]*aria-pressed="true"/,
    )
  })

  test('o eixo do gráfico começa no zero e anda em passos redondos', () => {
    expect(eixoRedondo(0, 7)[0]).toBe(0)
    const eixo = eixoRedondo(0, 60)
    expect(eixo.at(-1)).toBeGreaterThanOrEqual(60)
    expect(new Set(eixo.slice(1).map((n, i) => n - (eixo[i] ?? 0))).size).toBe(1)
  })
})

test('o visual do computador sai da régua: letra, canto e altura vêm das variáveis da faixa', () => {
  for (const arquivo of ['moldura.css', 'programas.css']) {
    const css = readFileSync(join(import.meta.dir, '../../src/kids/computador', arquivo), 'utf8')
    // Letra em medida fixa deixaria uma faixa maior ou menor que as outras. O gráfico é um desenho com
    // medida própria: lá o que vale é não descer de 16 px.
    for (const [, seletor = '', regra = ''] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
      for (const [, letra = '', medida = ''] of regra.matchAll(/font-size:\s*([\d.]+)(px|rem)/g)) {
        expect(`${seletor.trim()}: ${letra}${medida}`).toContain('.kz-grafico-do-pc')
        expect(Number(letra)).toBeGreaterThanOrEqual(16)
      }
    expect([...css.matchAll(/font-family:(?!\s*var\()/g)].map(([m]) => m)).toEqual([])
  }
})

test('o Zappy agrupa as frutas repetidas ao ler cada pedido', () => {
  expect(lerPedido(['maçã', 'maçã', 'maçã'])).toBe('Quero três maçãs!')
  expect(lerPedido(['uva', 'banana', 'uva'])).toBe('Quero dois cachos de uvas e uma banana!')
  expect(lerPedido(['maçã', 'banana', 'uva'])).toBe('Quero uma fruta de cada tipo!')
})

test('a oficina do Inventor mostra e lê a mesma resposta da rodada da aula', () => {
  // Os dias 0 a 2 são da partida livre. O dia 3 já usa outro protótipo.
  for (const dia of [0, 3, 4, 5, 30, 54]) {
    let fala = ''
    const tela = html(
      <Projeto
        faixa="inventor"
        ativo
        dados={{ ...inicial('inventor'), dia, etapa: 'resultado' }}
        imagens={{ happy: '/a', celebrating: '/b', thinking: '/c', speaking: '/d' }}
        ouvir={(texto) => {
          fala = texto
          return null
        }}
        bip={nada}
        proximo={nada}
        atualiza={nada}
      />,
    )
    expect(fala).toContain(dia === 0 ? 'mochila' : 'Agora funciona para mim')
    expect(tela).toContain(fala)
  }
})
