import { describe, expect, test } from 'bun:test'
import { JEITO_PREDICTION_SCENE_IDS } from '@sistemazero/core/learning'
import {
  JEITO_SCENE_IDS,
  type JeitoSceneId,
  openScene,
  type SceneAction,
  type SceneState,
  stepScene,
} from '@sistemazero/core/learning/scene'
import { renderToStaticMarkup } from 'react-dom/server'
import { CAMINHOS_LIVRES_JEITO } from '../../core/tests/fixtures/caminhos-livres/jeito'
import { scenePaths } from '../../core/tests/fixtures/exploration-paths'
import { JeitoQuizScene } from '../src/components/quiz-jeito-scene'
import {
  LARGURA_MEDIA_DA_LETRA,
  LarguraConhecidaDaCena,
  SCENE_VIEW,
} from '../src/components/scene-canvas'
import { TELAS_DO_JEITO } from '../src/components/scene-jeito'

/**
 * Os textos dos palcos `jeito-*` não batem um no outro nem saem do desenho, no celular e no
 * computador (C14 do full review de O Jogo do Meu Jeito, 30/11/2026).
 *
 * ⚠️ No celular (palco de 314px, a escala ~0,56) a letra cresce até o piso de 12px na tela, ~21
 * unidades do desenho, e os rótulos pensados para a coluna do computador encavalavam ("Mural ·
 * versão 2" em cima de "Atualizado", "Prévia" em cima de "tocando: 8 por segundo", "minha-pedra ·
 * 128 por 64" dentro do jogo, a legenda da folha para fora do desenho). Cada palco decide o que muda
 * pelo `palco.estreito`.
 *
 * A caixa de cada `<text>` é a ESTIMATIVA do palco (`LARGURA_MEDIA_DA_LETRA` por letra, folgada) e a
 * altura das maiúsculas e das descidas; o que só o layout mede (a letra de verdade, o desenho em
 * volta) foi conferido no navegador a 390px (fotos de cada palco e de cada cena de previsão).
 * ⚠️ O leitor só entende `<text>` com `x`/`y` absolutos: um texto dentro de `<g transform>` ou de um
 * `<svg>` aninhado reprova aqui, para ninguém escapar da conta sem querer.
 */

const LARGURAS = { celular: 314, computador: 524 } as const

type Caixa = { texto: string; x0: number; x1: number; y0: number; y1: number }

const ENTIDADES: Record<string, string> = {
  '&amp;': '&',
  '&quot;': '"',
  '&#x27;': "'",
  '&lt;': '<',
  '&gt;': '>',
}

