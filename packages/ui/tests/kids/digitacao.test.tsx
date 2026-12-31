import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  fraseDaDigitacao,
  type SimConfig,
  treinos,
} from '@sistemazero/core/activity-games/simulador'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  aSeguir,
  aulaCerta,
  noLugarDoPedido,
  pedidoDaRodada,
  pedidoDoTreino,
  rodadaCerta,
  teclasParaTreinar,
  treinoCerto,
  trocou,
} from '../../src/kids/computador/fala-da-digitacao'
import { precisao, ritmo } from '../../src/kids/computador/historico-digitacao'
import { RodadaDeDigitacao } from '../../src/kids/computador/rodada-de-digitacao'
import { TecladoDoPc } from '../../src/kids/computador/teclado'
import {
  alvoDe,
  cabeNoTeclado,
  corDoDedo,
  fileirasDa,
  maoDoShift,
  marks,
  rows,
  virtualKey,
} from '../../src/kids/computador/teclas'
import { FAIXAS } from '../../src/kids/regua'

const DOCS = join(import.meta.dirname, '../../../../docs/aulas-interativas')

/** Toda rodada de Digitação escrita num arquivo publicado: biblioteca, aula ou desafio. */
function configs(v: unknown, achadas: SimConfig[] = []): SimConfig[] {
  if (Array.isArray(v)) for (const x of v) configs(x, achadas)
  else if (v && typeof v === 'object') {
    const c = v as SimConfig
    if (c.mechanic === 'simulador' && c.typing) achadas.push(c)
    else for (const x of Object.values(v)) configs(x, achadas)
  }
  return achadas
}
const publicadas = FAIXAS.flatMap((faixa) =>
  [join(DOCS, faixa, 'bibliotecas/digitacao'), join(DOCS, faixa, 'digitacao/nativo')].flatMap(
    (pasta) =>
      readdirSync(pasta)
        .filter((n) => n.endsWith('.json') && n !== 'blocos.json')
        .flatMap((n) => configs(JSON.parse(readFileSync(join(pasta, n), 'utf8')))),
  ),
)
const treinoLivre = FAIXAS.flatMap((faixa) =>
  treinos[faixa].flatMap(({ lines }) => lines.map((frase) => [faixa, frase] as const)),
)
const todas: readonly (readonly [AgeBand, string])[] = [
  ...treinoLivre,
  ...publicadas.map(
    (c) => [c.band, (c.typing && fraseDaDigitacao(c.band, c.typing)) ?? ''] as const,
  ),
]

/** Escreve a frase só com as teclas que a tela acende. */
function peloQueAcende(faixa: AgeBand, frase: string, celular: boolean) {
  const naTela = fileirasDa(faixa, frase)
    .flat()
    .filter(([, , , soNoComputador]) => !(celular && soNoComputador))
  let digitada = ''
  for (const letra of frase) {
    let acento = ''
    for (let i = 0; i < 3; i++) {
      const { tecla, dedo, shift } = alvoDe(letra, acento)
      if (!naTela.some(([k, d]) => k === tecla && d === dedo)) return `sem a tecla ${tecla}`
      if (shift && !naTela.some(([k, d]) => k === 'Shift' && d === maoDoShift(dedo)))
        return `sem o Shift para ${letra}`
      const c = virtualKey(tecla, shift, false)
      if (marks[c]) {
        acento = c
        continue
      }
      digitada += (c + (marks[acento] ?? '')).normalize('NFC')
      break
    }
  }
  return digitada
}

test('a tecla acesa completa todas as rodadas, no computador e no celular', () => {
  expect(treinoLivre).toHaveLength(84)
  expect(publicadas.length).toBeGreaterThanOrEqual(378)
  for (const [faixa, frase] of todas) {
    if (faixa === 'faisca') expect(frase).toMatch(/^([aeiou]+|[123]+)$/)
    expect([faixa, peloQueAcende(faixa, frase, false)]).toEqual([faixa, frase])
    expect([faixa, peloQueAcende(faixa, frase, true)]).toEqual([faixa, frase])
  }
})

/** O acento certo, tocado antes da letra, não é engano. */
const mesmaTecla = (tocou: string, esperada: string) =>
  JSON.stringify(alvoDe(tocou)) === JSON.stringify(alvoDe(esperada))

test('nenhuma fala sai torta, em nenhuma rodada', () => {
  const conferir = (fala: readonly (string | undefined)[] | null) => {
    if (!fala) return
    expect(fala[0]).toBeTruthy()
    for (const parte of fala) {
      if (parte === undefined) continue
      expect(parte).not.toMatch(/undefined|null|NaN|—| {2}|\.\.|^\s|\s$/)
      expect(parte).toMatch(/[.!?”]$/)
    }
  }
  for (const [faixa, frase] of todas) {
    conferir(pedidoDaRodada(faixa, frase, 'Volte a F e J'))
    conferir(pedidoDoTreino(faixa, frase))
    conferir(rodadaCerta(faixa, frase))
    conferir(treinoCerto(faixa, frase))
    const letras = [...frase]
    for (const [i, esperada] of letras.entries()) {
      conferir(aSeguir(faixa, frase, i))
      for (const tocou of faixa === 'faisca' ? ['a', 'u', '2'] : ['k', 'A', ' ', '´', '7', ';'])
        if (!mesmaTecla(tocou, esperada)) conferir(trocou(faixa, { tocou, esperada }))
    }
  }
})

