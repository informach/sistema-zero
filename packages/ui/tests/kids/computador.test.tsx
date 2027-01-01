import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  cestaPedida,
  combinadoDaOficina,
  diaDaOficina,
  inicioDaOficina,
  praticaDaOficina,
  prototipo,
  resolveuNoDia,
} from '@sistemazero/core/activity-games/oficina'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands/vocabulary'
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
import { retomarPartida } from '../../src/kids/computador/oficina'
import { FiguraDaOpcao, temFigura } from '../../src/kids/computador/oficina/produtos'
import { RodadaDaOficina } from '../../src/kids/computador/oficina/rodada'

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

const daOficina = (faixa: AgeBand, dia: number, valor: string, resultado?: 'certa' | 'quase') =>
  html(
    <RodadaDaOficina
      faixa={faixa}
      dia={dia}
      valor={valor}
      resultado={resultado}
      imagens={{ happy: '/feliz', celebrating: '/festa' }}
      onEscolher={nada}
    />,
  )
/** Uma resposta certa da primeira rodada de cada faixa. */
const certaDe = (faixa: AgeBand) =>
  [
    cestaPedida(0).join(','),
    'maçã,banana',
    '10,3,0',
    '60,5,0',
    ...Array.from({ length: 9 }, (_, i) => `${Math.floor(i / 3)},${i % 3}`),
  ].find((valor) => resolveuNoDia(faixa, 0, valor)) ?? ''

test('a rodada da Oficina só marca o combinado depois do Conferir, com tudo ainda na tela', () => {
  for (const faixa of AGE_BANDS) {
    const valor = certaDe(faixa)
    expect(valor, faixa).not.toBe('')
    const aberta = daOficina(faixa, 0, valor)
    expect(aberta, faixa).not.toContain('data-estado')
    const certa = daOficina(faixa, 0, valor, 'certa')
    expect(certa, faixa).not.toContain('data-estado="rever"')
    expect(certa, faixa).not.toContain('Reveja')
    for (const { texto } of combinadoDaOficina(faixa, 0, valor)) {
      // No Construtor, a previsão, a meta e o caixa ocupam o lugar do combinado até o Conferir.
      if (faixa !== 'construtor') expect(aberta, faixa).toContain(texto)
      expect(certa, faixa).toContain(texto)
    }
    const errada = daOficina(faixa, 0, inicioDaOficina(faixa, 0), 'quase')
    if (faixa !== 'faisca') expect(errada, faixa).toContain('Reveja')
    for (const tela of [aberta, certa, errada])
      expect(tela, faixa).not.toMatch(/NaN|undefined|\[object/)
  }
})

test('cada opção do Inventor tem figura, e cada protótipo tem desenho', () => {
  for (let dia = 0; dia < 57; dia++) {
    const { titulo, opcoes } = prototipo(dia)
    if (dia >= 3) expect(temFigura(titulo, opcoes.flat()), titulo).toBe(true)
    opcoes.forEach((nomes, grupo) => {
      nomes.forEach((nome, i) => {
        const figura = html(
          <FiguraDaOpcao dia={dia} grupo={grupo === 0 ? 0 : 1} i={i} nome={nome} />,
        )
        expect(figura, `${titulo}: ${nome}`).toContain('<svg')
      })
    })
  }
})

test('a Oficina do Meu Computador retoma as três rodadas e ignora o que não é desta faixa', () => {
  const guardado = JSON.stringify({
    rodada: 2,
    escolhas: ['10,3,0', 'maçã', '4,3,0'],
    certas: [true, 'sim', false],
  })
  const partida = retomarPartida('construtor', guardado)
  expect(partida.rodada).toBe(2)
  expect(partida.escolhas).toEqual([['10,3,0'], [inicioDaOficina('construtor', 1)], ['4,3,0']])
  expect(partida.certas).toEqual([true, false, false])
  for (const ruim of [null, '', '{', 'null', '[]', '{"rodada":9}'])
    expect(retomarPartida('faisca', ruim).rodada).toBe(0)
})

for (const faixa of AGE_BANDS) {
  test(`${faixa}: cada prática guiada tem cenário e conserva os controles e a resposta após a conferência`, () => {
    const tipos = new Set<string>()
    for (let dia = 60; dia < 117; dia++) {
      const t = praticaDaOficina(faixa, dia)
      if (!t) continue
      tipos.add(t.tipo)
      const aberta = daOficina(faixa, dia, inicioDaOficina(faixa, dia))
      expect(aberta).toMatch(/kz-ofi-(feira|ilustracao|grafico)/)
      expect(aberta).not.toContain('undefined')
      expect(aberta).not.toContain('data-certo')
      if (t.tipo === 'medir') {
        expect(aberta).toContain('kz-ofi-medida')
        expect(aberta).not.toContain('kz-ofi-destinos')
      } else {
        expect(aberta).toContain('kz-ofi-opcoes')
      }
      if (t.previsao)
        for (const { preco, usos } of t.previsao) {
          expect(aberta).toContain(`<b>${usos}</b>`)
          expect(aberta).toContain(`<strong>R$ ${preco}</strong>`)
        }
      const certa = daOficina(faixa, dia, t.meta.join(','), 'certa')
      expect(certa).not.toContain('data-rever')
      if (t.tipo !== 'medir' && t.tipo !== 'escolher')
        expect(certa.match(/data-certo=/g)).toHaveLength(t.meta.length)
    }
    expect(tipos.size).toBeGreaterThan(0)
  })
}

test('as ilustrações das encomendas, dos serviços e da previsão já aparecem antes de escolher', () => {
  for (const [faixa, scenario, round, pratica, tema] of [
    ['arquiteto', 15, 3, undefined, 'cadernos'],
    ['arquiteto', 16, 3, undefined, 'cadernos'],
    ['arquiteto', 17, 3, undefined, 'cadernos'],
    ['arquiteto', 18, 3, undefined, 'cadernos'],
    ['realizador', 16, 3, undefined, 'catalogo'],
    ['realizador', 17, 3, undefined, 'identidade'],
    ['realizador', 18, 3, undefined, 'campanha'],
    ['realizador', 0, 2, undefined, 'fotos'],
    ['visionario', 10, 1, true, 'copos'],
    ['visionario', 10, 2, true, 'copos'],
    ['visionario', 2, 1, true, 'copos'],
    ['visionario', 10, 3, true, 'copos'],
    ['visionario', 1, 1, true, 'copos'],
    ['visionario', 2, 2, true, 'copos'],
    ['visionario', 2, 3, true, 'copos'],
  ] as const) {
    const dia = diaDaOficina({ scenario, round, pratica })
    const tela = daOficina(faixa, dia, inicioDaOficina(faixa, dia))
    expect(tela, faixa + ' ' + scenario + ' ' + round).toContain(`data-tema="${tema}"`)
  }
})