/** As caixas dos `<text>` de cada `<svg>` de palco (os que têm `data-largura-do-desenho`). */
function caixasDosPalcos(html: string): { view: { w: number; h: number }; caixas: Caixa[] }[] {
  const palcos: { view: { w: number; h: number }; caixas: Caixa[] }[] = []
  const pilha: { tag: string; transformado: boolean }[] = []
  let atual: { view: { w: number; h: number }; caixas: Caixa[] } | null = null
  const marca = /<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>|([^<]+)/g
  let texto: { attrs: string; conteudo: string } | null = null
  for (const m of html.matchAll(marca)) {
    if (m[5] !== undefined) {
      if (texto) texto.conteudo += m[5]
      continue
    }
    const [, fecha, tag = '', attrs = '', vazio] = m
    if (fecha) {
      if (tag === 'text' && texto && atual) {
        const at = (nome: string) => texto?.attrs.match(new RegExp(` ${nome}="([^"]*)"`))?.[1]
        const conteudo = texto.conteudo.replace(/&[#\w]+;/g, (e) => ENTIDADES[e] ?? e).trim()
        const x = Number(at('x'))
        const y = Number(at('y'))
        const tamanho = Number(at('font-size'))
        const largura = [...conteudo].length * tamanho * LARGURA_MEDIA_DA_LETRA
        const ancora = at('text-anchor')
        const x0 = ancora === 'middle' ? x - largura / 2 : ancora === 'end' ? x - largura : x
        if (conteudo)
          atual.caixas.push({
            texto: conteudo,
            x0,
            x1: x0 + largura,
            y0: y - tamanho * 0.72,
            y1: y + tamanho * 0.2,
          })
        texto = null
      }
      const topo = pilha.pop()
      if (topo?.tag === 'svg' && pilha.every((p) => p.tag !== 'svg')) atual = null
      continue
    }
    if (vazio) continue
    const dentroDeTransform = pilha.some((p) => p.transformado)
    if (tag === 'svg' && attrs.includes('data-largura-do-desenho')) {
      const [, , w = '0', h = '0'] = attrs.match(/viewBox="([^"]*)"/)?.[1]?.split(' ') ?? []
      atual = { view: { w: Number(w), h: Number(h) }, caixas: [] }
      palcos.push(atual)
    } else if (tag === 'text') {
      expect(dentroDeTransform, `<text> dentro de transform ou de <svg> aninhado`).toBe(false)
      texto = { attrs, conteudo: '' }
    }
    pilha.push({
      tag,
      transformado:
        / transform="/.test(attrs) || (tag === 'svg' && !attrs.includes('data-largura-do-desenho')),
    })
  }
  return palcos
}

/** Estados que os caminhos não passam: o Quadro 64 (o corte maior que a imagem) com a caixa à vista. */
const QUADRO_64: SceneAction[] = [
  { type: 'jeito-folha-carregar', quadro: 64 },
  { type: 'jeito-folha-animar', on: true },
  { type: 'jeito-folha-caixa', on: true },
]
const EXTRAS: Partial<Record<JeitoSceneId, SceneAction[][]>> = {
  'jeito-folha-quadros': [QUADRO_64],
}

function estados(cena: JeitoSceneId): SceneState[] {
  const start = { scene: cena } as const
  const lista: SceneState[] = []
  for (const caminho of [
    scenePaths[cena],
    CAMINHOS_LIVRES_JEITO[cena] ?? [],
    ...(EXTRAS[cena] ?? []),
  ]) {
    let s = openScene(start)
    lista.push(s)
    for (const a of caminho) {
      s = stepScene(start, s, a)
      lista.push(s)
    }
  }
  return lista
}

function conferir(nome: string, html: string) {
  const palcos = caixasDosPalcos(html)
  expect(palcos.length, nome).toBeGreaterThan(0)
  // Anti-vácuo: o leitor achou os rótulos do palco (todo palco jeito-* escreve pelo menos três).
  expect(palcos[0]?.caixas.length ?? 0, nome).toBeGreaterThanOrEqual(3)
  for (const { view, caixas } of palcos) {
    expect(view).toEqual({ w: SCENE_VIEW.w, h: SCENE_VIEW.h })
    for (const c of caixas) {
      const dentro = c.x0 >= 0 && c.x1 <= view.w && c.y0 >= 0 && c.y1 <= view.h
      expect(dentro, `${nome}: "${c.texto}" sai do desenho`).toBe(true)
    }
    for (let i = 0; i < caixas.length; i++)
      for (let j = i + 1; j < caixas.length; j++) {
        const a = caixas[i] as Caixa
        const b = caixas[j] as Caixa
        const bate =
          Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) + 1 &&
          Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0) + 1
        expect(bate, `${nome}: "${a.texto}" bate em "${b.texto}"`).toBe(false)
      }
  }
}

