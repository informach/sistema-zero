import { z } from 'zod'
import { card, cardSolution, type FaiscaCardOption } from '../comum'
import {
  defineExplorador,
  exploradorPrimeiroAPlaca,
  xachados,
  xconcordaCom,
  xconcordou,
  xescolheuPorque,
  xexplanation,
  xfalaCerta,
  xint,
  xnotYet,
  xok,
  xoptions,
  xplaca,
  xporque,
  xporqueAvalia,
  xporqueEscolha,
  xporqueIssue,
  xporqueSolucao,
  xshortText,
  xstage,
  xunique,
  xveredito,
  xwhys,
} from './base'

/**
 * Explorador · Avançado · acampamento 3 (Igualdades e caminhos): jogos V09–V12.
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`. Peças do Avançado em `./base`: `xplaca` com
 * `sim`/`nao` (“Vale sempre” / “Não vale”: o contraexemplo), `xveredito` e `xconcordou`,
 * `xachados` (prova e inventar com dois jeitos) e o porquê (`xporque` na config,
 * `xporqueSolucao` na solução, `xporqueEscolha` na jogada, `xporqueAvalia` na conferência).
 *
 * Os brinquedos dos protótipos do canvas “Matemática · Explorador · Avançado” (`V09-Triplo`,
 * `V10-Praca`, `V11-Metade`, `V12-Toques`), cada um com as variantes objeto (R1), desenho (R2) e
 * o brinquedo do cartão (R3, só apoio: quem confere é o cartão):
 * - `triplo` (V09): R1 contraexemplo nos potes (o do Dedé é o triplo; “Passar 5”; o caso que não
 *   dá vai para os achados e o 5 fecha); R2 as barras (a da Debinha é o que passa); R3 “Passar 2”.
 * - `praca` (V10): R1 prova (os caminhos pela praça no álbum chegar × sair, e o porquê); R2 as
 *   esquinas até a escola e os que evitam a praça; R3 as esquinas com “Só pela praça”.
 * - `metade` (V11): R1 prova (cortar na diagonal, encaixar, a carta e o porquê); R2 contraexemplo
 *   do triângulo torto (cortar na linha da ponta e virar os pedaços); R3 o 5 × 4.
 * - `toques` (V12): R1 contraexemplo do sino (“7 vezes 3”), a carta e o porquê; R2 a tabela, os
 *   100 toques e 8 toques de 4 em 4; R3 o sino de 5 toques.
 *
 * A 1ª etapa de uma rodada de duas etapas cuja resposta é pública (a barra vale o que passa; 100
 * toques têm 99 intervalos) a tela confere sozinha; as cartas erradas e a resposta final vêm ao
 * avaliador, que devolve o porquê do protótipo e as marcas do material.
 */

// ── Peças comuns do acampamento ──

type Stage = z.infer<typeof xstage>
type Issue = [string[], string] | null
type Whys = readonly Readonly<{ value: number; text: string }>[] | undefined

const porqueDe = (whys: Whys, value: number) => whys?.find((item) => item.value === value)?.text
const picked = <T>(before: T | null | undefined, after: T | null | undefined) =>
  after !== null && after !== undefined && after !== before

/** O cartão vai só no brinquedo (R3), com alternativas de número. */
function cardIssue(config: Readonly<{ stage: Stage; card?: z.infer<typeof card> }>): Issue {
  if ((config.stage === 'brinquedo') !== Boolean(config.card))
    return [['card'], 'O cartão de desafio vai só no brinquedo (rodada 3).']
  if (config.card?.options.some((option) => option.kind !== 'numero'))
    return [['card', 'options'], 'As alternativas deste cartão são números.']
  return null
}

/** O índice da alternativa com esse número, ou `null`. */
function numberAt(options: readonly FaiscaCardOption[], value: number): number | null {
  const index = options.findIndex((option) => option.kind === 'numero' && option.value === value)
  return index >= 0 ? index : null
}

/** Os porquês das cartas erradas: cada um de uma carta que existe, nunca da certa. */
function whysIssue(options: readonly number[] | undefined, answer: number, whys: Whys) {
  if (!options?.includes(answer)) return 'A carta certa precisa estar entre as cartas.'
  if (whys?.some((item) => item.value === answer)) return 'O porquê é das cartas erradas.'
  if (whys?.some((item) => !options.includes(item.value)))
    return 'O porquê é de uma carta que não existe.'
  return null
}

// ── V09 O triplo e a troca ──────────────────────────────────────────────────────────────────

/** O pote da Debinha vai de 1 a 8 figurinhas (o do Dedé tem sempre o triplo). */
export const EXPLORADOR_TRIPLO_MAX = 8