test('a resposta diz o que aconteceu e onde fica a tecla certa', () => {
  expect(trocou('faisca', { tocou: 'e', esperada: 'a' })).toEqual([
    'Essa é a letra E. Procure a letra A.',
  ])
  expect(trocou('construtor', { tocou: 'a', esperada: 'á' })[0]).toBe('Faltou o acento agudo.')
  expect(trocou('inventor', { tocou: 'f', esperada: 'F' })).toEqual([
    'Essa letra é maiúscula.',
    'Segure o Shift e toque no F.',
  ])
  expect(trocou('arquiteto', { tocou: 'k', esperada: 'm' })[0]).toBe('Entrou K no lugar de M.')
  expect(trocou('realizador', { tocou: 'a', esperada: ' ' })[0]).toBe(
    'Entrou A no lugar do espaço.',
  )
  expect(noLugarDoPedido('quase', ['Toque no E.'])).toEqual({
    tipo: 'quase',
    texto: 'Toque no\u00a0E.',
    apoio: undefined,
    noLugar: true,
  })
  expect(aulaCerta('construtor', ['flor', 'alho', 'folha'])).toEqual([
    'Isso! As três palavras estão certas.',
  ])
  expect(aulaCerta('faisca', ['a', 'e', 'i'])).toEqual(['Isso! Você achou as três letras.'])
})

test('a mão livre faz o Shift, e a cedilha usa a tecla própria', () => {
  expect(alvoDe('A')).toEqual({ tecla: 'a', dedo: 0, shift: true })
  expect(maoDoShift(alvoDe('A').dedo)).toBe(9)
  expect(maoDoShift(alvoDe('J').dedo)).toBe(0)
  expect(alvoDe('ç')).toEqual({ tecla: 'ç', dedo: 9, shift: false })
  expect(alvoDe(' ')).toEqual({ tecla: ' ', dedo: 5, shift: false })
  expect(alvoDe('A', '', true).shift).toBe(false)
  expect(virtualKey('a', true, true)).toBe('a')
})

test('o acento vem antes da letra', () => {
  expect(alvoDe('ã')).toMatchObject({ tecla: '~', shift: false })
  expect(alvoDe('ã', '~')).toMatchObject({ tecla: 'a', shift: false })
  expect(alvoDe('ê')).toMatchObject({ tecla: '~', shift: true })
  expect(alvoDe('à')).toMatchObject({ tecla: '´', shift: true })
  // Outro acento na mão: volta a pedir o certo.
  expect(alvoDe('ã', '´').tecla).toBe('~')
})

const teclado = (faixa: AgeBand, frase: string, letra: string, acesa = true, shift = false) =>
  renderToStaticMarkup(
    <TecladoDoPc
      fileiras={fileirasDa(faixa, frase)}
      alvo={alvoDe(letra)}
      acesa={acesa}
      shift={shift}
      onTecla={() => {}}
    />,
  )

test('Shift mostra o símbolo na tecla principal mesmo sem a legenda pequena do celular', () => {
  const tela = teclado('realizador', 'oi!', '!', false, true)
  expect(tela).toContain('aria-label="Tecla !"')
  expect(tela).toContain('>1</small>!</button>')
  expect(teclado('realizador', 'oi!', '!', false)).toContain('>!</small>1</button>')
})

test('a Faísca só vê as vogais ou os três números, com uma tecla acesa', () => {
  for (const [frase, n] of [
    ['a', 5],
    ['oi', 5],
    ['2', 3],
  ] as const) {
    const tela = teclado('faisca', frase, frase.charAt(0))
    expect(tela.match(/<button/g)?.length).toBe(n)
    expect(tela.match(/data-da-vez/g)?.length).toBe(1)
  }
})

