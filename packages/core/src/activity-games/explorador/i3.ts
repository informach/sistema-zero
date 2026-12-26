import { z } from 'zod'
import { card, cardSolution, type FaiscaCardOption, paperMark } from '../comum'
import {
  defineExplorador,
  xachados,
  xconcordaCom,
  xconcordou,
  xexplanation,
  xfalaCerta,
  xint,
  xnotYet,
  xok,
  xoptions,
  xplaca,
  xshortText,
  xstage,
  xunique,
  xveredito,
  xwhys,
} from './base'

/**
 * Explorador · Intermediário · acampamento 3 (Igualdades e caminhos): jogos I09–I12.
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`. Peças do Intermediário em `./base`: `xplaca`
 * (o Dedé ou a Debinha dá uma resposta), `xveredito` e `xconcordou` (conferir) e `xachados`
 * (achar todos, a lista na jogada).
 *
 * Os brinquedos dos protótipos do canvas do Explorador Intermediário (`I09-Trocas`,
 * `I10-Esquinas`, `I11-Dobrar`, `I12-LaNaFrente`), cada um com as variantes objeto (R1), desenho
 * (R2) e o brinquedo do cartão (R3, só apoio: quem confere é o cartão).
 */

type Stage = z.infer<typeof xstage>
type Issue = [string[], string] | null
type Whys = readonly Readonly<{ value: number; text: string }>[] | undefined

const porqueDe = (whys: Whys, value: number) => whys?.find((item) => item.value === value)?.text

/** O cartão vai só no brinquedo (R3); `kind` é o tipo das alternativas. */
function cardIssue(
  config: Readonly<{ stage: Stage; card?: z.infer<typeof card> }>,
  kind: FaiscaCardOption['kind'] = 'numero',
): Issue {
  if ((config.stage === 'brinquedo') !== Boolean(config.card))
    return [['card'], 'O cartão de desafio vai só no brinquedo (rodada 3).']
  if (config.card?.options.some((option) => option.kind !== kind))
    return [
      ['card', 'options'],
      kind === 'numero'
        ? 'As alternativas deste cartão são números.'
        : 'As alternativas deste cartão são papéis abertos.',
    ]
  return null
}

/** O índice da alternativa com esse número, ou `null`. */
function numberAt(options: readonly FaiscaCardOption[], value: number): number | null {
  const index = options.findIndex((option) => option.kind === 'numero' && option.value === value)
  return index >= 0 ? index : null
}

/** Os porquês das cartas erradas: cada um de uma carta que existe, nunca da certa. */
function whysIssue(options: readonly number[] | undefined, answer: number, whys: Whys) {
  if (options && !options.includes(answer)) return 'A carta certa precisa estar entre as cartas.'
  if (whys?.some((item) => item.value === answer)) return 'O porquê é das cartas erradas.'
  if (options && whys?.some((item) => !options.includes(item.value)))
    return 'O porquê é de uma carta que não existe.'
  return null
}

// ── I09 A balança das trocas ────────────────────────────────────────────────────────────────

/** As peças da balança: as frutas (R1), os sacos e cubos (R2), as estrelas e bolas (R3). */
export const EXPLORADOR_TROCAS_ITENS = [
  'abacaxi',
  'maca',
  'morango',
  'estrela',
  'bola',
  'cubo',
  'saco',
] as const
export type TrocasItem = (typeof EXPLORADOR_TROCAS_ITENS)[number]
const item = z.enum(EXPLORADOR_TROCAS_ITENS)
/** O nome falado de cada peça (um, vários e com artigo). */
export const EXPLORADOR_TROCAS_NOMES: Readonly<
  Record<TrocasItem, { um: string; varios: string; o: string }>
> = {
  abacaxi: { um: 'abacaxi', varios: 'abacaxis', o: 'o abacaxi' },
  maca: { um: 'maçã', varios: 'maçãs', o: 'a maçã' },
  morango: { um: 'morango', varios: 'morangos', o: 'o morango' },
  estrela: { um: 'estrela', varios: 'estrelas', o: 'a estrela' },
  bola: { um: 'bola', varios: 'bolas', o: 'a bola' },
  cubo: { um: 'cubo', varios: 'cubos', o: 'o cubo' },
  saco: { um: 'saco', varios: 'sacos', o: 'o saco' },
}
/** A cesta (ou a caixa) põe no máximo isto no prato da direita. */
export const EXPLORADOR_TROCAS_CESTA = 12