const triploConfig = z
  .strictObject({
    mechanic: z.literal('triplo'),
    stage: xstage,
    /** Quantas passam do pote do Dedé (o maior, o triplo) para o da Debinha. */
    passa: xint(1, EXPLORADOR_TRIPLO_MAX),
    /** Objeto e brinquedo: quantas a Debinha tem no começo. */
    inicio: xint(1, EXPLORADOR_TRIPLO_MAX).optional(),
    /** Objeto: a frase geral da Debinha (“Vale sempre” / “Não vale”). */
    placa: xplaca.optional(),
    /** Objeto: com quantas o pote da Debinha fica depois de “Vale sempre” (o caso para testar). */
    teste: xint(1, EXPLORADOR_TRIPLO_MAX).optional(),
    /** Desenho: as cartas da Debinha (1ª etapa) e as do Dedé (2ª etapa). */
    cartas: xoptions.optional(),
    cartasDede: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const triploPlay = z
  .strictObject({
    mechanic: z.literal('triplo'),
    /** Objeto: o que a criança disse da frase da Debinha. */
    veredito: xveredito,
    /** Objeto e brinquedo: as figurinhas no pote da Debinha (o Dedé tem o triplo). */
    n: xint(1, EXPLORADOR_TRIPLO_MAX),
    /** Objeto e brinquedo: já passou (“Desfazer” ou mudar o pote volta). */
    passou: z.boolean(),
    /** Objeto: os casos que não dão (o número do pote da Debinha), sem repetir. */
    achados: xachados,
    /** Desenho: a barra do Dedé que passou para a Debinha (1, 2 ou 3). */
    barra: xint(1, 3).nullable(),
    /** Desenho: a carta da Debinha (1ª etapa) e a do Dedé (2ª etapa). */
    debinha: xint(0, 999).nullable(),
    dede: xint(0, 999).nullable(),
  })
  .readonly()
const triploSolution = z
  .strictObject({
    mechanic: z.literal('triplo'),
    /** Objeto: o porquê de “Vale sempre” (o engano da Debinha). */
    agree: xshortText.optional(),
    /** Desenho: o porquê das cartas erradas da Debinha e do Dedé. */
    whys: xwhys,
    whysDede: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

/**
 * Os dois potes antes e depois de passar (`depois` é `null` se o Dedé não tem tantas). Público:
 * só depende da conta; ficam iguais exatamente quando a Debinha tem o que passa.
 */
export function exploradorTriploPotes(n: number, passa: number) {
  const dede = 3 * n
  return {
    antes: [n, dede] as const,
    depois: dede < passa ? null : ([n + passa, dede - passa] as const),
    iguais: n + passa === dede - passa,
  }
}
/** A frase do caso (“4 e 12: passando 5, ficam 9 e 7”). */
export function exploradorTriploCaso(n: number, passa: number): string {
  return `${n} e ${3 * n}: passando ${passa}, ficam ${n + passa} e ${3 * n - passa}`
}
const casoValido = (key: string, passa: number) => {
  const n = Number(key)
  return (
    /^\d+$/.test(key) &&
    n >= 1 &&
    n <= EXPLORADOR_TRIPLO_MAX &&
    3 * n >= passa &&
    !exploradorTriploPotes(n, passa).iguais
  )
}

const triplo = defineExplorador(
  { config: triploConfig, play: triploPlay, solution: triploSolution },
  {
    label: 'O triplo e a troca',
    guide: {
      skill: 'Barra no lugar da letra',
      home: 'Dois potes de botões, um com o triplo do outro: passem alguns e vejam quando ficam iguais.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      const { inicio, placa, teste, cartas, cartasDede } = config
      if (config.stage === 'desenho') {
        if (!cartas || !cartasDede || inicio || placa || teste)
          return [['cartas'], 'No desenho vão as cartas da Debinha e as do Dedé.']
        return null
      }
      if (!inicio || cartas || cartasDede)
        return [['inicio'], 'Os potes precisam do começo do pote da Debinha, sem cartas.']
      if (config.stage === 'objeto' && (!placa || !teste))
        return [['placa'], 'No objeto vão a frase da Debinha e o caso para testar.']
      if (config.stage === 'brinquedo' && (placa || teste))
        return [['placa'], 'No brinquedo não há placa.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage === 'objeto' && !solution.agree) return 'Falta o porquê de “Vale sempre”.'
      if (config.stage !== 'desenho') return null
      return (
        whysIssue(config.cartas, config.passa, solution.whys) ??
        whysIssue(config.cartasDede, 3 * config.passa, solution.whysDede)
      )
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo' ? numberAt(options, 3 * config.passa) : null,
    initialPlay: (config) => ({
      mechanic: 'triplo',
      veredito: null,
      n: config.inicio ?? 1,
      passou: false,
      achados: [],
      barra: null,
      debinha: null,
      dede: null,
    }),
    playIssue(config, play) {
      const P = config.passa
      if (config.stage === 'desenho') {
        if (play.veredito !== null || play.passou || play.achados.length)
          return 'No desenho se passam barras.'
        if ((play.debinha !== null || play.dede !== null) && play.barra === null)
          return 'Primeiro passe uma barra.'
        if (play.debinha !== null && !config.cartas?.includes(play.debinha))
          return 'Carta desconhecida.'
        if (play.dede !== null) {
          if (!config.cartasDede?.includes(play.dede)) return 'Carta desconhecida.'
          if (play.debinha !== P) return 'Primeiro a Debinha.'
        }
        return null
      }
      if (play.barra !== null || play.debinha !== null || play.dede !== null)
        return 'Aqui se mexe nos potes.'
      if (play.passou && 3 * play.n < P) return 'O Dedé não tem tantas para passar.'
      if (config.stage === 'brinquedo' && (play.veredito !== null || play.achados.length))
        return 'O brinquedo não tem placa nem achados.'
      if (play.achados.some((key) => !casoValido(key, P))) return 'Caso que não existe.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'desenho') return play.barra !== null || play.debinha !== null
      if (config.stage === 'brinquedo') return play.passou || play.n !== config.inicio
      return play.veredito !== null || play.passou || play.achados.length > 0
    },
    evaluate(config, solution, play) {
      const P = config.passa
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      if (config.stage === 'desenho') {
        const summary = `Barra ${play.barra ?? '-'}; Debinha ${play.debinha ?? '?'}; Dedé ${play.dede ?? '?'}.`
        if (play.barra === null) return xnotYet('Toque numa barra do Dedé para passar.', summary)
        if (play.debinha === null)
          return xnotYet(`Se passar ${P} deixa iguais, quantas a Debinha tinha?`, summary)
        if (play.debinha !== P) {
          // 12 é o fim (as duas barras da Debinha piscam); 18, o Dedé; o resto, a barra que passou.
          const onde = play.debinha === 2 * P ? 'fim' : play.debinha === 3 * P ? 'dede' : 'passou'
          return xnotYet(
            porqueDe(solution.whys, play.debinha) ??
              `Passar ${P} é passar uma barra inteira: a barra vale ${P}.`,
            summary,
            [`carta-${play.debinha}`, onde],
          )
        }
        if (play.dede === null)
          return xnotYet(`A barra vale ${P}! E o Dedé, quantas tinha?`, summary)
        if (play.dede === 3 * P) return xok(solution.explanation, summary)
        return xnotYet(
          porqueDe(solution.whysDede, play.dede) ?? `O Dedé tem 3 barras de ${P}.`,
          summary,
          [`carta-${play.dede}`, 'dede'],
        )
      }
      const n = play.n
      const { iguais } = exploradorTriploPotes(n, P)
      const summary = `Debinha ${n}, Dedé ${3 * n}${play.passou ? `, passou ${P}` : ''}; casos que não dão: ${play.achados.join(', ') || 'nenhum'}.`
      if (play.veredito === null) return xnotYet(exploradorPrimeiroAPlaca(config.placa), summary)
      if (play.passou && iguais) {
        if (play.achados.length) return xok(solution.explanation, summary)
        return xnotYet(
          `${n} e ${3 * n}: ficam ${n + P} e ${3 * n - P}. Iguais! Mas ela disse sempre: ache um caso que não dá.`,
          summary,
          ['iguais'],
        )
      }
      if (play.passou && play.achados.at(-1) === String(n))
        return xnotYet(
          `${exploradorTriploCaso(n, P)}. Não ficaram iguais! ${play.achados.length === 1 ? 'Com quantas fica igual?' : 'Outro caso que não dá.'}`,
          summary,
          ['diferenca'],
        )
      if (!play.achados.length) {
        if (play.veredito === 'certo' && !play.passou)
          return xnotYet(solution.agree ?? `Será? Passe ${P} e veja.`, summary, ['placa'])
        return xnotYet('Primeiro ache um caso em que não fica igual.', summary)
      }
      return xnotYet(
        `Agora procure: com quantas no pote da Debinha passar ${P} deixa iguais?`,
        summary,
      )
    },
    hasCheckButton: (config) => config.stage === 'objeto',
    decides(config, before, after) {
      if (config.stage === 'desenho')
        return (
          (picked(before.debinha, after.debinha) && after.debinha !== config.passa) ||
          picked(before.dede, after.dede)
        )
      if (config.stage !== 'objeto') return false
      if (xconcordou(before, after)) return true
      // Passar decide quando deixa iguais ou quando o caso que não dá é novo (vai para os achados).
      return (
        after.passou &&
        !before.passou &&
        (after.n === config.passa || after.achados.length > before.achados.length)
      )
    },
  },
)

// ── V10 Caminhos que passam pela praça ──────────────────────────────────────────────────────

const esquina = z.tuple([xint(0, 6), xint(0, 4)]).readonly()
const pracaConfig = z
  .strictObject({
    mechanic: z.literal('praca'),
    stage: xstage,
    /** Quarteirões para a direita e para cima, da casa (embaixo, à esquerda) até a escola. */
    cols: xint(1, 6),
    rows: xint(1, 4),
    /** A esquina da praça ([coluna, linha]; a casa é 0, 0). */
    praca: esquina,
    /** Objeto: o porquê (“Por que são 4?”). */
    porque: xporque.optional(),
    /** Desenho: as cartas dos caminhos que evitam a praça. */
    cartas: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const pracaPlay = z
  .strictObject({
    mechanic: z.literal('praca'),
    /** Objeto: o caminho que a criança está desenhando, rua por rua (C sobe, D vai à direita). */
    rota: z.string().regex(/^[CD]{0,10}$/),
    /** Objeto: os caminhos pela praça que chegaram à escola e foram para o álbum. */
    achados: xachados,
    /** Objeto: quantas vezes tocou em “Achei todos”. */
    acheiTodos: xint(0, 999),
    /** Objeto: o porquê escolhido. */
    porque: xporqueEscolha,
    /** Desenho e brinquedo: os números escritos nas esquinas, na ordem ([coluna, linha, número]). */
    valores: z
      .array(z.tuple([xint(0, 6), xint(0, 4), xint(0, 999)]).readonly())
      .max(35)
      .readonly(),
    /** Brinquedo: “Só pela praça” (esconde as ruas que não passam por ela). */
    filtro: z.boolean(),
    /** Desenho: a carta dos que evitam a praça. */
    escolha: xint(0, 999).nullable(),
  })
  .readonly()
const pracaSolution = z
  .strictObject({
    mechanic: z.literal('praca'),
    /** Desenho: o porquê das cartas erradas. */
    whys: xwhys,
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type PracaConfig = z.infer<typeof pracaConfig>
type PracaPlay = z.infer<typeof pracaPlay>
type Ponto = readonly [number, number]

/** Quantos caminhos curtos andam `a` para a direita e `b` para cima. */
export function exploradorPracaConta(a: number, b: number): number {
  let total = 1
  for (let k = 1; k <= b; k++) total = (total * (a + k)) / k
  return Math.round(total)
}
/** Os jeitos de chegar à praça, de sair dela, os que passam por ela e todos (da casa à escola). */
export function exploradorPracaNumeros(config: Pick<PracaConfig, 'cols' | 'rows' | 'praca'>) {
  const [px, py] = config.praca
  const chegar = exploradorPracaConta(px, py)
  const sair = exploradorPracaConta(config.cols - px, config.rows - py)
  const todos = exploradorPracaConta(config.cols, config.rows)
  return { chegar, sair, passam: chegar * sair, todos, evitam: todos - chegar * sair }
}
/** Os caminhos de `a` para a direita e `b` para cima, começando por `primeiro`. */
function caminhos(a: number, b: number, primeiro: 'C' | 'D'): string[] {
  const out: string[] = []
  const anda = (rota: string, i: number, j: number) => {
    if (i === a && j === b) {
      out.push(rota)
      return
    }
    const passos = primeiro === 'C' ? (['C', 'D'] as const) : (['D', 'C'] as const)
    for (const passo of passos) {
      if (passo === 'C' && j < b) anda(`${rota}C`, i, j + 1)
      if (passo === 'D' && i < a) anda(`${rota}D`, i + 1, j)
    }
  }
  anda('', 0, 0)
  return out
}
/**
 * O álbum do objeto: as linhas são os jeitos de chegar à praça (os que sobem primeiro em cima) e
 * as colunas, os de sair (os que vão para a direita primeiro à esquerda).
 */
export function exploradorPracaAlbum(config: Pick<PracaConfig, 'cols' | 'rows' | 'praca'>) {
  const [px, py] = config.praca
  const chegar = caminhos(px, py, 'C')
  const sair = caminhos(config.cols - px, config.rows - py, 'D')
  return { chegar, sair, todos: chegar.flatMap((a) => sair.map((b) => `${a}${b}`)) }
}
/** As esquinas por onde o caminho passa (a casa primeiro). */
export function exploradorPracaPontos(rota: string): Ponto[] {
  const out: Ponto[] = [[0, 0]]
  let i = 0
  let j = 0
  for (const passo of rota) {
    if (passo === 'C') j++
    else i++
    out.push([i, j])
  }
  return out
}
/** O caminho passa pela praça. */
export function exploradorPracaPassa(config: Pick<PracaConfig, 'praca'>, rota: string): boolean {
  const [px, py] = config.praca
  return exploradorPracaPontos(rota).some(([i, j]) => i === px && j === py)
}
const dentro = ([i, j]: Ponto, [a, b, c, d]: readonly [number, number, number, number]) =>
  i >= a && i <= c && j >= b && j <= d
const retas = (config: Pick<PracaConfig, 'cols' | 'rows' | 'praca'>) => {
  const [px, py] = config.praca
  return [
    [0, 0, px, py],
    [px, py, config.cols, config.rows],
  ] as const
}
/** A esquina aparece (com “Só pela praça”, só as dos caminhos que passam por ela). */
export function exploradorPracaVisivel(
  config: Pick<PracaConfig, 'cols' | 'rows' | 'praca'>,
  filtro: boolean,
  ponto: Ponto,
): boolean {
  const [i, j] = ponto
  if (i < 0 || j < 0 || i > config.cols || j > config.rows) return false
  return !filtro || retas(config).some((reta) => dentro(ponto, reta))
}
/** A rua entre duas esquinas vizinhas aparece. */
export function exploradorPracaRua(
  config: Pick<PracaConfig, 'cols' | 'rows' | 'praca'>,
  filtro: boolean,
  a: Ponto,
  b: Ponto,
): boolean {
  if (!filtro) return true
  return retas(config).some((reta) => dentro(a, reta) && dentro(b, reta))
}
/** As esquinas que chegam nesta (a da esquerda e a de baixo), pelas ruas que aparecem. */
export function exploradorPracaEntradas(
  config: Pick<PracaConfig, 'cols' | 'rows' | 'praca'>,
  filtro: boolean,
  i: number,
  j: number,
): Ponto[] {
  const out: Ponto[] = []
  if (i > 0 && exploradorPracaRua(config, filtro, [i - 1, j], [i, j])) out.push([i - 1, j])
  if (j > 0 && exploradorPracaRua(config, filtro, [i, j - 1], [i, j])) out.push([i, j - 1])
  return out
}
/**
 * Os números das esquinas (`"i,j"` → número): as da borda que aparecem já valem 1; as outras, os
 * da jogada. Público: a tela e o avaliador usam o mesmo.
 */
export function exploradorPracaValores(
  config: Pick<PracaConfig, 'cols' | 'rows' | 'praca'>,
  play: Pick<PracaPlay, 'valores' | 'filtro'>,
): Map<string, number> {
  const out = new Map<string, number>()
  for (let i = 0; i <= config.cols; i++)
    for (let j = 0; j <= config.rows; j++)
      if ((i === 0 || j === 0) && exploradorPracaVisivel(config, play.filtro, [i, j]))
        out.set(`${i},${j}`, 1)
  for (const [i, j, valor] of play.valores) out.set(`${i},${j}`, valor)
  return out
}
function valoresIssue(config: PracaConfig, play: PracaPlay): string | null {
  const vistos = exploradorPracaValores(config, { valores: [], filtro: play.filtro })
  for (const [i, j, valor] of play.valores) {
    if (!exploradorPracaVisivel(config, play.filtro, [i, j])) return 'Esquina desconhecida.'
    if (vistos.has(`${i},${j}`)) return 'A esquina já tem número.'
    const entradas = exploradorPracaEntradas(config, play.filtro, i, j)
    let soma = 0
    for (const [a, b] of entradas) {
      const v = vistos.get(`${a},${b}`)
      if (v === undefined) return 'Primeiro as esquinas de baixo e da esquerda.'
      soma += v
    }
    if (!entradas.length || valor !== soma) return 'Cada esquina soma a de baixo e a da esquerda.'
    vistos.set(`${i},${j}`, valor)
  }
  return null
}

const praca = defineExplorador(
  { config: pracaConfig, play: pracaPlay, solution: pracaSolution },
  {
    label: 'Caminhos que passam pela praça',
    guide: {
      skill: 'Caminhos por um ponto e os que evitam',
      home: 'No mapa do bairro, contem os jeitos de ir à padaria passando pela praça.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      const [px, py] = config.praca
      if (px > config.cols || py > config.rows || (px === 0 && py === 0))
        return [['praca'], 'A praça fica numa esquina da malha, fora da casa.']
      if (px === config.cols && py === config.rows)
        return [['praca'], 'A praça não fica na escola.']
      if (config.cols + config.rows > 10) return [['cols'], 'Caminhos de até 10 quarteirões.']
      if (config.stage === 'objeto') {
        if (!config.porque || config.cartas)
          return [['porque'], 'No objeto vai o porquê, sem cartas.']
        if (exploradorPracaNumeros(config).passam > 6)
          return [['praca'], 'O álbum guarda até 6 caminhos.']
        return null
      }
      if (config.stage === 'desenho') {
        if (!config.cartas || config.porque)
          return [['cartas'], 'No desenho vão as cartas, sem o porquê.']
        return null
      }
      if (config.cartas || config.porque) return [['cartas'], 'O brinquedo não tem cartas.']
      return null
    },
    solutionIssue(config, solution) {
      const issue = xporqueIssue(config, solution)
      if (issue) return issue
      if (config.stage !== 'desenho') return null
      return whysIssue(config.cartas, exploradorPracaNumeros(config).evitam, solution.whys)
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo'
        ? numberAt(options, exploradorPracaNumeros(config).passam)
        : null,
    initialPlay: () => ({
      mechanic: 'praca',
      rota: '',
      achados: [],
      acheiTodos: 0,
      porque: null,
      valores: [],
      filtro: false,
      escolha: null,
    }),
    playIssue(config, play) {
      const total = config.cols + config.rows
      const naMalha = (rota: string) =>
        exploradorPracaPontos(rota).every(([i, j]) => i <= config.cols && j <= config.rows)
      if (config.stage === 'objeto') {
        if (play.valores.length || play.filtro || play.escolha !== null)
          return 'Aqui se desenham caminhos.'
        if (!naMalha(play.rota) || play.rota.length >= total) return 'O caminho saiu da malha.'
        const todos = exploradorPracaAlbum(config).todos
        if (play.achados.some((rota) => !todos.includes(rota)))
          return 'No álbum só vão caminhos pela praça.'
        if (play.porque !== null && todos.some((rota) => !play.achados.includes(rota)))
          return 'O porquê vem com o álbum cheio.'
        return null
      }
      if (play.rota || play.achados.length || play.acheiTodos || play.porque !== null)
        return 'Aqui se escrevem números nas esquinas.'
      if (config.stage === 'desenho' && play.filtro) return 'No desenho todas as ruas aparecem.'
      const issue = valoresIssue(config, play)
      if (issue) return issue
      if (play.escolha !== null) {
        if (config.stage !== 'desenho') return 'Sem cartas no brinquedo.'
        if (!config.cartas?.includes(play.escolha)) return 'Carta desconhecida.'
        if (!exploradorPracaValores(config, play).has(`${config.cols},${config.rows}`))
          return 'As cartas vêm com o número da escola.'
      }
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return play.achados.length > 0 || play.acheiTodos > 0
      if (config.stage === 'desenho') return play.valores.length > 0 || play.escolha !== null
      return play.valores.length > 0 || play.filtro
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      const conta = exploradorPracaNumeros(config)
      if (config.stage === 'objeto') {
        const summary = play.achados.length
          ? `Caminhos ${play.achados.join(', ')}.`
          : 'Nenhum caminho no álbum.'
        if (exploradorPracaAlbum(config).todos.some((rota) => !play.achados.includes(rota)))
          return xnotYet('O álbum ainda tem lugar vazio.', summary, ['album'])
        return xporqueAvalia(config, solution, play.porque, xok(solution.explanation, summary))
      }
      const escola = exploradorPracaValores(config, play).get(`${config.cols},${config.rows}`)
      const summary = `${play.valores.length} esquinas escritas; carta ${play.escolha ?? '-'}.`
      if (escola === undefined)
        return xnotYet('Cada esquina soma a de baixo com a da esquerda.', summary)
      if (play.escolha === null)
        return xnotYet(
          `Na escola, ${escola}! Até a praça chegam ${conta.chegar}; da praça à escola, ${conta.sair}. Quantos evitam a praça?`,
          summary,
        )
      if (play.escolha === conta.evitam) return xok(solution.explanation, summary)
      return xnotYet(
        porqueDe(solution.whys, play.escolha) ??
          `Passam ${conta.passam}; todos são ${conta.todos}. Tire os que passam.`,
        summary,
        [`carta-${play.escolha}`, play.escolha === conta.todos ? 'escola' : 'passa'],
      )
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'objeto')
        return (
          after.acheiTodos > before.acheiTodos ||
          (after.achados.length > before.achados.length &&
            after.achados.length >= exploradorPracaNumeros(config).passam) ||
          xescolheuPorque(before, after)
        )
      return config.stage === 'desenho' && picked(before.escolha, after.escolha)
    },
  },
)

// ── V11 Metade do retângulo ─────────────────────────────────────────────────────────────────

const metadeConfig = z
  .strictObject({
    mechanic: z.literal('metade'),
    stage: xstage,
    /** O retângulo na malha: a base (quadradinhos na horizontal) e a altura. */
    base: xint(2, 8),
    altura: xint(2, 6),
    /**
     * Desenho e brinquedo: a ponta do triângulo torto no lado de cima (quadradinhos a partir da
     * esquerda; nem no canto). No objeto, o corte é a diagonal.
     */
    ponta: xint(1, 7).optional(),
    /** Desenho: a frase do Dedé (“Vale sempre” / “Não vale”). */
    placa: xplaca.optional(),
    /** Objeto e desenho: as cartas da área do triângulo. */
    cartas: xoptions.optional(),
    /** Objeto: o porquê (“Por que é a metade?”). */
    porque: xporque.optional(),
    card: card.optional(),
  })
  .readonly()
const metadePlay = z
  .strictObject({
    mechanic: z.literal('metade'),
    /** Desenho: o que a criança disse da frase do Dedé. */
    veredito: xveredito,
    /** Objeto: quantos quadradinhos já contou (tocando no retângulo). */
    contados: xint(0, 48),
    /** Cortou: na diagonal (objeto) ou na linha da ponta (desenho e brinquedo). */
    cortou: z.boolean(),
    /**
     * Virou: no objeto, o triângulo de cima sobre o outro (só o primeiro); no desenho e no
     * brinquedo, o pedaço de fora do retângulo da esquerda e o do da direita.
     */
    virou: z.tuple([z.boolean(), z.boolean()]).readonly(),
    /** Objeto e desenho: a carta da área. */
    escolha: xint(0, 999).nullable(),
    /** Objeto: o porquê escolhido. */
    porque: xporqueEscolha,
  })
  .readonly()
const metadeSolution = z
  .strictObject({
    mechanic: z.literal('metade'),
    /** Desenho: o porquê de “Vale sempre” (o engano do Dedé). */
    agree: xshortText.optional(),
    /** A fala da placa é verdadeira. */
    falaCerta: xfalaCerta,
    /** O porquê das cartas erradas. */
    whys: xwhys,
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

/** A área do triângulo (metade do retângulo de mesma base e mesma altura). */
export function exploradorMetadeArea(config: Readonly<{ base: number; altura: number }>): number {
  return (config.base * config.altura) / 2
}

const metade = defineExplorador(
  { config: metadeConfig, play: metadePlay, solution: metadeSolution },
  {
    label: 'Metade do retângulo',
    guide: {
      skill: 'Área do triângulo por composição',
      home: 'Recortem um retângulo de papel na diagonal e encaixem as duas partes. Depois um triângulo torto.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      if ((config.base * config.altura) % 2)
        return [['base'], 'A área do retângulo precisa ser par (o triângulo é a metade).']
      const { ponta, placa, cartas, porque } = config
      if (config.stage === 'objeto') {
        if (ponta !== undefined || placa || !cartas || !porque)
          return [['cartas'], 'No objeto vão as cartas e o porquê (o corte é a diagonal).']
        return null
      }
      if (ponta === undefined || ponta >= config.base)
        return [['ponta'], 'A ponta fica no lado de cima, fora dos cantos.']
      if (porque) return [['porque'], 'O porquê vai só no objeto.']
      if (config.stage === 'desenho') {
        if (!placa || !cartas) return [['placa'], 'No desenho vão a frase do Dedé e as cartas.']
        return null
      }
      if (placa || cartas) return [['cartas'], 'O brinquedo não tem placa nem cartas.']
      return null
    },
    solutionIssue(config, solution) {
      const issue = xporqueIssue(config, solution)
      if (issue) return issue
      if (config.stage === 'desenho' && !solution.agree) return 'Falta o porquê de “Vale sempre”.'
      if (config.stage === 'brinquedo') return null
      return whysIssue(config.cartas, exploradorMetadeArea(config), solution.whys)
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo' ? numberAt(options, exploradorMetadeArea(config)) : null,
    initialPlay: () => ({
      mechanic: 'metade',
      veredito: null,
      contados: 0,
      cortou: false,
      virou: [false, false],
      escolha: null,
      porque: null,
    }),
    playIssue(config, play) {
      const area = exploradorMetadeArea(config)
      const [a, b] = play.virou
      if ((a || b) && !play.cortou) return 'Primeiro corte.'
      if (play.escolha !== null && !config.cartas?.includes(play.escolha))
        return 'Carta desconhecida.'
      if (config.stage === 'objeto') {
        if (play.veredito !== null) return 'O objeto não tem placa.'
        if (play.contados > config.base * config.altura) return 'Contou além do retângulo.'
        if (b) return 'No objeto vira um triângulo só.'
        if (play.escolha !== null && !a) return 'As cartas vêm com o encaixe.'
        if (play.porque !== null && play.escolha !== area) return 'O porquê vem com a área certa.'
        return null
      }
      if (play.contados || play.porque !== null) return 'Aqui se corta e se vira.'
      if (config.stage === 'brinquedo') {
        if (play.veredito !== null || play.escolha !== null)
          return 'O brinquedo não tem placa nem cartas.'
        return null
      }
      if (play.cortou && play.veredito === null) return 'Primeiro a placa.'
      if (play.escolha !== null && !(a && b)) return 'As cartas vêm com os dois pedaços virados.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto')
        return play.contados > 0 || play.cortou || play.escolha !== null
      if (config.stage === 'desenho') return play.veredito !== null || play.escolha !== null
      return play.cortou
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      const area = exploradorMetadeArea(config)
      const todo = config.base * config.altura
      const summary = `Cortou ${play.cortou ? 'sim' : 'não'}; virou ${play.virou.filter(Boolean).length}; carta ${play.escolha ?? '-'}.`
      const errada = (n: number, onde: string, padrao: string) =>
        xnotYet(porqueDe(solution.whys, n) ?? padrao, summary, [`carta-${n}`, onde])
      if (config.stage === 'objeto') {
        if (play.escolha !== null) {
          if (play.escolha === area)
            return xporqueAvalia(config, solution, play.porque, xok(solution.explanation, summary))
          // O retângulo todo pisca; a altura (ou a base) pisca; o resto: os quadradinhos cortados.
          const onde =
            play.escolha === todo
              ? 'tudo'
              : play.escolha === config.altura
                ? 'altura'
                : play.escolha === config.base
                  ? 'base'
                  : 'cortados'
          return errada(play.escolha, onde, `Dois iguais fazem o retângulo de ${todo}.`)
        }
        if (!play.cortou) return xnotYet('Corte o retângulo na diagonal.', summary)
        if (!play.virou[0]) return xnotYet('Ponha um triângulo em cima do outro.', summary)
        return xnotYet('Quantos quadradinhos de área tem um triângulo?', summary)
      }
      if (play.veredito === null) return xnotYet(exploradorPrimeiroAPlaca(config.placa), summary)
      if (play.escolha !== null) {
        if (play.escolha === area) return xok(solution.explanation, summary)
        const ponta = config.ponta ?? 0
        const onde =
          play.escolha === todo
            ? 'tudo'
            : play.escolha === config.altura * (config.base - ponta)
              ? 'direita'
              : play.escolha === config.altura * ponta
                ? 'esquerda'
                : 'dentro'
        return errada(play.escolha, onde, 'Cada pedaço é metade do seu retângulo.')
      }
      if (play.veredito === 'certo' && !play.cortou)
        return xconcordaCom(
          solution,
          solution.agree ?? 'Será? Corte o retângulo na linha da ponta.',
          summary,
          ['placa'],
        )
      if (!play.cortou) return xnotYet('Corte o retângulo na linha da ponta.', summary)
      if (!(play.virou[0] && play.virou[1]))
        return xnotYet('Toque nos dois pedaços para virar.', summary)
      return xnotYet('Qual é a área do triângulo torto?', summary)
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'objeto')
        return picked(before.escolha, after.escolha) || xescolheuPorque(before, after)
      if (config.stage === 'desenho')
        return xconcordou(before, after) || picked(before.escolha, after.escolha)
      return false
    },
  },
)

// ── V12 Toques e intervalos ─────────────────────────────────────────────────────────────────

/** O sino toca no máximo isto (a linha do tempo cabe no palco). */
export const EXPLORADOR_TOQUES_MAX = 12

const toquesConfig = z
  .strictObject({
    mechanic: z.literal('toques'),
    stage: xstage,
    /** Quantas vezes o sinal toca (o sino na R1 e no brinquedo; o problema final no desenho). */
    toques: xint(2, EXPLORADOR_TOQUES_MAX),
    /** Os segundos entre um toque e o próximo. */
    segundos: xint(1, 60),
    /** Objeto: a frase do Dedé (“Vale sempre” / “Não vale”). */
    placa: xplaca.optional(),
    /** Objeto e desenho: as cartas do tempo do primeiro ao último toque. */
    cartas: xoptions.optional(),
    /** Objeto: o porquê (“Por que não é 7 vezes 3?”). */
    porque: xporque.optional(),
    /** Desenho: as linhas da tabela “Toques | Intervalos”. */
    linhas: z.array(xint(2, 9)).min(2).max(5).refine(xunique).readonly().optional(),
    /** Desenho: o caso longe (100 toques) e as suas cartas de intervalos. */
    longe: xint(10, 999).optional(),
    cartasLonge: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const toquesPlay = z
  .strictObject({
    mechanic: z.literal('toques'),
    /** Objeto: o que a criança disse da frase do Dedé. */
    veredito: xveredito,
    /** Objeto e brinquedo: quantas vezes tocou o sino. */
    n: xint(0, EXPLORADOR_TOQUES_MAX),
    /** Desenho: as linhas da tabela já tocadas (índices). */
    vistas: z.array(xint(0, 4)).max(5).refine(xunique).readonly(),
    /** Desenho: a carta dos intervalos do caso longe (a 1ª etapa, que a tela confere). */
    longe: xint(0, 999).nullable(),
    /** Objeto e desenho: a carta do tempo. */
    escolha: xint(0, 999).nullable(),
    /** Objeto: o porquê escolhido. */
    porque: xporqueEscolha,
  })
  .readonly()
const toquesSolution = z
  .strictObject({
    mechanic: z.literal('toques'),
    /** Objeto: o porquê de “Vale sempre” (o engano do Dedé). */
    agree: xshortText.optional(),
    /** O porquê das cartas erradas do tempo e as do caso longe. */
    whys: xwhys,
    whysLonge: xwhys,
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()

/** O tempo do primeiro ao último toque: um intervalo a menos que os toques. */
export function exploradorToquesTempo(config: Readonly<{ toques: number; segundos: number }>) {
  return (config.toques - 1) * config.segundos
}

const toques = defineExplorador(
  { config: toquesConfig, play: toquesPlay, solution: toquesSolution },
  {
    label: 'Toques e intervalos',
    guide: {
      skill: 'N toques, N − 1 intervalos',
      home: 'Batam palmas: 5 palmas têm quantos espacinhos? E 10? Contem juntos.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      const { placa, cartas, porque, linhas, longe, cartasLonge } = config
      const tabela = Boolean(linhas || longe !== undefined || cartasLonge)
      if (config.stage === 'objeto') {
        if (!placa || !cartas || !porque || tabela)
          return [['placa'], 'No objeto vão a frase do Dedé, as cartas e o porquê.']
        return null
      }
      if (config.stage === 'desenho') {
        if (!cartas || !linhas || longe === undefined || !cartasLonge || placa || porque)
          return [['linhas'], 'No desenho vão a tabela, o caso longe e as cartas.']
        return null
      }
      if (placa || cartas || porque || tabela) return [['cartas'], 'O brinquedo tem só o sino.']
      return null
    },
    solutionIssue(config, solution) {
      const issue = xporqueIssue(config, solution)
      if (issue) return issue
      if (config.stage === 'objeto' && !solution.agree) return 'Falta o porquê de “Vale sempre”.'
      if (config.stage === 'brinquedo') return null
      const tempo = whysIssue(config.cartas, exploradorToquesTempo(config), solution.whys)
      if (tempo || config.stage !== 'desenho') return tempo
      return whysIssue(config.cartasLonge, (config.longe ?? 1) - 1, solution.whysLonge)
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo' ? numberAt(options, exploradorToquesTempo(config)) : null,
    initialPlay: () => ({
      mechanic: 'toques',
      veredito: null,
      n: 0,
      vistas: [],
      longe: null,
      escolha: null,
      porque: null,
    }),
    playIssue(config, play) {
      if (play.escolha !== null && !config.cartas?.includes(play.escolha))
        return 'Carta desconhecida.'
      if (config.stage === 'desenho') {
        if (play.veredito !== null || play.n || play.porque !== null)
          return 'No desenho se toca na tabela.'
        const linhas = config.linhas ?? []
        if (play.vistas.some((k) => k >= linhas.length)) return 'Linha desconhecida.'
        if (play.longe !== null) {
          if (!config.cartasLonge?.includes(play.longe)) return 'Carta desconhecida.'
          if (play.vistas.length < linhas.length) return 'A pergunta longe vem com a tabela cheia.'
        }
        if (play.escolha !== null && play.longe !== (config.longe ?? 0) - 1)
          return 'Primeiro o caso longe.'
        return null
      }
      if (play.vistas.length || play.longe !== null) return 'Aqui se toca o sino.'
      if (play.n > config.toques) return `O sinal toca só ${config.toques} vezes.`
      if (config.stage === 'brinquedo') {
        if (play.veredito !== null || play.escolha !== null || play.porque !== null)
          return 'O brinquedo tem só o sino.'
        return null
      }
      if (play.n && play.veredito === null) return 'Primeiro a placa.'
      if (play.escolha !== null && play.n < config.toques)
        return 'As cartas vêm com todos os toques.'
      if (play.porque !== null && play.escolha !== exploradorToquesTempo(config))
        return 'O porquê vem com o tempo certo.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return play.veredito !== null || play.escolha !== null
      if (config.stage === 'desenho') return play.vistas.length > 0 || play.longe !== null
      return play.n > 0
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      const tempo = exploradorToquesTempo(config)
      const summary = `${play.n || play.vistas.length} ${config.stage === 'objeto' ? 'toques' : 'linhas'}; longe ${play.longe ?? '-'}; carta ${play.escolha ?? '-'}.`
      const errado = (n: number) =>
        xnotYet(
          porqueDe(solution.whys, n) ??
            `Entre ${config.toques} toques há ${config.toques - 1} intervalos.`,
          summary,
          [`carta-${n}`, 'intervalos'],
        )
      if (config.stage === 'objeto') {
        if (play.veredito === null) return xnotYet(exploradorPrimeiroAPlaca(config.placa), summary)
        if (play.escolha !== null) {
          if (play.escolha === tempo)
            return xporqueAvalia(config, solution, play.porque, xok(solution.explanation, summary))
          return errado(play.escolha)
        }
        if (play.veredito === 'certo' && play.n === 0)
          return xnotYet(solution.agree ?? `Será? Toque o sino ${config.toques} vezes.`, summary, [
            'placa',
          ])
        if (play.n < config.toques)
          return xnotYet(`Toque o sino até ${config.toques} toques.`, summary)
        return xnotYet('Quanto tempo do primeiro ao último toque?', summary)
      }
      const linhas = config.linhas ?? []
      const longe = config.longe ?? 0
      if (play.vistas.length < linhas.length)
        return xnotYet('Toque em cada linha da tabela.', summary)
      if (play.longe === null) return xnotYet(`E com ${longe} toques, quantos intervalos?`, summary)
      if (play.longe !== longe - 1)
        return xnotYet(
          porqueDe(solution.whysLonge, play.longe) ??
            'Olhe a tabela: os intervalos são sempre um a menos.',
          summary,
          [`carta-${play.longe}`, 'coluna'],
        )
      if (play.escolha === null)
        return xnotYet(
          `Sempre um a menos: ${longe - 1}! Um sinal toca ${config.toques} vezes, de ${config.segundos} em ${config.segundos} segundos. Quanto tempo?`,
          summary,
        )
      if (play.escolha === tempo) return xok(solution.explanation, summary)
      return errado(play.escolha)
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'objeto')
        return (
          xconcordou(before, after) ||
          picked(before.escolha, after.escolha) ||
          xescolheuPorque(before, after)
        )
      if (config.stage === 'desenho')
        return (
          (picked(before.longe, after.longe) && after.longe !== (config.longe ?? 0) - 1) ||
          picked(before.escolha, after.escolha)
        )
      return false
    },
  },
)

export const V3_MECHANICS = ['triplo', 'praca', 'metade', 'toques'] as const
export const V3_CONFIGS = [triploConfig, pracaConfig, metadeConfig, toquesConfig] as const
export const V3_PLAYS = [triploPlay, pracaPlay, metadePlay, toquesPlay] as const
export const V3_SOLUTIONS = [triploSolution, pracaSolution, metadeSolution, toquesSolution] as const
export const V3_LOGICA = { triplo, praca, metade, toques } as const