test('a Faísca mostra as duas mãos e marca só o dedo da tecla atual, inclusive no computador', () => {
  const rodada = (frase: string, noPrograma: boolean, feita = false) =>
    renderToStaticMarkup(
      <RodadaDeDigitacao
        faixa="faisca"
        nivel={1}
        frase={frase}
        ativo
        noPrograma={noPrograma}
        feita={feita}
        som={() => {}}
        onPedido={() => {}}
        onResposta={() => {}}
        onFim={() => {}}
      />,
    )
  for (const noPrograma of [false, true]) {
    for (const [frase, dedo, nome] of [
      ['a', 0, 'Mindinho esquerdo'],
      ['eu', 2, 'Médio esquerdo'],
      ['i', 7, 'Médio direito'],
      ['o', 8, 'Anelar direito'],
      ['u', 6, 'Indicador direito'],
      ['1', 0, 'Mindinho esquerdo'],
      ['2', 1, 'Anelar esquerdo'],
      ['3', 2, 'Médio esquerdo'],
    ] as const) {
      const tela = rodada(frase, noPrograma)
      const maos = tela.match(/<svg class="kz-dig-mao".*?<\/svg>/g) ?? []
      expect(maos).toHaveLength(2)
      expect(maos[dedo < 5 ? 0 : 1]).toContain(`fill="${corDoDedo(dedo)}"`)
      expect(maos[dedo < 5 ? 0 : 1]).toContain(`data-dedo-ativo="${dedo}"`)
      expect(maos[dedo < 5 ? 1 : 0]).not.toContain('data-dedo-ativo')
      expect(tela).toContain(`${frase.charAt(0).toUpperCase()} · ${nome}`)
    }
    const fim = rodada('eu', noPrograma, true)
    expect(fim).not.toContain('data-da-vez')
    expect(fim).not.toContain('data-dedo-ativo')
  }
})

test('as duas mãos permanecem em todas as faixas, a pista inicial depende da faixa e do nível', () => {
  for (const faixa of FAIXAS)
    for (const nivel of [1, 2, 3, 4])
      for (const ajuda of [false, true]) {
        const tela = renderToStaticMarkup(
          <RodadaDeDigitacao
            faixa={faixa}
            nivel={nivel}
            frase="eu"
            ativo
            ajuda={ajuda}
            som={() => {}}
            onPedido={() => {}}
            onResposta={() => {}}
            onFim={() => {}}
          />,
        )
        const acesa = (nivel === 1 && faixa !== 'visionario') || ajuda
        expect(tela.includes('A tecla acende se você demorar')).toBe(
          faixa !== 'faisca' && !ajuda && (nivel === 2 || (nivel === 1 && faixa === 'visionario')),
        )
        expect(tela.match(/class="kz-dig-mao"/g)).toHaveLength(2)
        expect(tela.includes('data-dedo-ativo="2"')).toBe(acesa)
        expect(tela.includes('data-da-vez')).toBe(acesa)
        expect(tela.includes('Médio')).toBe(acesa)
      }
})

test('cada faixa vê o teclado que a frase pede', () => {
  const nomes = (faixa: AgeBand, frase: string) => fileirasDa(faixa, frase).map((l) => l.length)
  expect(nomes('explorador', 'asa')).toEqual([10, 10, 7, 1])
  // O Construtor em diante vê o teclado inteiro; os números só entram quando a frase usa um.
  expect(nomes('construtor', 'flor')).toEqual(rows.slice(1).map((l) => l.length))
  expect(nomes('construtor', '10h')).toEqual(rows.map((l) => l.length))
})

test('o teclado é uma parada de Tab só, com a tecla acesa ou apagada', () => {
  for (const faixa of FAIXAS)
    for (const acesa of [true, false]) {
      // Até o Explorador a frase não tem maiúscula: o core recusa.
      const frase = faixa === 'faisca' ? 'oi' : faixa === 'explorador' ? 'o pé' : 'Oi, Ana!'
      for (const letra of frase) {
        const html = teclado(faixa, frase, letra, acesa)
        expect([faixa, letra, html.match(/tabindex="0"/gi)?.length]).toEqual([faixa, letra, 1])
      }
    }
  const html = teclado('construtor', 'Ana', 'A')
  expect(html).toContain('Shift esquerdo')
  expect(html).toContain('Shift direito')
  // A letra e o Shift da outra mão acendem juntos.
  expect(html.match(/data-da-vez/g)?.length).toBe(2)
})

test('as teclas para treinar mais são as duas que mais trocaram', () => {
  expect(
    teclasParaTreinar([
      { a: [3, 1], ' ': [1, 2] },
      { a: [2, 0], f: [1, 4], s: [2, 0] },
    ]),
  ).toEqual(['F', 'Espaço'])
  expect(teclasParaTreinar([{ a: [3, 0] }])).toEqual([])
})

test('a precisão conta sobre a frase inteira, e o ritmo nunca é infinito', () => {
  expect(precisao(5, 0)).toBe(100)
  expect(precisao(5, 1)).toBeGreaterThan(0)
  expect(precisao(5, 1)).toBeLessThan(100)
  expect(Number.isFinite(ritmo(5, 0) ?? 0)).toBe(true)
})

test('o treino Livre compartilha o ABNT2 e preserva o campo para textos que ele não escreve', () => {
  for (const frase of [
    'a',
    'casa azul',
    'Olá, João!',
    'Se (x > 0), use A.',
    'Preço unitário: R$ 12,50.',
    'Revisar o orçamento até 30/09.',
  ])
    expect(cabeNoTeclado(frase), frase).toBe(true)
  for (const frase of ['Olá 👋', 'Ω', 'A ~ B', 'çü']) expect(cabeNoTeclado(frase)).toBe(false)
})
