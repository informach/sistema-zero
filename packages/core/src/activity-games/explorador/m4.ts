import { z } from 'zod'
import { card, cardSolution, type FaiscaCardOption } from '../comum'
import {
  defineExplorador,
  xexplanation,
  xint,
  xnotYet,
  xok,
  xoptions,
  xstage,
  xunique,
  xwhys,
} from './base'

/**
 * Explorador · acampamento 4 (“Garantir e operar”): jogos E13–E16, como nos protótipos do canvas
 * (`E13-SemOlhar`, `E14-Codigo`, `E15-Caixas`, `E16-Unidade`).
 *
 * - `semolhar` (E13): o saco, a gaveta das meias e a caixa. A criança escolhe quantas tirar e o
 *   Zappy tira “com azar” (o pior primeiro): só vale quando, mesmo com azar, deu certo — e sem
 *   tirar mais que o preciso.
 * - `codigo` (E14): cada símbolo vale sempre o mesmo. R1 reparte cubos nos saquinhos; R2 e o
 *   brinquedo do cartão mudam os valores com − e + até todas as pistas acenderem.
 * - `bandejas` (E15): grupos iguais. R1 enche as bandejas e conta de 6 em 6; R2 e o brinquedo do
 *   cartão guardam todos nas caixas (os que sobram também precisam de caixa).
 * - `jarras` (E16): a unidade importa. R1 enche duas jarras com copos; R2 cobre a mesa de
 *   borrachas; o brinquedo do cartão troca cada palito por clipes.
 *
 * Os ajudantes exportados (o azar, a soma das pistas) são públicos: a tela usa os mesmos.
 * As listas do fim ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 */

const numberAt = (options: readonly FaiscaCardOption[], value: number) =>
  options.findIndex((option) => option.kind === 'numero' && option.value === value)

/** O cartão do Explorador neste acampamento: só cartas de número. */
const cardIssue = (
  config: Readonly<{ card?: Readonly<{ options: readonly FaiscaCardOption[] }> }>,
): [string[], string] | null =>
  config.card?.options.some((option) => option.kind !== 'numero')
    ? [['card', 'options'], 'As alternativas deste jogo são números.']
    : null

/** A carta errada com fala própria, ou a fala de sempre. */
const whyOf = (
  whys: readonly Readonly<{ value: number; text: string }>[] | undefined,
  value: number,
  fallback: string,
) => whys?.find((item) => item.value === value)?.text ?? fallback

const whysIssue = (
  whys: readonly Readonly<{ value: number }>[] | undefined,
  options: readonly number[] | undefined,
  answer: number,
): string | null => {
  if (!whys?.length) return null
  if (whys.some((item) => item.value === answer)) return 'A carta certa não leva porquê.'
  if (options && whys.some((item) => !options.includes(item.value)))
    return 'O porquê fala de uma carta que não está na mesa.'
  return null
}

// ── E13 Tirar sem olhar ──────────────────────────────────────────────────────────────────────

export const SEMOLHAR_CORES = ['vermelha', 'azul', 'verde', 'amarela'] as const
export type SemolharCor = (typeof SEMOLHAR_CORES)[number]

const semolharConfig = z
  .strictObject({
    mechanic: z.literal('semolhar'),
    stage: xstage,
    /** Bolas (no saco ou na caixa) ou meias (na gaveta escura). */
    thing: z.enum(['bola', 'meia']),
    place: z.enum(['saco', 'gaveta', 'caixa']),
    /** O que há dentro, por cor; `null` = muitas (as meias da gaveta). */
    items: z
      .array(
        z.strictObject({ color: z.enum(SEMOLHAR_CORES), count: xint(1, 9).nullable() }).readonly(),
      )
      .min(2)
      .max(3)
      .refine((items) => xunique(items.map((item) => item.color)))
      .readonly(),
    /** O que precisa ter com certeza: uma bola desta cor, ou um par da mesma cor. */
    want: z.enum([...SEMOLHAR_CORES, 'par']),
    /** O contador vai de 1 até aqui. */
    max: xint(2, 12),
    card: card.optional(),
  })
  .readonly()
