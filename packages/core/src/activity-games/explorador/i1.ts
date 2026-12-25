import { z } from 'zod'
import { card, cardSolution, EXPLORADOR_SHAPES, type FaiscaCardOption } from '../comum'
import {
  defineExplorador,
  exploradorPrimeiroAPlaca,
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
 * Explorador · Intermediário · acampamento 1 (Contar, comparar e transformar): jogos I01–I04,
 * com as três variantes dos protótipos do canvas “Matemática · Explorador · Intermediário”: o
 * objeto (R1), o desenho (R2) e o brinquedo do cartão (R3). Onde o protótipo e a spec divergem,
 * vale o protótipo.
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * As contas que a tela também precisa (a mesa da fábrica, a vista de frente, a fila contada pelos
 * dois lados, a barra do Dedé) ficam exportadas aqui: são públicas e não dependem da solução.
 *
 * Passos a mais: a placa “conferir” (`xplaca` na config, o veredito na jogada: “Está certo”
 * decide e devolve o porquê; “Não está” libera o material), os dois jeitos (`xachados` na jogada)
 * e as etapas (a 1ª etapa é conferida no brinquedo com os dados públicos; só a resposta final
 * vem ao avaliador).
 */

type Stage = z.infer<typeof xstage>
type Issue = [string[], string] | null

/** O cartão só vai no brinquedo (R3), e o brinquedo só existe com o cartão. */
function cardStageIssue(stage: Stage, hasCard: boolean): Issue {
  if (stage === 'brinquedo' && !hasCard)
    return [['card'], 'O brinquedo do cartão precisa do cartão.']
  if (stage !== 'brinquedo' && hasCard) return [['card'], 'O cartão só vai na rodada do brinquedo.']
  return null
}

/** As alternativas do cartão são todas de um tipo (o Explorador confere as próprias). */
function cardKindIssue(
  options: readonly FaiscaCardOption[] | undefined,
  kind: FaiscaCardOption['kind'],
  message: string,
): Issue {
  return options?.some((option) => option.kind !== kind) ? [['card', 'options'], message] : null
}

const numberAt = (options: readonly FaiscaCardOption[], value: number) => {
  const index = options.findIndex((option) => option.kind === 'numero' && option.value === value)
  return index < 0 ? null : index
}

/** A carta escolhida mudou para uma carta (o toque que decide). */
const picked = (before: number | null | undefined, after: number | null | undefined) =>
  after != null && after !== before

/** A carta escolhida não está entre as cartas da rodada. */
const unknownCard = (answer: number | null | undefined, options: readonly number[] | undefined) =>
  answer != null && !options?.includes(answer)

/** A resposta e os porquês da solução batem com as cartas. */
function answerIssue(
  answer: number | undefined,
  expected: number,
  options: readonly number[] | undefined,
  whys: readonly { value: number }[] | undefined,
): string | null {
  if (answer !== expected) return `A resposta certa é ${expected}.`
  if (!options?.includes(answer)) return 'A carta certa precisa estar entre as cartas.'
  if (whys?.some((item) => !options.includes(item.value) || item.value === answer))
    return 'O porquê fala de uma carta que não existe (ou da certa).'
  return null
}

const whyOf = (whys: readonly { value: number; text: string }[] | undefined, value: number) =>
  whys?.find((item) => item.value === value)?.text

// ── I01 A fábrica das centenas ───────────────────────────────────────────────────────────

/**
 * Fábrica (objeto): caixas de 100 fechadas, envelopes de 10 e figurinhas soltas na mesa; tocar no
 * monte de soltas leva uma ao envelope aberto (fecha com 10), tocar no monte de envelopes leva um
 * à caixa aberta (fecha com 10): duas trocas em cascata. Quadro (desenho): C | D | U, o Dedé diz
 * quanto ficou depois de chegar mais; a criança confere e troca 10 pontos por 1 barra. Brinquedo
 * do cartão: três cartas de algarismo nas casas C, D e U.
 */
const centenasConfig = z
  .strictObject({
    mechanic: z.literal('centenas'),
    stage: xstage,
    /** Fábrica: caixas de 100 já fechadas. */
    boxes: xint(0, 5).optional(),
    /** Fábrica: envelopes de 10 já fechados (no monte). */
    envelopes: xint(0, 24).optional(),
    /** Fábrica: figurinhas soltas no monte. */
    loose: xint(0, 36).optional(),
    /** Quadro: quanto a fábrica tinha e quanto chegou. */
    have: xint(1, 899).optional(),
    add: xint(1, 99).optional(),
    /** Quadro: a resposta do Dedé (pública). */
    placa: xplaca.optional(),
    /** Fábrica e quadro: as cartas do número. */
    options: xoptions.optional(),
    /** Brinquedo: as três cartas de algarismo (diferentes). */
    digits: z.array(xint(0, 9)).length(3).refine(xunique).readonly().optional(),
    card: card.optional(),
  })
  .readonly()
const centenasPlay = z
  .strictObject({
    mechanic: z.literal('centenas'),
    /** Fábrica: quantas soltas foram para envelopes (as devolvidas saem da conta). */
    soltas: xint(0, 36).optional(),
    /** Fábrica: quantos envelopes foram para caixas. */
    pacotes: xint(0, 30).optional(),
    /** Quadro: o que a criança disse da placa. */
    veredito: xveredito.optional(),
    /** Quadro: já trocou 10 pontos por 1 barra. */
    trocou: z.boolean().optional(),
    /** Fábrica e quadro: a carta escolhida. */
    answer: xint(0, 999).nullable().optional(),
    /** Brinquedo: a carta (índice em `digits`) em cada casa C, D, U. */
    places: z.array(xint(0, 2).nullable()).length(3).readonly().optional(),
  })
  .readonly()
const centenasSolution = z
  .strictObject({
    mechanic: z.literal('centenas'),
    /** O número (fábrica: o da mesa; quadro: o que ficou). */
    answer: xint(0, 999).optional(),
    whys: xwhys,
    /** Quadro: o porquê de “Está certo” (o Dedé errou). */
    agree: xshortText.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CentenasConfig = z.infer<typeof centenasConfig>
type CentenasPlay = z.infer<typeof centenasPlay>

/** O que está na mesa da fábrica depois das trocas da criança (público). */
export function centenasMesa(config: CentenasConfig, play: CentenasPlay) {
  const soltas = play.soltas ?? 0
  const pacotes = play.pacotes ?? 0
  return {
    caixas: (config.boxes ?? 0) + Math.floor(pacotes / 10),
    caixaAberta: pacotes % 10,
    envelopes: (config.envelopes ?? 0) + Math.floor(soltas / 10) - pacotes,
    envelopeAberto: soltas % 10,
    soltas: (config.loose ?? 0) - soltas,
  }
}

/** O maior número de três algarismos com as cartas (a maior nas centenas). */
export function centenasMaior(digits: readonly number[]): number {
  const sorted = [...digits].sort((a, b) => b - a)
  return (sorted[0] ?? 0) * 100 + (sorted[1] ?? 0) * 10 + (sorted[2] ?? 0)
}

const centenas = defineExplorador(
  { config: centenasConfig, play: centenasPlay, solution: centenasSolution },
  {
    label: 'A fábrica das centenas',
    guide: {
      skill: 'Centenas com troca',
      home: 'Palitos em montes de 10 e feixes de 100. Faça uma conta “errada” de propósito e peça para a criança achar o erro com os palitos.',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(config.card?.options, 'numero', 'O cartão da fábrica usa números.')
      if (kind) return kind
      if (config.stage === 'brinquedo')
        return config.digits ? null : [['digits'], 'O brinquedo precisa das três cartas.']
      if (!config.options) return [['options'], 'A rodada escolhe o número nas cartas.']
      if (config.options.length > 4) return [['options'], 'No máximo quatro cartas.']
      if (config.stage === 'desenho') {
        if (config.have === undefined || config.add === undefined || !config.placa)
          return [['have'], 'O quadro precisa de quanto tinha, quanto chegou e da placa.']
        if ((config.have % 10) + (config.add % 10) < 10)
          return [['add'], 'As unidades precisam passar de dez (a troca).']
        if (config.have + config.add > 999) return [['add'], 'Até 999.']
        return null
      }
      if (config.boxes === undefined || config.envelopes === undefined || !config.loose)
        return [['loose'], 'A fábrica precisa das caixas, dos envelopes e das soltas.']
      if (config.envelopes + Math.floor(config.loose / 10) < 10)
        return [['envelopes'], 'Os envelopes precisam fechar uma caixa (a segunda troca).']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage === 'brinquedo') return null
      const expected =
        config.stage === 'desenho'
          ? (config.have ?? 0) + (config.add ?? 0)
          : (config.boxes ?? 0) * 100 + (config.envelopes ?? 0) * 10 + (config.loose ?? 0)
      const issue = answerIssue(solution.answer, expected, config.options, solution.whys)
      if (issue) return issue
      if (config.stage === 'desenho' && !solution.agree) return 'Falta o porquê de “Está certo”.'
      return null
    },
    cardExpected(config, options) {
      if (config.stage !== 'brinquedo' || !config.digits) return null
      return numberAt(options, centenasMaior(config.digits))
    },
    initialPlay(config) {
      if (config.stage === 'brinquedo') return { mechanic: 'centenas', places: [null, null, null] }
      if (config.stage === 'desenho')
        return { mechanic: 'centenas', veredito: null, trocou: false, answer: null }
      return { mechanic: 'centenas', soltas: 0, pacotes: 0, answer: null }
    },
    playIssue(config, play) {
      if (config.stage === 'brinquedo') {
        const used = (play.places ?? []).filter((index) => index !== null)
        return new Set(used).size === used.length ? null : 'A mesma carta em duas casas.'
      }
      if (unknownCard(play.answer, config.options)) return 'Carta desconhecida.'
      if (config.stage === 'objeto') {
        const soltas = play.soltas ?? 0
        if (soltas > (config.loose ?? 0)) return 'Mais soltas do que havia.'
        if ((play.pacotes ?? 0) > (config.envelopes ?? 0) + Math.floor(soltas / 10))
          return 'Mais envelopes do que havia.'
      }
      return null
    },
    answered(config, play) {
      if (config.stage === 'brinquedo') return (play.places ?? []).every((index) => index !== null)
      return play.answer != null || play.veredito != null
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      const answer = play.answer ?? null
      const right = solution.answer ?? -1
      if (answer !== null) {
        if (answer === right) return xok(solution.explanation, `Carta ${answer}.`)
        const why = whyOf(solution.whys, answer)
        if (config.stage === 'desenho') {
          // O do Dedé (sem a troca): as unidades; uma centena a mais: as centenas; o resto: as dezenas.
          const dede = Number(config.placa?.texto.match(/\d+/)?.[0] ?? -1)
          const where =
            answer === dede ? 'unidades' : Math.abs(answer - right) >= 100 ? 'centenas' : 'dezenas'
          return xnotYet(
            why ?? 'Conte o quadro: centenas, dezenas e unidades.',
            `Carta ${answer}.`,
            [`carta-${answer}`, where],
          )
        }
        // Esqueceu a segunda troca (143): os envelopes acendem; trocou a ordem ou contou pacotes
        // como soltas: as caixas.
        const where = Math.abs(answer - right) === 100 ? 'envelopes' : 'caixas'
        return xnotYet(why ?? 'Conte as caixas, os envelopes e as soltas.', `Carta ${answer}.`, [
          `carta-${answer}`,
          where,
        ])
      }
      if (config.stage === 'desenho' && play.veredito === 'certo')
        return xnotYet(solution.agree ?? 'Confira no quadro.', 'Disse que o Dedé está certo.', [
          'unidades',
        ])
      if (config.stage === 'desenho' && play.veredito == null)
        return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
      return xnotYet('Escolha o número nas cartas.', 'Sem carta.')
    },
    hasCheckButton: () => false,
    decides(_config, before, after) {
      return xconcordou(before, after) || picked(before.answer, after.answer)
    },
  },
)

// ── I02 O trem que entra no túnel ────────────────────────────────────────────────────────

const shape = z.enum(EXPLORADOR_SHAPES)
export type TunelShape = z.infer<typeof shape>

/**
 * Trem (objeto e brinquedo do cartão): o bloco que se repete, os primeiros vagões à vista e o
 * resto no túnel; engatar um bloco (+3) ou um vagão (+1) até a bandeira. Reta (desenho): o sapo
 * pula para a frente e escorrega em cada jogada; o Dedé diz onde ele para.
 */
const tunelConfig = z
  .strictObject({
    mechanic: z.literal('tunel'),
    stage: xstage,
    /** Trem: o bloco que se repete. */
    pattern: z.array(shape).min(2).max(4).readonly().optional(),
    /** Trem: os vagões fora do túnel (à vista) e os engatados no começo. */
    shown: xint(1, 12).optional(),
    cars: xint(1, 30).optional(),
    /** Trem: o tamanho do trilho (os vagões numerados). */
    track: xint(6, 30).optional(),
    /** Trem (R1): a bandeira e a figura que se conta até ela. Brinquedo: a figura procurada. */
    flag: xint(2, 30).optional(),
    ask: shape.optional(),
    /** Brinquedo: os vagões do túnel que se tocam para ver a figura (do primeiro ao último). */
    window: z
      .tuple([xint(1, 30), xint(1, 30)])
      .readonly()
      .optional(),
    /** Reta: quanto o sapo pula, escorrega, quantas jogadas e o fim da reta. */
    jump: xint(1, 20).optional(),
    slip: xint(1, 10).optional(),
    plays: xint(1, 6).optional(),
    end: xint(10, 60).optional(),
    placa: xplaca.optional(),
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const tunelPlay = z
  .strictObject({
    mechanic: z.literal('tunel'),
    /** Trem: quantos vagões engatados. */
    cars: xint(0, 30).optional(),
    /** Brinquedo: os vagões do túnel que a criança abriu. */
    revealed: z.array(xint(1, 30)).max(12).refine(xunique).readonly().optional(),
    /** Reta: o que a criança disse da placa e quantas jogadas fez. */
    veredito: xveredito.optional(),
    jogadas: xint(0, 6).optional(),
    answer: xint(0, 999).nullable().optional(),
  })
  .readonly()
const tunelSolution = z
  .strictObject({
    mechanic: z.literal('tunel'),
    answer: xint(0, 999).optional(),
    whys: xwhys,
    agree: xshortText.optional(),
    /** A fala da placa é verdadeira. */
    falaCerta: xfalaCerta,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type TunelConfig = z.infer<typeof tunelConfig>

/** A figura do vagão `k` (contando do 1). */
export function tunelFigura(pattern: readonly TunelShape[], k: number): TunelShape {
  return pattern[(k - 1) % pattern.length] ?? 'estrela'
}

/** Quantos vagões com a figura `ask` há do 1 ao `n`. */
const tunelConta = (config: TunelConfig, n: number) =>
  Array.from({ length: n }, (_, i) => tunelFigura(config.pattern ?? [], i + 1)).filter(
    (item) => item === config.ask,
  ).length

/** Onde o sapo para depois de `n` jogadas (cada uma: pula e escorrega). */
export const tunelSapo = (config: TunelConfig, n: number) =>
  n * ((config.jump ?? 0) - (config.slip ?? 0))

const tunel = defineExplorador(
  { config: tunelConfig, play: tunelPlay, solution: tunelSolution },
  {
    label: 'O trem que entra no túnel',
    guide: {
      skill: 'Posição longe numa sequência',
      home: 'Façam um colar de 3 cores repetidas. Pergunte a cor da conta 20 antes de chegar lá.',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(config.card?.options, 'numero', 'O cartão do túnel usa números.')
      if (kind) return kind
      if (config.stage === 'desenho') {
        const { jump, slip, plays, end } = config
        if (!jump || !slip || !plays || !end || !config.placa || !config.options)
          return [
            ['jump'],
            'A reta precisa do pulo, do escorregão, das jogadas, da placa e das cartas.',
          ]
        if (slip >= jump) return [['slip'], 'O sapo anda para a frente em cada jogada.']
        if ((plays - 1) * (jump - slip) + jump > end) return [['end'], 'O sapo não cabe na reta.']
        return null
      }
      const { pattern, shown, cars, track } = config
      if (!pattern || !shown || !cars || !track || !config.ask)
        return [['pattern'], 'O trem precisa do bloco, dos vagões, do trilho e da figura.']
      if (!pattern.includes(config.ask)) return [['ask'], 'A figura precisa estar no bloco.']
      if (cars < shown || cars > track) return [['cars'], 'Os vagões do começo ficam à vista.']
      if (config.stage === 'objeto') {
        if (!config.flag || config.flag > track || config.flag <= cars)
          return [['flag'], 'A bandeira fica no trilho, depois dos vagões do começo.']
        if (!config.options) return [['options'], 'A R1 escolhe nas cartas.']
        return null
      }
      const window = config.window
      if (!window || window[0] > window[1] || window[1] > track || window[0] <= shown)
        return [['window'], 'Os vagões que se abrem ficam no túnel, dentro do trilho.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage === 'brinquedo') return null
      const expected =
        config.stage === 'desenho'
          ? tunelSapo(config, config.plays ?? 0)
          : tunelConta(config, config.flag ?? 0)
      const issue = answerIssue(solution.answer, expected, config.options, solution.whys)
      if (issue) return issue
      if (config.stage === 'desenho' && !solution.agree) return 'Falta o porquê de “Está certo”.'
      return null
    },
    cardExpected(config, options) {
      if (config.stage !== 'brinquedo' || !config.pattern || !config.ask) return null
      const hits = options
        .map((option, index) => ({ option, index }))
        .filter(
          ({ option }) =>
            option.kind === 'numero' &&
            option.value > 0 &&
            tunelFigura(config.pattern ?? [], option.value) === config.ask,
        )
      return hits.length === 1 ? (hits[0]?.index ?? null) : null
    },
    initialPlay(config) {
      if (config.stage === 'desenho')
        return { mechanic: 'tunel', veredito: null, jogadas: 0, answer: null }
      if (config.stage === 'brinquedo')
        return { mechanic: 'tunel', cars: config.cars ?? 0, revealed: [] }
      return { mechanic: 'tunel', cars: config.cars ?? 0, answer: null }
    },
    playIssue(config, play) {
      if (unknownCard(play.answer, config.options)) return 'Carta desconhecida.'
      if (config.stage === 'desenho')
        return (play.jogadas ?? 0) > (config.plays ?? 0) ? 'Jogadas demais.' : null
      const cars = play.cars ?? 0
      if (cars < (config.cars ?? 0) || cars > (config.track ?? 0)) return 'Vagões fora do trilho.'
      if (play.revealed?.some((k) => k > cars)) return 'Vagão que não está no trilho.'
      return null
    },
    answered(_config, play) {
      return play.answer != null || play.veredito != null
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      const answer = play.answer ?? null
      const right = solution.answer ?? -1
      if (answer !== null) {
        if (answer === right) return xok(solution.explanation, `Carta ${answer}.`)
        const why = whyOf(solution.whys, answer)
        if (config.stage === 'desenho')
          return xnotYet(why ?? 'Faça as jogadas e veja onde ele para.', `Carta ${answer}.`, [
            `carta-${answer}`,
            'sapo',
          ])
        // Esqueceu a figura que sobra depois do último bloco: acende esse vagão; contou todos os
        // vagões: acendem todos; o resto: o primeiro bloco (só um em cada bloco é a figura).
        const flag = config.flag ?? 0
        const pattern = config.pattern ?? []
        const ultimo =
          Array.from({ length: flag }, (_, i) => flag - i).find(
            (k) => tunelFigura(pattern, k) === config.ask,
          ) ?? flag
        const marks =
          answer === flag
            ? Array.from({ length: flag }, (_, i) => `vagao-${i + 1}`)
            : answer === right - 1
              ? [`vagao-${ultimo}`]
              : pattern.map((_, i) => `vagao-${i + 1}`)
        return xnotYet(why ?? 'Conte de bloco em bloco.', `Carta ${answer}.`, [
          `carta-${answer}`,
          ...marks,
        ])
      }
      if (config.stage === 'desenho') {
        if (play.veredito === 'certo')
          return xconcordaCom(
            solution,
            solution.agree ?? 'Faça as jogadas.',
            'Disse que o Dedé está certo.',
            ['sapo'],
          )
        if (play.veredito == null)
          return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
        return xnotYet(
          'Faça as jogadas e escolha nas cartas onde o sapo parou.',
          `Jogadas: ${play.jogadas ?? 0}.`,
        )
      }
      if ((play.cars ?? 0) !== config.flag)
        return xnotYet(`Engate até a bandeira do ${config.flag}.`, `${play.cars ?? 0} vagões.`)
      return xnotYet('Escolha nas cartas: quantas?', 'Sem carta.')
    },
    hasCheckButton: () => false,
    decides(_config, before, after) {
      return xconcordou(before, after) || picked(before.answer, after.answer)
    },
  },
)

// ── I03 Olhe de frente, olhe de cima ─────────────────────────────────────────────────────

/**
 * Planta (objeto e brinquedo do cartão): 3 colunas × 2 fileiras; `heights` e `plan` trazem a
 * fileira da frente (0–2) e depois a de trás (3–5), da esquerda para a direita. De frente, cada
 * coluna mostra a mais alta das duas. Torres (desenho): torres em fila vistas de um canto, com
 * cubos escondidos; a Debinha diz quantos contou.
 */
const altura = xint(0, 4)
const vistasConfig = z
  .strictObject({
    mechanic: z.literal('vistas'),
    stage: xstage,
    /** Objeto: a vista de frente pedida (3 colunas). */
    target: z.array(altura).length(3).readonly().optional(),
    /** Objeto: quantos cubos cabem numa casa (o toque seguinte zera). */
    max: xint(1, 4).optional(),
    /** Desenho: as alturas das torres em fila. */
    towers: z.array(xint(1, 9)).min(2).max(4).readonly().optional(),
    placa: xplaca.optional(),
    options: xoptions.optional(),
    /** Brinquedo: a construção pronta (frente 0–2, trás 3–5). */
    plan: z.array(altura).length(6).readonly().optional(),
    card: card.optional(),
  })
  .readonly()
const vistasPlay = z
  .strictObject({
    mechanic: z.literal('vistas'),
    /** Objeto: os cubos em cada casa da planta (frente 0–2, trás 3–5). */
    heights: z.array(altura).length(6).readonly().optional(),
    /** Objeto: os jeitos achados (as seis alturas separadas por vírgula). */
    achados: xachados.optional(),
    /** Desenho: a placa, já separou as torres e a carta. */
    veredito: xveredito.optional(),
    separou: z.boolean().optional(),
    answer: xint(0, 999).nullable().optional(),
    /** Brinquedo: já olhou de frente. */
    olhou: z.boolean().optional(),
  })
  .readonly()
const vistasSolution = z
  .strictObject({
    mechanic: z.literal('vistas'),
    answer: xint(0, 999).optional(),
    whys: xwhys,
    agree: xshortText.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type VistasConfig = z.infer<typeof vistasConfig>

/** A vista de frente da planta: em cada coluna, a mais alta das duas fileiras. */
export function vistasFrente(heights: readonly number[]): [number, number, number] {
  return [0, 1, 2].map((i) => Math.max(heights[i] ?? 0, heights[i + 3] ?? 0)) as [
    number,
    number,
    number,
  ]
}

/** As casas de uma silhueta de colunas (alternativa `figura` do cartão): [coluna, 3 − andar]. */
export function vistasSilhueta(columns: readonly number[]): [number, number][] {
  return columns.flatMap((height, x) =>
    Array.from({ length: height }, (_, k) => [x, 3 - k] as [number, number]),
  )
}

/** As alturas de uma silhueta (o inverso de `vistasSilhueta`). */
export function vistasColunas(cells: readonly (readonly [number, number])[]): number[] {
  const columns = [0, 0, 0]
  for (const [x] of cells) if (x >= 0 && x < 3) columns[x] = (columns[x] ?? 0) + 1
  return columns
}

export const VISTAS_COLUNA = ['da esquerda', 'do meio', 'da direita'] as const

/** O porquê de uma construção que não dá a vista pedida (a coluna errada pisca). */
export function vistasErro(
  target: readonly number[],
  heights: readonly number[],
): { coluna: number; texto: string } | null {
  const front = vistasFrente(heights)
  const coluna = front.findIndex((value, i) => value !== target[i])
  if (coluna < 0) return null
  return {
    coluna,
    texto: `De frente, a coluna ${VISTAS_COLUNA[coluna]} fica com ${front[coluna]}. Ela precisa de ${target[coluna]}.`,
  }
}

/** A chave de um jeito (as seis alturas). */
export const vistasJeito = (heights: readonly number[]) => heights.join(',')
const parseJeito = (key: string) => key.split(',').map(Number)

const vistasAchadoIssue = (config: VistasConfig, key: string) => {
  const heights = parseJeito(key)
  return heights.length !== 6 ||
    heights.some((value) => !Number.isInteger(value) || value < 0 || value > (config.max ?? 3))
    ? 'Jeito fora da planta.'
    : null
}

const vistas = defineExplorador(
  { config: vistasConfig, play: vistasPlay, solution: vistasSolution },
  {
    label: 'Olhe de frente, olhe de cima',
    guide: {
      skill: 'Vistas e cubos escondidos',
      home: 'Empilhem blocos e desenhem de frente e de cima. Dá para mudar a construção e manter o desenho de frente?',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(config.card?.options, 'figura', 'O cartão das vistas usa figuras.')
      if (kind) return kind
      if (config.stage === 'objeto') {
        const target = config.target
        if (!target) return [['target'], 'A planta precisa da vista de frente pedida.']
        const max = config.max ?? 3
        if (target.some((value) => value > max)) return [['target'], 'A vista não cabe na planta.']
        if (target.every((value) => value === 0)) return [['target'], 'A vista precisa de cubos.']
        return null
      }
      if (config.stage === 'desenho')
        return config.towers && config.placa && config.options
          ? null
          : [['towers'], 'As torres precisam das alturas, da placa e das cartas.']
      if (!config.plan) return [['plan'], 'O brinquedo precisa da construção.']
      for (const option of config.card?.options ?? [])
        if (
          option.kind === 'figura' &&
          option.cells.some(([x, y]) => x < 0 || x > 2 || y < -1 || y > 3)
        )
          return [['card', 'options'], 'A silhueta cabe em 3 colunas.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage === 'objeto')
        return solution.answer === undefined ? null : 'Os dois jeitos não têm carta.'
      if (config.stage === 'brinquedo') return null
      const expected = (config.towers ?? []).reduce((sum, value) => sum + value, 0)
      const issue = answerIssue(solution.answer, expected, config.options, solution.whys)
      if (issue) return issue
      return solution.agree ? null : 'Falta o porquê de “Está certo”.'
    },
    cardExpected(config, options) {
      if (config.stage !== 'brinquedo' || !config.plan) return null
      const front = vistasFrente(config.plan).join()
      const index = options.findIndex(
        (option) => option.kind === 'figura' && vistasColunas(option.cells).join() === front,
      )
      return index < 0 ? null : index
    },
    initialPlay(config) {
      if (config.stage === 'desenho')
        return { mechanic: 'vistas', veredito: null, separou: false, answer: null }
      if (config.stage === 'brinquedo') return { mechanic: 'vistas', olhou: false }
      return { mechanic: 'vistas', heights: [0, 0, 0, 0, 0, 0], achados: [] }
    },
    playIssue(config, play) {
      if (unknownCard(play.answer, config.options)) return 'Carta desconhecida.'
      if (config.stage === 'objeto') {
        if (play.heights?.some((value) => value > (config.max ?? 3)))
          return 'Cubos demais numa casa.'
        if ((play.achados?.length ?? 0) > 2) return 'Só dois jeitos.'
        for (const key of play.achados ?? []) {
          const issue = vistasAchadoIssue(config, key)
          if (issue) return issue
        }
      }
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return (play.achados?.length ?? 0) > 0
      return play.answer != null || play.veredito != null || Boolean(play.olhou)
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      if (config.stage === 'objeto') {
        const target = config.target ?? []
        const achados = play.achados ?? []
        for (const [index, key] of achados.entries()) {
          const erro = vistasErro(target, parseJeito(key))
          if (erro)
            return xnotYet(erro.texto, `Jeito ${index + 1} com outra vista.`, [
              `coluna-${erro.coluna}`,
              `achado-${index}`,
            ])
        }
        if (achados.length < 2)
          return xnotYet(
            achados.length
              ? 'Agora monte de outro jeito, com a mesma vista de frente.'
              : 'Monte uma construção que, de frente, fique assim. Depois confira.',
            `${achados.length} jeito.`,
          )
        return xok(solution.explanation, `Dois jeitos: ${achados.join(' | ')}.`)
      }
      const answer = play.answer ?? null
      if (answer !== null) {
        if (answer === solution.answer) return xok(solution.explanation, `Carta ${answer}.`)
        return xnotYet(
          whyOf(solution.whys, answer) ?? 'Separe as torres e conte cada uma.',
          `Carta ${answer}.`,
          [`carta-${answer}`, 'torres'],
        )
      }
      if (play.veredito === 'certo')
        return xnotYet(solution.agree ?? 'Separe as torres.', 'Disse que a Debinha está certa.', [
          'torres',
        ])
      if (play.veredito == null)
        return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
      return xnotYet(
        play.separou ? 'Escolha nas cartas quantos cubos há.' : 'Toque em Separar as torres.',
        'Sem carta.',
      )
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'objeto') {
        const count = after.achados?.length ?? 0
        return count > (before.achados?.length ?? 0) && count >= 2
      }
      return xconcordou(before, after) || picked(before.answer, after.answer)
    },
  },
)

// ── I04 Histórias em dois passos ─────────────────────────────────────────────────────────

/**
 * Fila (objeto): crianças em fila; o Dedé é contado da esquerda e a Debinha da direita; as duas
 * etiquetas vão para os lugares (a 1ª etapa, conferida no brinquedo) e depois a criança conta
 * quem está entre eles. Barras (desenho): a barra da Debinha e a do Dedé (“tem N a mais”), montada com
 * peças de 10 e de 1 (1ª etapa, com Conferir); depois juntar e escolher. Brinquedo do cartão:
 * caixas iguais (mudam juntas) e as balas soltas, até a marca do total.
 */
const doispassosConfig = z
  .strictObject({
    mechanic: z.literal('doispassos'),
    stage: xstage,
    /** Fila: quantas crianças, o lugar do Dedé contado da esquerda e o da Debinha da direita. */
    line: xint(5, 20).optional(),
    dede: xint(1, 20).optional(),
    debinha: xint(1, 20).optional(),
    /** Barras: quanto a Debinha tem e quanto o Dedé tem a mais. */
    lia: xint(1, 59).optional(),
    more: xint(1, 30).optional(),
    /** Brinquedo: as caixas iguais, as balas soltas e o total. */
    boxes: xint(2, 5).optional(),
    loose: xint(0, 20).optional(),
    total: xint(1, 60).optional(),
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const lugar = xint(0, 19).nullable()
const doispassosPlay = z
  .strictObject({
    mechanic: z.literal('doispassos'),
    /** Fila: onde está cada etiqueta (índice da criança, da esquerda). */
    tags: z.strictObject({ dede: lugar, debinha: lugar }).readonly().optional(),
    /** Barras: as peças da barra do Dedé (10 e 1), na ordem em que entraram. */
    teo: z
      .array(z.union([z.literal(10), z.literal(1)]))
      .max(30)
      .readonly()
      .optional(),
    /** Barras: já juntou as barras. */
    juntou: z.boolean().optional(),
    answer: xint(0, 999).nullable().optional(),
    /** Brinquedo: as balas em cada caixa. */
    each: xint(1, 20).optional(),
  })
  .readonly()
const doispassosSolution = z
  .strictObject({
    mechanic: z.literal('doispassos'),
    answer: xint(0, 999).optional(),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type DoispassosConfig = z.infer<typeof doispassosConfig>
type DoispassosPlay = z.infer<typeof doispassosPlay>

/** Onde o Dedé e a Debinha ficam na fila (índice da esquerda). Público: está no enunciado. */
export function doispassosLugares(config: DoispassosConfig) {
  return { dede: (config.dede ?? 1) - 1, debinha: (config.line ?? 0) - (config.debinha ?? 1) }
}

/** As etiquetas estão nos lugares certos (a 1ª etapa da fila). */
export function doispassosAchou(config: DoispassosConfig, play: DoispassosPlay): boolean {
  const alvo = doispassosLugares(config)
  return play.tags?.dede === alvo.dede && play.tags?.debinha === alvo.debinha
}

/** A barra do Dedé (a soma das peças). */
export const doispassosTeo = (play: DoispassosPlay) =>
  (play.teo ?? []).reduce<number>((sum, value) => sum + value, 0)

/** O porquê da barra do Dedé, conferida com os dados públicos (a 1ª etapa das barras). */
export function doispassosTeoErro(config: DoispassosConfig, teo: number): string | null {
  const lia = config.lia ?? 0
  const more = config.more ?? 0
  if (teo === lia + more) return null
  if (!teo) return 'Monte a barra do Dedé com as peças de 10 e de 1.'
  if (teo < lia) return 'O Dedé tem MAIS: a barra dele passa da Debinha.'
  if (teo === lia) return `Assim o Dedé fica igual à Debinha. Ele tem ${more} a mais.`
  if (teo < lia + more) return `Ainda falta: o Dedé tem ${more} a mais que a Debinha.`
  return `Passou: são só ${more} a mais que a Debinha.`
}

const doispassos = defineExplorador(
  { config: doispassosConfig, play: doispassosPlay, solution: doispassosSolution },
  {
    label: 'Histórias em dois passos',
    guide: {
      skill: 'Problemas de dois passos com desenho',
      home: 'Em fila no corredor: “Você é a 3ª daqui e o papai é o 2º de lá. Quantos entre?”. Desenhem barras antes da conta.',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(
        config.card?.options,
        'numero',
        'O cartão da história usa números.',
      )
      if (kind) return kind
      if (config.stage === 'brinquedo') {
        const { boxes, loose, total } = config
        if (!boxes || loose === undefined || !total)
          return [['boxes'], 'O brinquedo precisa das caixas, das balas soltas e do total.']
        if (total <= loose || (total - loose) % boxes)
          return [['total'], 'As caixas precisam ficar iguais.']
        return null
      }
      if (!config.options) return [['options'], 'A rodada escolhe nas cartas.']
      if (config.stage === 'desenho')
        return config.lia && config.more
          ? null
          : [['lia'], 'As barras precisam da Debinha e de quanto o Dedé tem a mais.']
      if (!config.line || !config.dede || !config.debinha)
        return [['line'], 'A fila precisa das crianças e dos dois lugares.']
      const { dede, debinha } = doispassosLugares(config)
      if (debinha - dede < 2)
        return [['debinha'], 'O Dedé fica à esquerda da Debinha, com gente entre.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage === 'brinquedo') return null
      const lugares = doispassosLugares(config)
      const expected =
        config.stage === 'desenho'
          ? 2 * (config.lia ?? 0) + (config.more ?? 0)
          : lugares.debinha - lugares.dede - 1
      return answerIssue(solution.answer, expected, config.options, solution.whys)
    },
    cardExpected(config, options) {
      if (config.stage !== 'brinquedo' || !config.boxes || !config.total) return null
      return numberAt(options, (config.total - (config.loose ?? 0)) / config.boxes)
    },
    initialPlay(config) {
      if (config.stage === 'brinquedo') return { mechanic: 'doispassos', each: 1 }
      if (config.stage === 'desenho')
        return { mechanic: 'doispassos', teo: [], juntou: false, answer: null }
      return { mechanic: 'doispassos', tags: { dede: null, debinha: null }, answer: null }
    },
    playIssue(config, play) {
      if (unknownCard(play.answer, config.options)) return 'Carta desconhecida.'
      if (config.stage === 'objeto') {
        const { dede, debinha } = play.tags ?? { dede: null, debinha: null }
        const line = config.line ?? 0
        if ((dede ?? 0) >= line || (debinha ?? 0) >= line) return 'Etiqueta fora da fila.'
        if (dede !== null && dede === debinha) return 'As duas etiquetas no mesmo lugar.'
      }
      if (config.stage === 'desenho') {
        if (doispassosTeo(play) > 59) return 'A barra do Dedé não cabe.'
        if (play.juntou && doispassosTeoErro(config, doispassosTeo(play)))
          return 'Só junta com a barra do Dedé pronta.'
      }
      return null
    },
    answered(config, play) {
      if (config.stage === 'desenho') return doispassosTeo(play) > 0 || play.answer != null
      return play.answer != null
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      const answer = play.answer ?? null
      if (config.stage === 'desenho' && answer === null) {
        const teo = doispassosTeo(play)
        const erro = doispassosTeoErro(config, teo)
        if (erro) return xnotYet(erro, `Dedé com ${teo}.`, ['teo'])
        if (!play.juntou)
          return xnotYet(`O Dedé tem ${teo}. Agora toque em Juntar as barras.`, `Dedé com ${teo}.`)
        return xnotYet('Escolha nas cartas quantas eles têm juntos.', 'Sem carta.')
      }
      if (config.stage === 'objeto' && answer === null)
        return doispassosAchou(config, play)
          ? xnotYet('Conte quem está entre eles e escolha nas cartas.', 'Sem carta.')
          : xnotYet('Primeiro ponha o Dedé e a Debinha nos lugares certos.', 'Etiquetas.')
      if (answer === null) return xnotYet('Escolha nas cartas.', 'Sem carta.')
      if (answer === solution.answer) return xok(solution.explanation, `Carta ${answer}.`)
      return xnotYet(
        whyOf(solution.whys, answer) ?? 'Conte de novo, com calma.',
        `Carta ${answer}.`,
        [`carta-${answer}`, config.stage === 'desenho' ? 'barras' : 'entre'],
      )
    },
    hasCheckButton: (config) => config.stage === 'desenho',
    decides(_config, before, after) {
      return picked(before.answer, after.answer)
    },
  },
)

export const I1_MECHANICS = ['centenas', 'tunel', 'vistas', 'doispassos'] as const
export const I1_CONFIGS = [centenasConfig, tunelConfig, vistasConfig, doispassosConfig] as const
export const I1_PLAYS = [centenasPlay, tunelPlay, vistasPlay, doispassosPlay] as const
export const I1_SOLUTIONS = [
  centenasSolution,
  tunelSolution,
  vistasSolution,
  doispassosSolution,
] as const
export const I1_LOGICA = { centenas, tunel, vistas, doispassos } as const