describe('⭐ os textos dos palcos jeito-* cabem, no celular e no computador', () => {
  for (const [janela, largura] of Object.entries(LARGURAS)) {
    test.each([...JEITO_SCENE_IDS])(`%s, no ${janela}`, (cena) => {
      const { Palco } = TELAS_DO_JEITO[cena]
      for (const [i, s] of estados(cena).entries())
        conferir(
          `${cena} #${i} (${largura}px)`,
          renderToStaticMarkup(
            <LarguraConhecidaDaCena.Provider value={largura}>
              <Palco state={s} />
            </LarguraConhecidaDaCena.Provider>,
          ),
        )
    })
    test(`as cenas de previsão, no ${janela}`, () => {
      for (const q of JEITO_PREDICTION_SCENE_IDS)
        for (const result of [false, true])
          conferir(
            `${q} ${result ? 'depois' : 'antes'} (${largura}px)`,
            renderToStaticMarkup(
              <LarguraConhecidaDaCena.Provider value={largura}>
                <JeitoQuizScene scene={q} result={result} />
              </LarguraConhecidaDaCena.Provider>,
            ),
          )
    })
  }

  // O painel de início, vitória e derrota da tela de partida (Aulas 1 e 8) não cobre os corações
  // das vidas: centrado, ele subia por cima deles no celular (01/12/2026).
  test.each(
    Object.entries(LARGURAS),
  )('o painel da partida não cobre os corações (%s)', (_j, largura) => {
    const num = (texto: string, nome: string) =>
      Number(texto.match(new RegExp(` ${nome}="([^"]*)"`))?.[1])
    let paineis = 0
    const conferirHtml = (nome: string, html: string) => {
      let pe = Number.NaN
      for (const m of html.matchAll(
        /<g data-coracoes="[^"]*" data-pe-dos-coracoes="([^"]*)"|<g data-painel="([^"]*)" data-pe-do-jogo="([^"]*)"><rect data-painel-fundo[^>]*>/g,
      )) {
        if (m[1] !== undefined) {
          pe = Number(m[1])
          continue
        }
        paineis++
        const topo = num(m[0], 'y')
        const fundo = topo + num(m[0], 'height')
        expect(Number.isFinite(pe) && Number.isFinite(topo), nome).toBe(true)
        expect(topo, `${nome}: o painel ${m[2]} cobre os corações`).toBeGreaterThan(pe)
        expect(fundo, `${nome}: o painel ${m[2]} sai do jogo`).toBeLessThanOrEqual(
          Number(m[3]) + 0.01,
        )
      }
    }
    for (const cena of ['jeito-aparencia-regra', 'jeito-versao-publicada'] as const) {
      const { Palco } = TELAS_DO_JEITO[cena]
      for (const [i, s] of estados(cena).entries())
        conferirHtml(
          `${cena} #${i}`,
          renderToStaticMarkup(
            <LarguraConhecidaDaCena.Provider value={largura}>
              <Palco state={s} />
            </LarguraConhecidaDaCena.Provider>,
          ),
        )
    }
    for (const q of JEITO_PREDICTION_SCENE_IDS)
      for (const result of [false, true])
        conferirHtml(
          `${q} ${result ? 'depois' : 'antes'}`,
          renderToStaticMarkup(
            <LarguraConhecidaDaCena.Provider value={largura}>
              <JeitoQuizScene scene={q} result={result} />
            </LarguraConhecidaDaCena.Provider>,
          ),
        )
    // Anti-vácuo: os painéis de início, vitória e derrota foram encontrados.
    expect(paineis).toBeGreaterThan(5)
  })

  test.each(
    Object.entries(LARGURAS),
  )('o corte do Quadro 64 não risca a legenda da fila (%s)', (_j, largura) => {
    const start = { scene: 'jeito-folha-quadros' } as const
    const s = QUADRO_64.reduce((e, a) => stepScene(start, e, a), openScene(start))
    const { Palco } = TELAS_DO_JEITO['jeito-folha-quadros']
    const html = renderToStaticMarkup(
      <LarguraConhecidaDaCena.Provider value={largura}>
        <Palco state={s} />
      </LarguraConhecidaDaCena.Provider>,
    )
    const corte = html.match(/<rect data-corte="1"[^>]*>/)?.[0] ?? ''
    const num = (tag: string, nome: string) =>
      Number(tag.match(new RegExp(` ${nome}="([^"]*)"`))?.[1])
    const fundoDoCorte = num(corte, 'y') + num(corte, 'height')
    const legenda = html.match(/<g data-fila-de-quadros="1"><text[^>]*>/)?.[0] ?? ''
    const topoDaLegenda = num(legenda, 'y') - num(legenda, 'font-size') * 0.72
    expect(Number.isFinite(fundoDoCorte) && Number.isFinite(topoDaLegenda)).toBe(true)
    expect(fundoDoCorte).toBeLessThan(topoDaLegenda)
  })

  test('anti-vácuo: dois rótulos encavalados reprovam, e o leitor acha os textos', () => {
    const html = (y: number) =>
      `<svg data-largura-do-desenho="314" viewBox="0 0 560 300"><text x="10" y="40" font-size="21.5">Mural · versão 2</text><text x="150" y="${y}" font-size="21.5">Atualizado</text><text x="300" y="250" font-size="21.5">projeto</text></svg>`
    const [palco] = caixasDosPalcos(html(40))
    expect(palco?.caixas.map((c) => c.texto)).toEqual(['Mural · versão 2', 'Atualizado', 'projeto'])
    expect(() => conferir('anti-vácuo', html(40))).toThrow()
    expect(() => conferir('anti-vácuo', html(80))).not.toThrow()
  })
})