const trocasConfig = z
  .strictObject({
    mechanic: z.literal('trocas'),
    stage: xstage,
    /** As balancinhas-dica travadas (objeto e brinquedo): uma peça pesa o mesmo que outras. */
    dicas: z
      .array(z.strictObject({ de: item, para: z.array(item).min(1).max(4).readonly() }).readonly())
      .min(1)
      .max(3)
      .readonly()
      .optional(),
    /** O prato da esquerda no começo. */
    esquerda: z.array(item).min(1).max(16).readonly(),
    /** Desenho: o prato da direita no começo (a balança começa reta). */
    direita: z.array(item).max(16).readonly().optional(),
    /** Objeto e brinquedo: o que a cesta (ou a caixa) põe no prato da direita. */
    cesta: item.optional(),
    /** Desenho: as cartas, quando sobra um saco sozinho. */
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const trocasPlay = z
  .strictObject({
    mechanic: z.literal('trocas'),
    /**
     * Objeto e brinquedo: o prato da esquerda agora, cada peça com o índice da peça do começo de
     * onde ela veio (a troca pela dica não muda o peso de cada uma).
     */
    esquerda: z
      .array(z.tuple([item, xint(0, 15)]).readonly())
      .max(24)
      .readonly(),
    /** Objeto e brinquedo: quantas peças da cesta estão no prato da direita. */
    direita: xint(0, EXPLORADOR_TROCAS_CESTA),
    /** Desenho: quantos sacos e quantos cubos saíram de cada lado (o mesmo dos dois). */
    tirados: z.tuple([xint(0, 16), xint(0, 16)]).readonly(),
    /** Desenho: a carta escolhida. */
    answer: xint(0, 999).nullable(),
  })
  .readonly()
const trocasSolution = z
  .strictObject({
    mechanic: z.literal('trocas'),
    /** Objeto e brinquedo: as peças da cesta que equilibram. Desenho: quanto pesa um saco. */
    answer: xint(1, 99),
    /** O porquê das respostas erradas típicas (“Três é só a maçã. E o abacaxi?”). */
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type TrocasConfig = z.infer<typeof trocasConfig>
type TrocasPlay = z.infer<typeof trocasPlay>

/** O peso de uma peça em peças da cesta, pelas dicas (ou `null`, se não dá para saber). */
export function exploradorTrocasPeso(
  config: TrocasConfig,
  peca: TrocasItem,
  fundo = 0,
): number | null {
  if (peca === config.cesta) return 1
  if (fundo > 4) return null
  const dica = config.dicas?.find((entry) => entry.de === peca)
  if (!dica) return null
  let total = 0
  for (const parte of dica.para) {
    const peso = exploradorTrocasPeso(config, parte, fundo + 1)
    if (peso === null) return null
    total += peso
  }
  return total
}
/** O peso de uma lista de peças (`null` se alguma não tem peso). */
function pesoDe(config: TrocasConfig, pecas: readonly TrocasItem[]): number | null {
  let total = 0
  for (const peca of pecas) {
    const peso = exploradorTrocasPeso(config, peca)
    if (peso === null) return null
    total += peso
  }
  return total
}
const conta = (pecas: readonly TrocasItem[], qual: TrocasItem) =>
  pecas.filter((peca) => peca === qual).length
/** Desenho: os sacos e os cubos de cada lado, agora (depois de tirar dos dois). */
export function exploradorTrocasLados(config: TrocasConfig, play: TrocasPlay) {
  const [sacos, cubos] = play.tirados
  const direita = config.direita ?? []
  return {
    esquerda: {
      sacos: conta(config.esquerda, 'saco') - sacos,
      cubos: conta(config.esquerda, 'cubo') - cubos,
    },
    direita: { sacos: conta(direita, 'saco') - sacos, cubos: conta(direita, 'cubo') - cubos },
  }
}
/** Desenho: sobrou um saco sozinho à esquerda (as cartas aparecem). */
export function exploradorTrocasSozinho(config: TrocasConfig, play: TrocasPlay): boolean {
  const { esquerda } = exploradorTrocasLados(config, play)
  return esquerda.sacos === 1 && esquerda.cubos === 0
}

const trocas = defineExplorador(
  { config: trocasConfig, play: trocasPlay, solution: trocasSolution },
  {
    label: 'A balança das trocas',
    guide: {
      skill: 'Trocas e tirar dos dois lados',
      home: 'Trocar uma peça pelo que ela pesa e tirar o mesmo dos dois lados deixam a balança reta. Brinquem com uma balança de cabide e moedas.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      if (config.stage === 'desenho') {
        if (config.dicas || config.cesta || !config.direita || !config.options)
          return [['direita'], 'No desenho vão os dois pratos e as cartas, sem dicas nem cesta.']
        const lados = [...config.esquerda, ...config.direita]
        if (lados.some((peca) => peca !== 'saco' && peca !== 'cubo'))
          return [['esquerda'], 'No desenho só há sacos e cubos.']
        const sacos = conta(config.esquerda, 'saco') - conta(config.direita, 'saco')
        const cubos = conta(config.direita, 'cubo') - conta(config.esquerda, 'cubo')
        if (sacos !== 1 || cubos <= 0 || !conta(config.direita, 'saco'))
          return [['direita'], 'A esquerda tem um saco a mais e a direita, mais cubos.']
        return null
      }
      if (!config.dicas || !config.cesta || config.direita || config.options)
        return [['dicas'], 'Aqui vão as dicas e a cesta, com a direita vazia.']
      if (!xunique(config.dicas.map((dica) => dica.de)))
        return [['dicas'], 'Uma dica para cada peça.']
      const peso = pesoDe(config, config.esquerda)
      if (peso === null)
        return [['esquerda'], 'Cada peça da esquerda vira peças da cesta pelas dicas.']
      if (peso > EXPLORADOR_TROCAS_CESTA) return [['esquerda'], 'A cesta não tem tantas peças.']
      if (config.esquerda.includes(config.cesta))
        return [['esquerda'], 'A esquerda começa sem peças da cesta.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage === 'desenho') {
        const direita = config.direita ?? []
        const saco = conta(direita, 'cubo') - conta(config.esquerda, 'cubo')
        if (solution.answer !== saco) return 'A resposta não bate com a balança.'
        return whysIssue(config.options, solution.answer, solution.whys)
      }
      if (solution.answer !== pesoDe(config, config.esquerda))
        return 'A resposta não bate com a balança.'
      return whysIssue(undefined, solution.answer, solution.whys)
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo'
        ? numberAt(options, pesoDe(config, config.esquerda) ?? -1)
        : null,
    initialPlay: (config) => ({
      mechanic: 'trocas',
      esquerda:
        config.stage === 'desenho'
          ? []
          : config.esquerda.map((peca, index) => [peca, index] as const),
      direita: 0,
      tirados: [0, 0],
      answer: null,
    }),
    playIssue(config, play) {
      if (config.stage === 'desenho') {
        if (play.esquerda.length || play.direita) return 'No desenho não se troca nem se põe peça.'
        const { esquerda, direita } = exploradorTrocasLados(config, play)
        if (esquerda.sacos < 1 || direita.sacos < 0 || esquerda.cubos < 0 || direita.cubos < 0)
          return 'Tirou peças que não existem.'
        if (play.answer !== null) {
          if (!config.options?.includes(play.answer)) return 'Carta desconhecida.'
          if (!exploradorTrocasSozinho(config, play)) return 'As cartas vêm com o saco sozinho.'
        }
        return null
      }
      if (play.tirados[0] || play.tirados[1] || play.answer !== null)
        return 'Aqui não se tira dos dois lados.'
      const origens = config.esquerda.map((peca) => exploradorTrocasPeso(config, peca) ?? 0)
      const somas = origens.map(() => 0)
      for (const [peca, origem] of play.esquerda) {
        const peso = exploradorTrocasPeso(config, peca)
        if (peso === null || origem >= origens.length) return 'Peça desconhecida.'
        somas[origem] = (somas[origem] ?? 0) + peso
      }
      if (somas.some((soma, index) => soma !== origens[index]))
        return 'A troca mudou o peso da esquerda.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'desenho'
        ? play.answer !== null || play.tirados[0] + play.tirados[1] > 0
        : play.direita > 0,
    evaluate(config, solution, play) {
      if (config.stage === 'desenho') {
        if (play.answer === null)
          return xnotYet(
            exploradorTrocasSozinho(config, play)
              ? 'Escolha nas cartas quanto pesa um saco.'
              : 'Tire dos dois lados até sobrar um saco sozinho.',
            `Tirou ${play.tirados[0]} saco e ${play.tirados[1]} cubos de cada lado.`,
          )
        const summary = `Um saco vale ${play.answer}.`
        if (play.answer === solution.answer) return xok(solution.explanation, summary)
        return xnotYet(
          porqueDe(solution.whys, play.answer) ??
            'Olhe a balança: quantos cubos ficaram do outro lado do saco?',
          summary,
          [`carta-${play.answer}`],
        )
      }
      const cesta = EXPLORADOR_TROCAS_NOMES[config.cesta ?? 'cubo']
      const n = play.direita
      const summary = `${n} ${n === 1 ? cesta.um : cesta.varios} na direita; ${play.esquerda.length} peças na esquerda.`
      if (!n) return xnotYet(`Toque na cesta para pôr ${cesta.varios} na direita.`, summary)
      if (n === solution.answer) return xok(solution.explanation, summary)
      // Contou só uma peça da esquerda: piscam as outras (as que ficaram de fora da conta).
      const pesos = config.esquerda.map((peca) => exploradorTrocasPeso(config, peca) ?? 0)
      const so = pesos.indexOf(n)
      const marks =
        so >= 0 ? pesos.flatMap((_, index) => (index === so ? [] : [`origem-${index}`])) : []
      const frutas = config.esquerda.every((peca) => peca === 'abacaxi' || peca === 'maca')
      return xnotYet(
        porqueDe(solution.whys, n) ??
          `A balança pende. Troque ${frutas ? 'as frutas' : 'as peças'} por ${cesta.varios} para saber.`,
        summary,
        marks,
      )
    },
    hasCheckButton: (config) => config.stage === 'objeto',
    decides: (config, before, after) =>
      config.stage === 'desenho' && after.answer !== null && after.answer !== before.answer,
  },
)

// ── I10 Contar pelas esquinas ───────────────────────────────────────────────────────────────

const esquinasConfig = z
  .strictObject({
    mechanic: z.literal('esquinas'),
    stage: xstage,
    /** Quarteirões para a direita e para cima, de A (embaixo, à esquerda) até B. */
    cols: xint(1, 6),
    rows: xint(1, 4),
    card: card.optional(),
  })
  .readonly()
const esquinasPlay = z
  .strictObject({
    mechanic: z.literal('esquinas'),
    /** Objeto: o caminho que a criança está desenhando (C sobe, D vai para a direita). */
    rota: z.string().regex(/^[CD]{0,10}$/),
    /** Objeto: os caminhos que chegaram a B e foram para o álbum. */
    achados: xachados,
    /** Objeto: quantas vezes tocou em “Achei todos” (o toque que decide). */
    acheiTodos: xint(0, 999),
    /** Desenho e brinquedo: os números escritos nas esquinas de dentro ([coluna, linha, número]). */
    valores: z
      .array(z.tuple([xint(0, 6), xint(0, 4), xint(0, 999)]).readonly())
      .max(24)
      .readonly(),
    /** Desenho: a carta escolhida na esquina B (o toque que decide). */
    escolha: xint(0, 999).nullable(),
  })
  .readonly()
const esquinasSolution = z
  .strictObject({
    mechanic: z.literal('esquinas'),
    /** Quantos caminhos curtos levam de A até B. */
    answer: xint(1, 999),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type EsquinasConfig = z.infer<typeof esquinasConfig>
type EsquinasPlay = z.infer<typeof esquinasPlay>

/** Quantos caminhos curtos chegam à esquina (i, j) (a soma das duas que chegam nela). */
export function exploradorEsquinasConta(i: number, j: number): number {
  let total = 1
  for (let k = 1; k <= j; k++) total = (total * (i + k)) / k
  return Math.round(total)
}
/** Todos os caminhos curtos de A até B, em C (sobe) e D (direita): os que sobem primeiro antes. */
export function exploradorEsquinasCaminhos(config: Readonly<{ cols: number; rows: number }>) {
  const out: string[] = []
  const anda = (rota: string, i: number, j: number) => {
    if (i === config.cols && j === config.rows) {
      out.push(rota)
      return
    }
    if (j < config.rows) anda(`${rota}C`, i, j + 1)
    if (i < config.cols) anda(`${rota}D`, i + 1, j)
  }
  anda('', 0, 0)
  return out
}
/** A esquina onde o caminho chegou ([coluna, linha], A é 0, 0). */
export function exploradorEsquinasPonta(rota: string): readonly [number, number] {
  let i = 0
  let j = 0
  for (const passo of rota) {
    if (passo === 'C') j++
    else i++
  }
  return [i, j]
}
/** O número escrito na esquina (as da borda já têm 1), ou `undefined`. */
export function exploradorEsquinasValor(
  play: Readonly<{ valores: EsquinasPlay['valores'] }>,
  i: number,
  j: number,
): number | undefined {
  if (i < 0 || j < 0) return undefined
  if (i === 0 || j === 0) return 1
  return play.valores.find(([a, b]) => a === i && b === j)?.[2]
}
const naMalha = (config: EsquinasConfig, i: number, j: number) =>
  i >= 0 && j >= 0 && i <= config.cols && j <= config.rows

const esquinas = defineExplorador(
  { config: esquinasConfig, play: esquinasPlay, solution: esquinasSolution },
  {
    label: 'Contar pelas esquinas',
    guide: {
      skill: 'Contar caminhos sem desenhar todos',
      home: 'Cada esquina soma os caminhos das duas que chegam nela. Desenhem o quarteirão em papel quadriculado e escrevam os números nas esquinas.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      if (config.stage === 'objeto' && exploradorEsquinasConta(config.cols, config.rows) > 6)
        return [['cols'], 'O álbum guarda até 6 caminhos.']
      if (config.cols + config.rows > 10) return [['cols'], 'Caminhos de até 10 quarteirões.']
      return null
    },
    solutionIssue: (config, solution) =>
      solution.answer === exploradorEsquinasConta(config.cols, config.rows)
        ? null
        : 'A resposta não bate com a malha.',
    cardExpected: (config, options) =>
      config.stage === 'brinquedo'
        ? numberAt(options, exploradorEsquinasConta(config.cols, config.rows))
        : null,
    initialPlay: () => ({
      mechanic: 'esquinas',
      rota: '',
      achados: [],
      acheiTodos: 0,
      valores: [],
      escolha: null,
    }),
    playIssue(config, play) {
      const total = config.cols + config.rows
      const valida = (rota: string) => {
        const [i, j] = exploradorEsquinasPonta(rota)
        return i <= config.cols && j <= config.rows
      }
      if (config.stage === 'objeto') {
        if (play.valores.length || play.escolha !== null) return 'Aqui se desenham caminhos.'
        if (!valida(play.rota) || play.rota.length >= total) return 'O caminho saiu da malha.'
        if (
          play.achados.some(
            (rota) => !/^[CD]+$/.test(rota) || rota.length !== total || !valida(rota),
          )
        )
          return 'Caminho do álbum que não chega a B.'
        return null
      }
      if (play.rota || play.achados.length || play.acheiTodos)
        return 'Aqui se escrevem números nas esquinas.'
      const vistos = new Set<string>()
      for (const [i, j, valor] of play.valores) {
        if (!naMalha(config, i, j) || i === 0 || j === 0) return 'Esquina desconhecida.'
        if (vistos.has(`${i},${j}`)) return 'A esquina já tem número.'
        vistos.add(`${i},${j}`)
        if (config.stage === 'desenho' && i === config.cols && j === config.rows)
          return 'O número de B vem na carta.'
        const esq = exploradorEsquinasValor(play, i - 1, j)
        const baixo = exploradorEsquinasValor(play, i, j - 1)
        if (esq === undefined || baixo === undefined) return 'Primeiro as esquinas que chegam nela.'
        if (valor !== esq + baixo) return 'Cada esquina soma as duas que chegam nela.'
      }
      if (play.escolha !== null) {
        if (config.stage !== 'desenho') return 'Sem cartas no brinquedo.'
        if (
          exploradorEsquinasValor(play, config.cols - 1, config.rows) === undefined ||
          exploradorEsquinasValor(play, config.cols, config.rows - 1) === undefined
        )
          return 'Primeiro as esquinas que chegam em B.'
      }
      return null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.acheiTodos > 0 || play.achados.length > 0
        : play.escolha !== null || play.valores.length > 0,
    evaluate(config, solution, play) {
      if (config.stage === 'objeto') {
        const summary = play.achados.length
          ? `Caminhos ${play.achados.join(', ')}.`
          : 'Nenhum caminho no álbum.'
        if (!play.achados.length)
          return xnotYet('Toque nas esquinas, uma vizinha da outra, de A até B.', summary)
        const todos = exploradorEsquinasCaminhos(config)
        if (todos.some((rota) => !play.achados.includes(rota)))
          return xnotYet('Ainda falta. Comece pelos que sobem primeiro.', summary, ['album'])
        return xok(solution.explanation, summary)
      }
      const esq = exploradorEsquinasValor(play, config.cols - 1, config.rows)
      const baixo = exploradorEsquinasValor(play, config.cols, config.rows - 1)
      const summary = `${play.valores.length} esquinas escritas; B ${play.escolha ?? '?'}.`
      if (play.escolha === null)
        return xnotYet('Cada esquina soma as duas que chegam nela. Vá até o B.', summary)
      if (play.escolha === solution.answer) return xok(solution.explanation, summary)
      return xnotYet(
        `Chegam ${esq} pela esquerda e ${baixo} por baixo: ${esq} mais ${baixo}.`,
        summary,
        ['setas', `carta-${play.escolha}`],
      )
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'objeto') return after.acheiTodos > before.acheiTodos
      return (
        config.stage === 'desenho' && after.escolha !== null && after.escolha !== before.escolha
      )
    },
  },
)

// ── I11 Dobrar, cortar e abrir ──────────────────────────────────────────────────────────────

/** Um furo do papel aberto, a partir do meio (o canto das dobras): -2 … 2. */
const furoAberto = z.tuple([xint(-2, 2), xint(-2, 2)]).readonly()
/** Um lugar de furo do papel dobrado em 4 (3 × 3; o 0, 0 é o canto das dobras). */
const lugar = z.tuple([xint(0, 2), xint(0, 2)]).readonly()

const dobrarConfig = z
  .strictObject({
    mechanic: z.literal('dobrar'),
    stage: xstage,
    /** Objeto: os furos do modelo aberto. */
    modelo: z.array(furoAberto).min(1).max(25).refine(xunique).readonly().optional(),
    /** Desenho: o retângulo [colunas, fileiras] e o pedaço recortado no canto de cima, à direita. */
    retangulo: z
      .tuple([xint(2, 10), xint(2, 8)])
      .readonly()
      .optional(),
    pedaco: z
      .tuple([xint(1, 9), xint(1, 7)])
      .readonly()
      .optional(),
    /** Desenho: a resposta da Debinha (ou do Dedé), para conferir. */
    placa: xplaca.optional(),
    /** Desenho: as cartas, depois de tirar o pedaço. */
    options: xoptions.optional(),
    /** Brinquedo: o corte no papel dobrado (no quarto de baixo, à direita, da folha 8 × 5). */
    corte: paperMark.optional(),
    card: card.optional(),
  })
  .readonly()
const dobrarPlay = z
  .strictObject({
    mechanic: z.literal('dobrar'),
    /** Objeto: os furos feitos no papel dobrado. */
    furos: z.array(lugar).max(9).refine(xunique).readonly(),
    /** Objeto: quantas vezes abriu o papel (o toque que decide). */
    abriu: xint(0, 999),
    /** Desenho: “Está certo” ou “Não está”. */
    veredito: xveredito,
    /** Desenho: contou as fileiras e tirou o pedaço. */
    contou: z.boolean(),
    tirou: z.boolean(),
    /** Desenho: a carta escolhida. */
    answer: xint(0, 999).nullable(),
    /** Brinquedo: quantas dobras já abriu (0, 1, 2). */
    abertas: xint(0, 2),
  })
  .readonly()
const dobrarSolution = z
  .strictObject({
    mechanic: z.literal('dobrar'),
    /** Objeto: quantos furos tem o papel aberto. Desenho: as casas que sobraram. Brinquedo: 4. */
    answer: xint(1, 99),
    whys: xwhys,
    /** Desenho: o recado de “Está certo”. */
    agree: xshortText.optional(),
    /** A fala da placa é verdadeira. */
    falaCerta: xfalaCerta,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type Furo = readonly [number, number]
type Marca = z.infer<typeof paperMark>

const chave = ([a, b]: Furo) => `${a},${b}`
/** Os furos do papel aberto: cada furo do papel dobrado em 4 vira quatro (os da dobra se juntam). */
export function exploradorDobrarAbertos(furos: readonly Furo[]): Furo[] {
  const out: Furo[] = []
  for (const [i, j] of furos)
    for (const furo of [
      [i, j],
      [-i, j],
      [i, -j],
      [-i, -j],
    ] as const)
      if (!out.some((visto) => visto[0] === furo[0] && visto[1] === furo[1])) out.push(furo)
  return out
}
/** O que difere do modelo: as chaves (`a,b`) dos furos a mais e dos que faltam. */
export function exploradorDobrarDiferenca(
  config: Readonly<{ modelo?: readonly Furo[] }>,
  furos: readonly Furo[],
) {
  const abertos = exploradorDobrarAbertos(furos).map(chave)
  const modelo = (config.modelo ?? []).map(chave)
  return {
    extra: abertos.filter((key) => !modelo.includes(key)),
    falta: modelo.filter((key) => !abertos.includes(key)),
  }
}
/**
 * O papel 8 × 5 aberto: o corte do quarto de baixo, à direita, espelhado nas duas dobras (a de pé,
 * entre as colunas 3 e 4, e a deitada, no meio da fileira 2). A ordem: o quarto de cima, à
 * esquerda; o de cima, à direita; o de baixo, à esquerda; o do corte.
 */
export function exploradorDobrarFolha(corte: Marca): Marca[] {
  const vira = (shape: Marca['shape']): Marca['shape'] =>
    shape === 'triangulo_direita'
      ? 'triangulo_esquerda'
      : shape === 'triangulo_esquerda'
        ? 'triangulo_direita'
        : shape
  return [
    { shape: vira(corte.shape), x: 7 - corte.x, y: 4 - corte.y },
    { shape: corte.shape, x: corte.x, y: 4 - corte.y },
    { shape: vira(corte.shape), x: 7 - corte.x, y: corte.y },
    { shape: corte.shape, x: corte.x, y: corte.y },
  ]
}
const mesmasMarcas = (a: readonly Marca[], b: readonly Marca[]) => {
  const key = (mark: Marca) => `${mark.shape}@${mark.x},${mark.y}`
  const left = new Set(a.map(key))
  return left.size === b.length && b.every((mark) => left.has(key(mark)))
}

const dobrar = defineExplorador(
  { config: dobrarConfig, play: dobrarPlay, solution: dobrarSolution },
  {
    label: 'Dobrar, cortar e abrir',
    guide: {
      skill: 'Simetria de dobra e área com recorte',
      home: 'Cada furo no papel dobrado atravessa todas as camadas. Dobrem papel em quatro, cortem um pedacinho e adivinhem antes de abrir.',
    },
    configIssue(config) {
      const issue = cardIssue(config, 'folha')
      if (issue) return issue
      const { modelo, retangulo, pedaco, placa, options, corte } = config
      if (config.stage === 'objeto') {
        if (!modelo || retangulo || pedaco || placa || options || corte)
          return [['modelo'], 'No objeto vai só o modelo aberto.']
        const quarto = modelo.filter(([a, b]) => a >= 0 && b >= 0)
        if (exploradorDobrarDiferenca(config, quarto).extra.length || quarto.length === 0)
          return [['modelo'], 'O modelo tem de sair de um papel dobrado em 4.']
        if (exploradorDobrarAbertos(quarto).length !== modelo.length)
          return [['modelo'], 'O modelo tem de sair de um papel dobrado em 4.']
        return null
      }
      if (config.stage === 'desenho') {
        if (!retangulo || !pedaco || !placa || !options || modelo || corte)
          return [['retangulo'], 'No desenho vão o retângulo, o pedaço, a placa e as cartas.']
        if (pedaco[0] >= retangulo[0] || pedaco[1] >= retangulo[1])
          return [['pedaco'], 'O pedaço é menor que o retângulo.']
        return null
      }
      if (!corte || modelo || retangulo || pedaco || placa || options)
        return [['corte'], 'No brinquedo vai só o corte do papel dobrado.']
      if (corte.x < 4 || corte.y < 3)
        return [['corte'], 'O corte fica no quarto de baixo, à direita.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage === 'objeto')
        return solution.answer === (config.modelo?.length ?? 0)
          ? null
          : 'A resposta não bate com o modelo.'
      if (config.stage === 'desenho') {
        const [w, h] = config.retangulo ?? [0, 0]
        const [pw, ph] = config.pedaco ?? [0, 0]
        if (solution.answer !== w * h - pw * ph) return 'A resposta não bate com o retângulo.'
        return whysIssue(config.options, solution.answer, solution.whys)
      }
      return solution.answer === 4 ? null : 'O papel aberto tem quatro cortes.'
    },
    cardExpected(config, options) {
      if (config.stage !== 'brinquedo' || !config.corte) return null
      const aberto = exploradorDobrarFolha(config.corte)
      const index = options.findIndex(
        (option) => option.kind === 'folha' && mesmasMarcas(option.marks, aberto),
      )
      return index >= 0 ? index : null
    },
    initialPlay: () => ({
      mechanic: 'dobrar',
      furos: [],
      abriu: 0,
      veredito: null,
      contou: false,
      tirou: false,
      answer: null,
      abertas: 0,
    }),
    playIssue(config, play) {
      if (config.stage !== 'objeto' && (play.furos.length || play.abriu))
        return 'Aqui não se fura o papel.'
      if (config.stage !== 'desenho') {
        if (play.veredito !== null || play.contou || play.tirou || play.answer !== null)
          return 'Aqui não há placa nem cartas.'
      } else {
        if (play.tirou && !play.contou) return 'Primeiro conte o retângulo.'
        if (play.answer !== null) {
          if (!play.tirou) return 'As cartas vêm depois de tirar o pedaço.'
          if (!config.options?.includes(play.answer)) return 'Carta desconhecida.'
        }
      }
      if (config.stage !== 'brinquedo' && play.abertas) return 'Aqui não se abrem dobras.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.abriu > 0 || play.furos.length > 0
        : config.stage === 'desenho'
          ? play.veredito !== null || play.answer !== null
          : play.abertas > 0,
    evaluate(config, solution, play) {
      if (config.stage === 'desenho') {
        const summary = `Placa: ${play.veredito ?? 'sem resposta'}; carta ${play.answer ?? 'nenhuma'}.`
        const [w, h] = config.retangulo ?? [0, 0]
        if (play.answer !== null) {
          if (play.answer === solution.answer) return xok(solution.explanation, summary)
          return xnotYet(
            porqueDe(solution.whys, play.answer) ?? 'Conte o retângulo e depois tire o pedaço.',
            summary,
            play.answer === w * h ? ['pedaco', `carta-${play.answer}`] : [`carta-${play.answer}`],
          )
        }
        if (play.veredito === 'certo')
          return xconcordaCom(
            solution,
            solution.agree ?? 'Conte o retângulo e depois tire o pedaço.',
            summary,
            ['pedaco'],
          )
        return xnotYet(
          play.tirou ? 'Quantas casas sobraram? Escolha a carta.' : 'Conte o retângulo inteiro.',
          summary,
        )
      }
      if (config.stage === 'brinquedo')
        return xnotYet('Abra uma dobra de cada vez e veja os cortes.', `Abriu ${play.abertas}.`)
      const furos = play.furos
      const { extra, falta } = exploradorDobrarDiferenca(config, furos)
      const summary = `${furos.length} furos no papel dobrado: ${furos.map(chave).join(' ') || 'nenhum'}.`
      if (!furos.length) return xnotYet('Fure o papel primeiro: toque num lugar.', summary)
      if (!extra.length && !falta.length) return xok(solution.explanation, summary)
      const marks = [...extra.map((key) => `extra-${key}`), ...falta.map((key) => `falta-${key}`)]
      const abertos = exploradorDobrarAbertos(furos)
      const feedback = !furos.some(([i, j]) => i === 0 && j === 0)
        ? 'O furo do meio nasce no canto das dobras.'
        : abertos.length > (config.modelo?.length ?? 0)
          ? 'Furou demais: cada furo vira quatro.'
          : furos.length === 1
            ? 'Faltam os quatro dos cantos. Um furo vira quatro!'
            : 'Os quatro furos ficaram fora do lugar. Fure no canto longe das dobras.'
      return xnotYet(feedback, summary, marks)
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'objeto') return after.abriu > before.abriu
      if (config.stage !== 'desenho') return false
      return xconcordou(before, after) || (after.answer !== null && after.answer !== before.answer)
    },
  },
)

// ── I12 A figura lá na frente ───────────────────────────────────────────────────────────────

const trem = z.strictObject({ start: xint(0, 40), step: xint(1, 9) }).readonly()
const lanafrenteConfig = z
  .strictObject({
    mechanic: z.literal('lanafrente'),
    stage: xstage,
    /**
     * Objeto e brinquedo: a figura 1 tem `start` (palitos, quadradinhos) e cada uma ganha `step`.
     * Objeto: a pergunta é quantos na figura `target`; brinquedo: qual figura tem `target`.
     */
    start: xint(1, 20).optional(),
    step: xint(1, 9).optional(),
    target: xint(2, 99).optional(),
    /** Objeto: as cartas. */
    options: xoptions.optional(),
    /** Desenho: o trem azul e o verde (começam com `start` vagões e ganham `step` por dia). */
    trens: z.tuple([trem, trem]).readonly().optional(),
    /** Desenho: até que dia a tabela anda. */
    dias: xint(2, 8).optional(),
    card: card.optional(),
  })
  .readonly()
const lanafrentePlay = z
  .strictObject({
    mechanic: z.literal('lanafrente'),
    /** Objeto e brinquedo: quantas figuras já apareceram. Desenho: quantos dias já andaram. */
    n: xint(0, 12),
    /** Objeto: a carta escolhida. Desenho: o dia tocado na tabela. */
    answer: xint(0, 999).nullable(),
  })
  .readonly()
const lanafrenteSolution = z
  .strictObject({
    mechanic: z.literal('lanafrente'),
    /** Objeto: quantos na figura `target`. Desenho: o dia do empate. Brinquedo: a figura. */
    answer: xint(0, 99),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type LanafrenteConfig = z.infer<typeof lanafrenteConfig>

/** Quantos na figura `n` (a figura 1 tem `start`, cada uma ganha `step`). */
export const exploradorLanafrenteValor = (config: LanafrenteConfig, n: number) =>
  (config.start ?? 0) + (config.step ?? 0) * (n - 1)
/** O tamanho do trem (0 = azul, 1 = verde) no dia `d` (0 = começo). */
export const exploradorLanafrenteTrem = (config: LanafrenteConfig, qual: 0 | 1, d: number) => {
  const t = config.trens?.[qual]
  return t ? t.start + t.step * d : 0
}
/** O dia em que os dois trens ficam do mesmo tamanho (ou `null`). */
export function exploradorLanafrenteEmpate(config: LanafrenteConfig): number | null {
  for (let d = 0; d <= (config.dias ?? 0); d++)
    if (exploradorLanafrenteTrem(config, 0, d) === exploradorLanafrenteTrem(config, 1, d)) return d
  return null
}
/** Brinquedo: a figura que tem `target` (ou `null`). */
export function exploradorLanafrenteFigura(config: LanafrenteConfig): number | null {
  const { start = 0, step = 1, target = 0 } = config
  const n = (target - start) / step + 1
  return Number.isInteger(n) && n >= 1 ? n : null
}
/** Até onde a tabela anda (objeto: a figura da pergunta; desenho: os dias; brinquedo: o alvo). */
export const exploradorLanafrenteMax = (config: LanafrenteConfig) =>
  config.stage === 'desenho'
    ? (config.dias ?? 0)
    : config.stage === 'objeto'
      ? (config.target ?? 1)
      : (exploradorLanafrenteFigura(config) ?? 1)

const lanafrente = defineExplorador(
  { config: lanafrenteConfig, play: lanafrentePlay, solution: lanafrenteSolution },
  {
    label: 'A figura lá na frente',
    guide: {
      skill: 'Regra de figuras que crescem',
      home: 'Uma tabela mostra quanto chega de uma figura para a outra; com a regra dá para ir lá na frente sem desenhar tudo. Montem casinhas de palitos e anotem numa tabela.',
    },
    configIssue(config) {
      const issue = cardIssue(config)
      if (issue) return issue
      const { start, step, target, options, trens, dias } = config
      if (config.stage === 'desenho') {
        if (!trens || !dias || start !== undefined || step || target || options)
          return [['trens'], 'No desenho vão os dois trens e os dias.']
        if (exploradorLanafrenteEmpate(config) === null)
          return [['trens'], 'Os dois trens precisam empatar num dia da tabela.']
        return null
      }
      if (!start || !step || !target || trens || dias)
        return [['start'], 'Aqui vão o começo, quanto cresce e o alvo.']
      if (config.stage === 'objeto') {
        if (!options) return [['options'], 'No objeto vão as cartas.']
        if (target > 12) return [['target'], 'A tabela vai até 12.']
        return null
      }
      if (options) return [['options'], 'No brinquedo quem responde é o cartão.']
      const figura = exploradorLanafrenteFigura(config)
      if (figura === null || figura > 12) return [['target'], 'Uma figura da tabela tem o alvo.']
      return null
    },
    solutionIssue(config, solution) {
      const expected =
        config.stage === 'objeto'
          ? exploradorLanafrenteValor(config, config.target ?? 1)
          : config.stage === 'desenho'
            ? exploradorLanafrenteEmpate(config)
            : exploradorLanafrenteFigura(config)
      if (solution.answer !== expected) return 'A resposta não bate com a regra.'
      return whysIssue(
        config.stage === 'objeto' ? config.options : undefined,
        solution.answer,
        solution.whys,
      )
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo'
        ? numberAt(options, exploradorLanafrenteFigura(config) ?? -1)
        : null,
    initialPlay: (config) => ({
      mechanic: 'lanafrente',
      n: config.stage === 'desenho' ? 0 : 1,
      answer: null,
    }),
    playIssue(config, play) {
      const max = exploradorLanafrenteMax(config)
      if (play.n > max || (config.stage !== 'desenho' && play.n < 1)) return 'Fora da tabela.'
      if (play.answer === null) return null
      if (config.stage === 'brinquedo') return 'No brinquedo quem responde é o cartão.'
      if (config.stage === 'objeto' && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      if (config.stage === 'desenho' && play.answer > play.n) return 'Esse dia ainda não chegou.'
      return null
    },
    answered: (config, play) => (config.stage === 'brinquedo' ? play.n > 1 : play.answer !== null),
    evaluate(config, solution, play) {
      if (config.stage === 'desenho') {
        if (play.answer === null)
          return xnotYet(
            'Toque na linha do dia em que os dois ficam iguais.',
            `Andou ${play.n} dias.`,
          )
        const d = play.answer
        const azul = exploradorLanafrenteTrem(config, 0, d)
        const verde = exploradorLanafrenteTrem(config, 1, d)
        const summary = `Tocou no dia ${d}: azul ${azul}, verde ${verde}.`
        if (d === solution.answer) return xok(solution.explanation, summary)
        const passou = verde > azul ? 'o verde' : 'o azul'
        return xnotYet(
          porqueDe(solution.whys, d) ??
            (d === solution.answer - 1 && d > 0
              ? `No dia ${d}: ${azul} e ${verde}. Ainda diferentes.`
              : d === solution.answer + 1
                ? `No dia ${d} ${passou} já passou: ${azul} e ${verde}.`
                : 'Olhe as duas colunas: são iguais?'),
          summary,
          [`linha-${d}`],
        )
      }
      if (config.stage === 'brinquedo')
        return xnotYet('Toque em mais uma figura e olhe a tabela.', `Figura ${play.n}.`)
      const target = config.target ?? 1
      const summary = `${play.n} casinhas na mesa; carta ${play.answer ?? 'nenhuma'}.`
      if (play.answer === null)
        return xnotYet(`Quantos palitos para ${target} casinhas? Escolha a carta.`, summary)
      if (play.answer === solution.answer) return xok(solution.explanation, summary)
      const marks =
        play.answer === (config.start ?? 0) * target
          ? ['paredes']
          : play.answer === solution.answer - 1
            ? ['primeira']
            : ['tabela']
      marks.push(`carta-${play.answer}`)
      return xnotYet(
        porqueDe(solution.whys, play.answer) ??
          `Olhe a tabela: de uma para a outra, chegam ${config.step ?? 0}.`,
        summary,
        marks,
      )
    },
    hasCheckButton: () => false,
    decides: (config, before, after) =>
      config.stage !== 'brinquedo' && after.answer !== null && after.answer !== before.answer,
  },
)

export const I3_MECHANICS = ['trocas', 'esquinas', 'dobrar', 'lanafrente'] as const
export const I3_CONFIGS = [trocasConfig, esquinasConfig, dobrarConfig, lanafrenteConfig] as const
export const I3_PLAYS = [trocasPlay, esquinasPlay, dobrarPlay, lanafrentePlay] as const
export const I3_SOLUTIONS = [
  trocasSolution,
  esquinasSolution,
  dobrarSolution,
  lanafrenteSolution,
] as const
export const I3_LOGICA = { trocas, esquinas, dobrar, lanafrente } as const