const semolharPlay = z
  .strictObject({
    mechanic: z.literal('semolhar'),
    /** Quantas a criança escolheu tirar. */
    count: xint(1, 12),
    /** Já tocou em “Tirar com azar” com esse número. */
    drawn: z.boolean(),
  })
  .readonly()
const semolharSolution = z
  .strictObject({
    mechanic: z.literal('semolhar'),
    /** Quantas tirar, no mínimo, para ter certeza. */
    count: xint(1, 12),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type SemolharConfig = z.infer<typeof semolharConfig>

/**
 * O azar: a ordem em que as peças saem quando tudo dá errado (público; a tela anima). Para uma cor:
 * todas as outras primeiro. Para um par: uma de cada cor, rodando.
 */
export function semolharAzar(config: SemolharConfig): SemolharCor[] {
  const out: SemolharCor[] = []
  if (config.want !== 'par') {
    for (const item of config.items)
      if (item.color !== config.want)
        out.push(...Array<SemolharCor>(item.count ?? config.max).fill(item.color))
    const wanted = config.items.find((item) => item.color === config.want)
    out.push(...Array<SemolharCor>(wanted?.count ?? config.max).fill(config.want))
    return out.slice(0, config.max)
  }
  const left = config.items.map((item) => item.count ?? config.max)
  while (out.length < config.max && left.some((n) => n > 0))
    config.items.forEach((item, index) => {
      if ((left[index] ?? 0) > 0 && out.length < config.max) {
        out.push(item.color)
        left[index] = (left[index] ?? 0) - 1
      }
    })
  return out
}

/** Em que tirada (1 = a primeira) o pedido ficou cumprido nesta sequência; 0 = não cumpriu. */
export function semolharCumpre(config: SemolharConfig, drawn: readonly SemolharCor[]): number {
  const seen = new Map<SemolharCor, number>()
  for (const [index, color] of drawn.entries()) {
    seen.set(color, (seen.get(color) ?? 0) + 1)
    if (config.want === 'par' ? (seen.get(color) ?? 0) >= 2 : color === config.want)
      return index + 1
  }
  return 0
}

const semolharCerto = (config: SemolharConfig) => semolharCumpre(config, semolharAzar(config))

const semolhar = defineExplorador(
  { config: semolharConfig, play: semolharPlay, solution: semolharSolution },
  {
    label: 'Tirar sem olhar',
    guide: {
      skill: 'O pior caso: tirar sem olhar até ter certeza',
      home: 'Para ter certeza, pense no azar: o que sai primeiro se der tudo errado? Brinquem com meias ou balas num saco.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      if (config.thing === 'meia' && config.want !== 'par')
        return [['want'], 'Com meias, o pedido é um par.']
      if (config.want !== 'par') {
        if (!config.items.some((item) => item.color === config.want))
          return [['want'], 'A cor pedida precisa estar dentro.']
        if (config.items.some((item) => item.color !== config.want && item.count === null))
          return [['items'], 'Com “muitas” de outra cor, nunca dá certeza.']
      }
      if (semolharCerto(config) === 0) return [['max'], 'O contador não chega à certeza.']
      return null
    },
    solutionIssue: (config, solution) =>
      solution.count === semolharCerto(config) ? null : 'A resposta não é a do pior caso.',
    cardExpected: (config, options) => {
      const index = numberAt(options, semolharCerto(config))
      return index < 0 ? null : index
    },
    initialPlay: () => ({ mechanic: 'semolhar', count: 1, drawn: false }),
    playIssue: (config, play) =>
      play.count > config.max ? 'Tirou mais do que o contador deixa.' : null,
    answered: (_config, play) => play.drawn,
    evaluate(config, solution, play) {
      if (!play.drawn)
        return xnotYet('Escolha quantas tirar e toque em Tirar com azar.', 'Ainda não tirou.')
      const n = play.count
      const k = semolharCumpre(config, semolharAzar(config).slice(0, n))
      const summary = `Tirou ${n}.`
      if (!k) {
        if (config.want === 'par')
          return xnotYet(
            n === 1
              ? 'Uma meia só não faz par.'
              : n === 2
                ? 'Com azar, as duas saem diferentes! Tire mais.'
                : 'Com azar, saem todas diferentes! Tire mais.',
            summary,
            ['nao'],
          )
        return xnotYet(`Com azar, ainda não veio ${config.want}. Tire mais!`, summary, ['nao'])
      }
      if (n > solution.count)
        return xnotYet('Deu certo, mas dá com menos. Olhe quando ficou certo!', summary, ['demais'])
      return xok(solution.explanation, summary)
    },
    hasCheckButton: () => false,
    decides: (_config, before, after) => !before.drawn && after.drawn,
  },
)

// ── E14 O código dos símbolos ────────────────────────────────────────────────────────────────

export const CODIGO_SIMBOLOS = [
  'estrela',
  'lua',
  'quadrado',
  'triangulo',
  'bola',
  'coracao',
] as const
export type CodigoSimbolo = (typeof CODIGO_SIMBOLOS)[number]
/** Até quanto vai o controle de − e + (R2 e o brinquedo do cartão). */
export const CODIGO_MAX = 9

const codigoConfig = z
  .strictObject({
    mechanic: z.literal('codigo'),
    stage: xstage,
    /** Os símbolos, na ordem dos controles (até três). */
    symbols: z.array(z.enum(CODIGO_SIMBOLOS)).min(1).max(3).refine(xunique).readonly(),
    /** As pistas: os símbolos somados (pelo índice em `symbols`) e o total. */
    clues: z
      .array(
        z
          .strictObject({ terms: z.array(xint(0, 2)).min(2).max(3).readonly(), total: xint(1, 30) })
          .readonly(),
      )
      .min(1)
      .max(3)
      .readonly(),
    /** R1: os cubos da mesa na pista 1 e na pista 2. */
    cubes: z
      .tuple([xint(2, 20), xint(1, 20)])
      .readonly()
      .optional(),
    /** O cartão: o símbolo da pergunta (índice em `symbols`). */
    ask: xint(0, 2).optional(),
    card: card.optional(),
  })
  .readonly()
const codigoPlay = z
  .strictObject({
    mechanic: z.literal('codigo'),
    /** O valor de cada símbolo (R1: os cubos no saquinho da pista 2). */
    values: z.array(xint(0, 30)).max(3).readonly(),
    /** R1: os cubos em cada saquinho da pista 1 (os dois do mesmo símbolo). */
    split: z.tuple([xint(0, 20), xint(0, 20)]).readonly(),
  })
  .readonly()
const codigoSolution = z
  .strictObject({
    mechanic: z.literal('codigo'),
    /** O valor de cada símbolo. */
    values: z.array(xint(0, 30)).min(1).max(3).readonly(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CodigoConfig = z.infer<typeof codigoConfig>
type CodigoPlay = z.infer<typeof codigoPlay>

/** A soma de uma pista com estes valores (público: a tela acende a pista que fecha). */
export function codigoSoma(
  clue: Readonly<{ terms: readonly number[] }>,
  values: readonly number[],
): number {
  return clue.terms.reduce((sum, term) => sum + (values[term] ?? 0), 0)
}

/** R1: o valor do primeiro símbolo, se a pista 1 fechou (iguais e todos os cubos usados). */
export function codigoPrimeira(config: CodigoConfig, play: CodigoPlay): number | null {
  const [a, b] = play.split
  return a === b && a + b === config.clues[0]?.total ? a : null
}

/** Os valores que valem nas pistas: no R1, o saquinho repartido e o da pista 2. */
export function codigoValores(config: CodigoConfig, play: CodigoPlay): number[] {
  if (config.stage !== 'objeto') return [...play.values]
  const first = codigoPrimeira(config, play)
  return [first ?? -99, play.values[1] ?? 0]
}

/** Cada pista fechou? */
export function codigoPistas(config: CodigoConfig, play: CodigoPlay): boolean[] {
  const values = codigoValores(config, play)
  return config.clues.map((clue) => codigoSoma(clue, values) === clue.total)
}

/** As soluções possíveis (para conferir que há uma só; para no segundo achado). */
function codigoSolucoes(config: CodigoConfig): number[][] {
  const out: number[][] = []
  const n = config.symbols.length
  const top = Math.max(...config.clues.map((clue) => clue.total))
  const values = Array<number>(n).fill(0)
  const walk = (index: number) => {
    if (out.length > 1) return
    if (index === n) {
      if (config.clues.every((clue) => codigoSoma(clue, values) === clue.total))
        out.push([...values])
      return
    }
    for (let value = 0; value <= top; value++) {
      values[index] = value
      walk(index + 1)
    }
  }
  walk(0)
  return out
}

type Nome = Readonly<{ um: string; muitos: string; f: boolean }>
const CODIGO_NOME: Record<CodigoSimbolo, Nome> = {
  estrela: { um: 'estrela', muitos: 'estrelas', f: true },
  lua: { um: 'lua', muitos: 'luas', f: true },
  quadrado: { um: 'quadrado', muitos: 'quadrados', f: false },
  triangulo: { um: 'triângulo', muitos: 'triângulos', f: false },
  bola: { um: 'bolinha', muitos: 'bolinhas', f: true },
  coracao: { um: 'coração', muitos: 'corações', f: false },
}
const maiuscula = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** “Três quadrados dão”, “Coração mais estrela dá”. */
function codigoPistaNome(config: CodigoConfig, terms: readonly number[]): string {
  const names = terms.map((term) => CODIGO_NOME[config.symbols[term] ?? 'estrela'])
  const first = names[0] ?? CODIGO_NOME.estrela
  if (names.every((name) => name === first)) {
    const quantos = names.length === 2 ? (first.f ? 'Duas' : 'Dois') : 'Três'
    return `${quantos} ${first.muitos} dão`
  }
  return `${maiuscula(names.map((name) => name.um).join(' mais '))} dá`
}

const codigo = defineExplorador(
  { config: codigoConfig, play: codigoPlay, solution: codigoSolution },
  {
    label: 'O código dos símbolos',
    guide: {
      skill: 'Símbolos com valor fixo',
      home: 'O mesmo símbolo vale sempre o mesmo número. Inventem códigos com figurinhas e descubram juntos quanto vale cada uma.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      const n = config.symbols.length
      if (config.clues.some((clue) => clue.terms.some((term) => term >= n)))
        return [['clues'], 'A pista usa um símbolo que não existe.']
      if (config.stage === 'objeto') {
        const [one, two] = config.clues
        if (
          n !== 2 ||
          config.clues.length !== 2 ||
          one?.terms.join() !== '0,0' ||
          two?.terms.join() !== '0,1'
        )
          return [['clues'], 'No R1: pista 1 = A + A, pista 2 = A + B.']
        if (!config.cubes || config.cubes[0] !== one.total || config.cubes[1] < two.total)
          return [
            ['cubes'],
            'Os cubos da mesa: o total da pista 1; na pista 2, pelo menos o total.',
          ]
      } else if (config.cubes) return [['cubes'], 'Cubos só no R1.']
      if (config.card && (config.ask === undefined || config.ask >= n))
        return [['ask'], 'O cartão pergunta o valor de um dos símbolos.']
      const all = codigoSolucoes(config)
      if (all.length !== 1) return [['clues'], 'As pistas precisam de uma solução só.']
      if (config.stage !== 'objeto' && all[0]?.some((value) => value > CODIGO_MAX))
        return [['clues'], `Os valores vão até ${CODIGO_MAX}.`]
      return null
    },
    solutionIssue(config, solution) {
      const [only] = codigoSolucoes(config)
      return only && only.join() === solution.values.join()
        ? null
        : 'Os valores não fecham todas as pistas.'
    },
    cardExpected(config, options) {
      const [only] = codigoSolucoes(config)
      if (!only || config.ask === undefined) return null
      const index = numberAt(options, only[config.ask] ?? -1)
      return index < 0 ? null : index
    },
    initialPlay: (config) => ({
      mechanic: 'codigo',
      values: config.symbols.map(() => 0),
      split: [0, 0],
    }),
    playIssue(config, play) {
      if (play.values.length !== config.symbols.length) return 'Um valor para cada símbolo.'
      if (config.stage === 'objeto') {
        const [first, second] = config.cubes ?? [0, 0]
        if (play.split[0] + play.split[1] > first) return 'Mais cubos do que há na mesa.'
        if ((play.values[1] ?? 0) > second) return 'Mais cubos do que há na mesa.'
      } else if (play.values.some((value) => value > CODIGO_MAX))
        return `Os valores vão até ${CODIGO_MAX}.`
      return null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.split[0] + play.split[1] + (play.values[1] ?? 0) > 0
        : play.values.some((value) => value > 0),
    evaluate(config, solution, play) {
      if (config.stage === 'objeto') {
        const [a, b] = play.split
        const one = config.clues[0]
        const two = config.clues[1]
        const left = (one?.total ?? 0) - a - b
        const symbolA = CODIGO_NOME[config.symbols[0] ?? 'estrela']
        const symbolB = CODIGO_NOME[config.symbols[1] ?? 'lua']
        const moon = play.values[1] ?? 0
        const summary = `Saquinhos ${a} e ${b}; ${symbolB.um} ${moon}.`
        if (left > 0)
          return xnotYet(`Ainda há cubos na mesa. A pista diz ${one?.total}: use todos.`, summary, [
            'mesa',
          ])
        if (a !== b)
          return xnotYet(
            `Ficou ${a} e ${b}. As ${symbolA.muitos} são iguais: o mesmo em cada saquinho.`,
            summary,
            ['pista-0', 'saco-0', 'saco-1'],
          )
        const total = two?.total ?? 0
        if (a + moon === total) return xok(solution.explanation, summary)
        const na = symbolB.f ? 'na' : 'no'
        const marks = ['pista-1', 'saco-2']
        if (moon === total)
          return xnotYet(
            `${symbolA.f ? 'A' : 'O'} ${symbolA.um} já tem ${a}! ${maiuscula(na)} ${symbolB.um} vai só o que falta para ${total}.`,
            summary,
            marks,
          )
        if (moon === 0)
          return xnotYet(
            `${symbolB.f ? 'A' : 'O'} ${symbolB.um} está ${symbolB.f ? 'vazia' : 'vazio'}. Ponha cubos ${na} ${symbolB.um}.`,
            summary,
            marks,
          )
        return xnotYet(
          a + moon < total
            ? `${a} e ${moon} dão ${a + moon}. Ainda falta para ${total}.`
            : `${a} e ${moon} dão ${a + moon}. Passou de ${total}!`,
          summary,
          marks,
        )
      }
      const summary = `${maiuscula(
        config.symbols
          .map((symbol, index) => `${CODIGO_NOME[symbol].um} ${play.values[index] ?? 0}`)
          .join(', '),
      )}.`
      const wrong = config.clues.findIndex((clue) => codigoSoma(clue, play.values) !== clue.total)
      const clue = config.clues[wrong]
      if (!clue) return xok(solution.explanation, summary)
      return xnotYet(
        `${codigoPistaNome(config, clue.terms)} ${codigoSoma(clue, play.values)}, não ${clue.total}. ${wrong === 0 ? 'Cada símbolo vale o mesmo.' : 'Mude um valor.'}`,
        summary,
        [`pista-${wrong}`],
      )
    },
    hasCheckButton: () => true,
    decides(config, before, after) {
      const solved = (play: CodigoPlay) => codigoPistas(config, play).every(Boolean)
      return !solved(before) && solved(after)
    },
  },
)

// ── E15 As caixas da fábrica ─────────────────────────────────────────────────────────────────

/** R1: até quantos cabem numa bandeja (passar de 6 já se vê). */
export const BANDEJA_LOTADA = 9

const bandejasConfig = z
  .strictObject({
    mechanic: z.literal('bandejas'),
    stage: xstage,
    /** Quantos biscoitos há. */
    total: xint(1, 60),
    /** Quantos em cada bandeja (R1) ou caixa. */
    size: xint(2, 9),
    /** Bandejas ou caixas na mesa no começo, e o máximo (com “mais uma caixa”). */
    start: xint(1, 8),
    max: xint(1, 8),
    /** R1 pergunta quantos ao todo; as caixas, quantas caixas. */
    ask: z.enum(['todos', 'caixas']),
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const bandejasPlay = z
  .strictObject({
    mechanic: z.literal('bandejas'),
    /** Quantos biscoitos em cada bandeja ou caixa (as caixas novas entram no fim). */
    fill: z.array(xint(0, BANDEJA_LOTADA)).min(1).max(8).readonly(),
    answer: xint(0, 999).nullable(),
  })
  .readonly()
const bandejasSolution = z
  .strictObject({
    mechanic: z.literal('bandejas'),
    answer: xint(0, 999),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type BandejasConfig = z.infer<typeof bandejasConfig>

const bandejasCerta = (config: BandejasConfig) =>
  config.ask === 'todos' ? config.total : Math.ceil(config.total / config.size)

const bandejas = defineExplorador(
  { config: bandejasConfig, play: bandejasPlay, solution: bandejasSolution },
  {
    label: 'As caixas da fábrica',
    guide: {
      skill: 'Grupos iguais, repartir e o que sobra',
      home: 'Os que sobram também precisam de lugar. Guardem brinquedos em caixas iguais e contem quantas caixas usaram.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      if (config.start > config.max) return [['start'], 'Começa com mais caixas que o máximo.']
      if (config.ask === 'todos') {
        if (config.stage !== 'objeto') return [['ask'], '“Quantos ao todo” é a pergunta do R1.']
        if (config.start !== config.max || config.total !== config.start * config.size)
          return [['total'], 'No R1 os biscoitos enchem as bandejas certinho.']
      } else if (config.max < Math.ceil(config.total / config.size))
        return [['max'], 'Não há caixas para guardar todos.']
      if (!config.card && !config.options) return [['options'], 'Faltam as cartas.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.answer !== bandejasCerta(config))
        return 'A resposta não confere com os biscoitos.'
      if (config.options && !config.options.includes(solution.answer))
        return 'A resposta precisa estar nas cartas.'
      return whysIssue(solution.whys, config.options, solution.answer)
    },
    cardExpected(config, options) {
      const index = numberAt(options, bandejasCerta(config))
      return index < 0 ? null : index
    },
    initialPlay: (config) => ({
      mechanic: 'bandejas',
      fill: Array.from({ length: config.start }, () => 0),
      answer: null,
    }),
    playIssue(config, play) {
      if (play.fill.length < config.start || play.fill.length > config.max)
        return 'Caixas demais ou de menos.'
      if (config.ask === 'caixas' && play.fill.some((n) => n > config.size))
        return 'A caixa não leva tantos.'
      if (play.fill.reduce((sum, n) => sum + n, 0) > config.total)
        return 'Mais biscoitos do que há.'
      if (play.answer !== null && config.options && !config.options.includes(play.answer))
        return 'Essa carta não está na mesa.'
      return null
    },
    answered: (_config, play) => play.answer !== null || play.fill.some((n) => n > 0),
    evaluate(config, solution, play) {
      const guardados = play.fill.reduce((sum, n) => sum + n, 0)
      const sobra = config.total - guardados
      const summary = `${play.fill.join(', ')}${play.answer === null ? '' : `; carta ${play.answer}`}.`
      if (config.ask === 'todos') {
        if (sobra > 0) return xnotYet(`Ainda há ${sobra} biscoitos na mesa.`, summary, ['mesa'])
        const ruins = play.fill.flatMap((n, index) => (n === config.size ? [] : [index]))
        if (ruins.length)
          return xnotYet(
            `Esta bandeja tem ${play.fill[ruins[0] ?? 0]}. São ${config.size} em cada.`,
            summary,
            ruins.map((index) => `bandeja-${index}`),
          )
      }
      if (play.answer === null) {
        if (config.ask === 'caixas' && sobra > 0)
          return play.fill.some((n) => n < config.size)
            ? xnotYet(`Ainda sobram ${sobra} biscoitos. Guarde todos.`, summary, ['pilha'])
            : xnotYet(
                `As caixas estão cheias e ainda sobram ${sobra}. Pegue mais uma caixa.`,
                summary,
                ['mais'],
              )
        return xnotYet('Escolha o número nas cartas.', summary)
      }
      if (play.answer === solution.answer) return xok(solution.explanation, summary)
      return xnotYet(
        whyOf(
          solution.whys,
          play.answer,
          config.ask === 'todos'
            ? `Conte de ${config.size} em ${config.size}.`
            : 'Conte as caixas usadas.',
        ),
        summary,
        config.ask === 'todos' ? [`carta-${play.answer}`] : ['pilha', `carta-${play.answer}`],
      )
    },
    hasCheckButton: () => true,
    decides: (_config, before, after) => after.answer !== null && after.answer !== before.answer,
  },
)

// ── E16 A unidade importa ────────────────────────────────────────────────────────────────────

const jarrasConfig = z
  .strictObject({
    mechanic: z.literal('jarras'),
    stage: xstage,
    /** R1: as duas jarras e quantos copos cabem em cada. */
    jars: z
      .array(z.strictObject({ shape: z.enum(['alta', 'baixa']), cups: xint(1, 9) }).readonly())
      .length(2)
      .refine((jars) => xunique(jars.map((jar) => jar.shape)))
      .readonly()
      .optional(),
    /** R2 e o cartão: o comprimento em palitos, quantos pequenos cabem num palito e qual é. */
    length: xint(1, 8).optional(),
    per: xint(2, 4).optional(),
    small: z.enum(['borracha', 'clipe']).optional(),
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const jarrasPlay = z
  .strictObject({
    mechanic: z.literal('jarras'),
    /** R1: os copos despejados em cada jarra. */
    cups: z.array(xint(0, 9)).max(2).readonly(),
    /** R1: a jarra escolhida. */
    jar: xint(0, 1).nullable(),
    /** R2: as borrachas postas na mesa. */
    placed: xint(0, 32),
    /** Cartão: os palitos já trocados por clipes. */
    swapped: z.array(xint(0, 7)).max(8).refine(xunique).readonly(),
    /** R2: a carta escolhida. */
    answer: xint(0, 999).nullable(),
  })
  .readonly()
const jarrasSolution = z
  .strictObject({
    mechanic: z.literal('jarras'),
    /** R1: a jarra que guarda mais (índice); nas outras, quantos pequenos. */
    answer: xint(0, 999),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type JarrasConfig = z.infer<typeof jarrasConfig>

const jarrasCerta = (config: JarrasConfig) => {
  if (config.jars) {
    const [a, b] = config.jars
    return (a?.cups ?? 0) > (b?.cups ?? 0) ? 0 : 1
  }
  return (config.length ?? 0) * (config.per ?? 0)
}

const jarras = defineExplorador(
  { config: jarrasConfig, play: jarrasPlay, solution: jarrasSolution },
  {
    label: 'A unidade importa',
    guide: {
      skill: 'A unidade de medida: a menor dá número maior',
      home: 'Medir com uma coisa menor dá um número maior. Meçam a mesa com palmos e com canetas e comparem.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      if (config.stage === 'objeto') {
        if (!config.jars) return [['jars'], 'O R1 tem as duas jarras.']
        if (config.jars[0]?.cups === config.jars[1]?.cups)
          return [['jars'], 'Uma jarra precisa guardar mais.']
        if (config.length || config.per || config.small || config.options)
          return [['jars'], 'O R1 só tem as jarras.']
        return null
      }
      if (config.jars) return [['jars'], 'Jarras só no R1.']
      if (!config.length || !config.per || !config.small)
        return [['length'], 'Diga o comprimento, quantos cabem num palito e a unidade.']
      if (config.stage === 'desenho' && config.small !== 'borracha')
        return [['small'], 'O R2 cobre a mesa com borrachas.']
      if (config.stage === 'brinquedo' && config.small !== 'clipe')
        return [['small'], 'O cartão troca palitos por clipes.']
      if (config.stage === 'desenho' && !config.options) return [['options'], 'Faltam as cartas.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.answer !== jarrasCerta(config)) return 'A resposta não confere com a medida.'
      if (config.options && !config.options.includes(solution.answer))
        return 'A resposta precisa estar nas cartas.'
      return whysIssue(solution.whys, config.options, solution.answer)
    },
    cardExpected(config, options) {
      if (config.jars) return null
      const index = numberAt(options, jarrasCerta(config))
      return index < 0 ? null : index
    },
    initialPlay: (config) => ({
      mechanic: 'jarras',
      cups: config.jars ? [0, 0] : [],
      jar: null,
      placed: 0,
      swapped: [],
      answer: null,
    }),
    playIssue(config, play) {
      if (config.jars) {
        if (play.cups.length !== 2) return 'Uma conta de copos para cada jarra.'
        if (play.cups.some((n, index) => n > (config.jars?.[index]?.cups ?? 0)))
          return 'A jarra não leva tantos copos.'
        return null
      }
      if (play.placed > (config.length ?? 0) * (config.per ?? 0))
        return 'Mais borrachas do que cabem na mesa.'
      if (play.swapped.some((index) => index >= (config.length ?? 0))) return 'Palito desconhecido.'
      if (play.answer !== null && config.options && !config.options.includes(play.answer))
        return 'Essa carta não está na mesa.'
      return null
    },
    answered: (config, play) =>
      config.jars
        ? play.jar !== null
        : play.answer !== null || play.placed > 0 || play.swapped.length > 0,
    evaluate(config, solution, play) {
      if (config.jars) {
        const summary = `Copos ${play.cups.join(' e ')}; jarra ${play.jar === null ? 'nenhuma' : (config.jars[play.jar]?.shape ?? '')}.`
        if (play.jar === null) return xnotYet('Toque na jarra que guarda mais suco.', summary)
        if (play.jar === solution.answer) return xok(solution.explanation, summary)
        const cheias = play.cups.every((n, index) => n === config.jars?.[index]?.cups)
        const parece =
          config.jars[play.jar]?.shape === 'alta' ? 'A alta parece maior' : 'A baixa é mais larga'
        return xnotYet(
          cheias
            ? `${parece}, mas conte os copos: ${play.cups[play.jar]} contra ${play.cups[1 - play.jar]}.`
            : `${parece}, mas conte os copos. Encha as duas.`,
          summary,
          [`jarra-${play.jar}`],
        )
      }
      const all = (config.length ?? 0) * (config.per ?? 0)
      const clipes = config.small === 'clipe'
      const summary = `${clipes ? play.swapped.length * (config.per ?? 0) : play.placed} ${config.small}s${play.answer === null ? '' : `; carta ${play.answer}`}.`
      if (play.answer === null)
        return xnotYet(
          clipes
            ? play.swapped.length < (config.length ?? 0)
              ? 'Ainda há palitos para trocar por clipes.'
              : 'Escolha o número nas cartas.'
            : play.placed < all
              ? 'Ponha borrachas até cobrir a mesa toda.'
              : 'Escolha o número nas cartas.',
          summary,
        )
      if (play.answer === solution.answer) return xok(solution.explanation, summary)
      return xnotYet(whyOf(solution.whys, play.answer, 'Conte as unidades pequenas.'), summary, [
        `carta-${play.answer}`,
      ])
    },
    hasCheckButton: () => false,
    decides: (config, before, after) =>
      config.jars
        ? after.jar !== null && after.jar !== before.jar
        : after.answer !== null && after.answer !== before.answer,
  },
)

export const M4_MECHANICS = ['semolhar', 'codigo', 'bandejas', 'jarras'] as const
export const M4_CONFIGS = [semolharConfig, codigoConfig, bandejasConfig, jarrasConfig] as const
export const M4_PLAYS = [semolharPlay, codigoPlay, bandejasPlay, jarrasPlay] as const
export const M4_SOLUTIONS = [
  semolharSolution,
  codigoSolution,
  bandejasSolution,
  jarrasSolution,
] as const
export const M4_LOGICA = { semolhar, codigo, bandejas, jarras } as const
