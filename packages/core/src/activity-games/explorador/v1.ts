import { z } from 'zod'
import { card, cardSolution, EXPLORADOR_SHAPES, type FaiscaCardOption } from '../comum'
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
 * Explorador · Avançado · acampamento 1 (Contar, comparar e transformar): jogos V01–V04, com as
 * três variantes dos protótipos do canvas “Matemática · Explorador · Avançado”: o objeto (R1), o
 * desenho (R2) e o brinquedo do cartão (R3). Onde o protótipo e a spec divergem, vale o protótipo.
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * As contas que a tela também precisa (a árvore dos números, o quadro M C D U depois das trocas…)
 * ficam exportadas aqui: são públicas e não dependem da solução.
 *
 * Passos do Avançado: o contraexemplo (`xplaca` com “Vale sempre” / “Não vale”; “Vale sempre”
 * decide e devolve o engano, “Não vale” só libera o material), a prova e o inventar (`xachados`
 * na jogada) e o porquê (`xporque` na config, `xporqueSolucao` na solução, `xporqueEscolha` na
 * jogada, `xporqueAvalia` na conferência depois do acerto principal).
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

/** Cartas de número que passam do 999 (o quadro do milhar: 1 100, 10 910). */
const xcartas = z.array(xint(0, 99999)).min(2).max(5).refine(xunique).readonly()
/** O porquê de cada carta errada (como `xwhys`, até 99 999). */
const xporques = z
  .array(
    z.strictObject({ value: xint(0, 99999), text: z.string().trim().min(1).max(300) }).readonly(),
  )
  .max(6)
  .refine((items) => xunique(items.map((item) => item.value)))
  .readonly()
  .optional()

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

/** O número com o espaço do milhar (“1 099”, “10 910”), como o Zappy escreve. */
export function exploradorMilhar(n: number): string {
  const texto = String(n)
  return texto.length > 3 ? `${texto.slice(0, -3)} ${texto.slice(-3)}` : texto
}

// ── V01 Nenhum número fica de fora ───────────────────────────────────────────────────────

/**
 * Árvore (objeto): três cartas (uma é o zero) nas casas C, D, U; “Guardar” põe o número no álbum,
 * que é uma árvore com um galho por carta da frente (o do zero, riscado). Com todos, o porquê.
 * Quadro (desenho): M | C | D | U com um número que termina em 9; o Dedé diz que somar 1 muda só
 * a unidade (“Vale sempre” / “Não vale”); “Pôr 1 ponto” e “Trocar 10 por 1” em cascata, as cartas
 * e o porquê. Brinquedo do cartão: tocar na carta da frente faz brotar o galho dela.
 */
const naofaltaConfig = z
  .strictObject({
    mechanic: z.literal('naofalta'),
    stage: xstage,
    /** Árvore e brinquedo: as três cartas de algarismo (diferentes; uma delas, o zero). */
    digits: z.array(xint(0, 9)).length(3).refine(xunique).readonly().optional(),
    /** Quadro: o número que ganha mais 1 (quatro algarismos, termina em 9). */
    numero: xint(1000, 9989).optional(),
    /** Quadro: a frase geral do Dedé (“Vale sempre” / “Não vale”). */
    placa: xplaca.optional(),
    /** Quadro: as cartas de quanto ficou (passam do 999). */
    options: xcartas.optional(),
    porque: xporque.optional(),
    card: card.optional(),
  })
  .readonly()
const naofaltaPlay = z
  .strictObject({
    mechanic: z.literal('naofalta'),
    /** Árvore: os números guardados no álbum (“506”). */
    achados: xachados.optional(),
    /** Quadro: o veredito da placa, o ponto, as trocas feitas e a carta. */
    veredito: xveredito.optional(),
    ponto: z.boolean().optional(),
    trocas: xint(0, 3).optional(),
    answer: xint(0, 99999).nullable().optional(),
    /** Brinquedo: as cartas que já foram para a frente (cada uma brota um galho). */
    frente: z.array(xint(1, 9)).max(3).refine(xunique).readonly().optional(),
    porque: xporqueEscolha.optional(),
  })
  .readonly()
const naofaltaSolution = z
  .strictObject({
    mechanic: z.literal('naofalta'),
    /** Quadro: quanto ficou. */
    answer: xint(0, 99999).optional(),
    whys: xporques,
    /** Quadro: o engano de “Vale sempre” (o Dedé errou). */
    agree: xshortText.optional(),
    explanation: xexplanation,
    porque: xporqueSolucao.optional(),
    card: cardSolution.optional(),
  })
  .readonly()

/** Os dois números de um galho: a carta da frente e as outras duas nos dois jeitos. */
export function naofaltaGalho(digits: readonly number[], frente: number): [number, number] {
  const [a = 0, b = 0] = digits.filter((d) => d !== frente)
  return [frente * 100 + a * 10 + b, frente * 100 + b * 10 + a]
}

/** Todos os números de três algarismos com as cartas, sem repetir (sem zero na frente). */
export function naofaltaTodos(digits: readonly number[]): number[] {
  return digits
    .filter((d) => d !== 0)
    .flatMap((d) => naofaltaGalho(digits, d))
    .sort((a, b) => a - b)
}

/** Um número guardado vale: três cartas diferentes do jogo e sem zero na frente. */
export const naofaltaValido = (digits: readonly number[], key: string) =>
  naofaltaTodos(digits).includes(Number(key)) && /^\d{3}$/.test(key)

/** Quantas trocas o número pede depois do ponto (os 9 do fim viram 10, um depois do outro). */
export function naofaltaTrocas(numero: number): number {
  let trocas = 0
  for (let n = numero; n % 10 === 9 && trocas < 3; n = Math.floor(n / 10)) trocas++
  return trocas
}

/** A casa mais à direita com dez (a próxima troca), ou −1. */
export function naofaltaCasaCheia(casas: readonly number[]): number {
  for (let k = casas.length - 1; k >= 0; k--) if ((casas[k] ?? 0) >= 10) return k
  return -1
}

/**
 * O quadro M, C, D, U depois do ponto e das trocas (público): o ponto entra nas unidades e cada
 * troca leva dez de uma casa para uma da casa da esquerda, da direita para a esquerda.
 */
export function naofaltaQuadro(numero: number, ponto: boolean, trocas: number): number[] {
  const casas = [3, 2, 1, 0].map((k) => Math.floor(numero / 10 ** k) % 10)
  if (!ponto) return casas
  casas[3] = (casas[3] ?? 0) + 1
  for (let t = 0; t < trocas; t++) {
    const k = naofaltaCasaCheia(casas)
    if (k <= 0) break
    casas[k] = (casas[k] ?? 0) - 10
    casas[k - 1] = (casas[k - 1] ?? 0) + 1
  }
  return casas
}

export const NAOFALTA_CASAS = ['milhares', 'centenas', 'dezenas', 'unidades'] as const

/** As colunas do quadro que a carta errada acende: as casas em que ela não bate com a certa. */
export function naofaltaColunas(answer: number, right: number): number[] {
  if (answer > 9999 || right > 9999) return [3]
  const a = naofaltaQuadro(answer, false, 0)
  const b = naofaltaQuadro(right, false, 0)
  return [0, 1, 2, 3].filter((k) => a[k] !== b[k])
}

const naofalta = defineExplorador(
  { config: naofaltaConfig, play: naofaltaPlay, solution: naofaltaSolution },
  {
    label: 'Nenhum número fica de fora',
    guide: {
      skill: 'Contar sem esquecer e a troca até o milhar',
      home: 'Com três cartas de baralho (uma delas o 0), formem juntos todos os números e arrumem pela carta da frente.',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(config.card?.options, 'numero', 'O cartão da árvore usa números.')
      if (kind) return kind
      if (config.stage === 'desenho') {
        if (config.numero === undefined || !config.placa || !config.options)
          return [['numero'], 'O quadro precisa do número, da placa e das cartas.']
        if (naofaltaTrocas(config.numero) < 2)
          return [['numero'], 'O número termina em 99: a troca acontece em cascata.']
        if (config.digits) return [['digits'], 'O quadro não usa cartas de algarismo.']
        if (!config.porque) return [['porque'], 'O quadro pede o porquê.']
        return null
      }
      if (!config.digits) return [['digits'], 'A árvore precisa das três cartas.']
      if (!config.digits.includes(0)) return [['digits'], 'Uma das cartas é o zero.']
      if (config.numero !== undefined || config.placa || config.options)
        return [['numero'], 'A árvore só usa as cartas.']
      if (config.stage === 'objeto' && !config.porque)
        return [['porque'], 'A árvore pede o porquê.']
      if (config.stage === 'brinquedo' && config.porque)
        return [['porque'], 'O brinquedo do cartão não tem porquê.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage !== 'desenho')
        return solution.answer === undefined ? null : 'A árvore não tem carta.'
      const issue = answerIssue(
        solution.answer,
        (config.numero ?? 0) + 1,
        config.options,
        solution.whys,
      )
      if (issue) return issue
      return solution.agree ? null : 'Falta o engano de “Vale sempre”.'
    },
    cardExpected(config, options) {
      if (config.stage !== 'brinquedo' || !config.digits) return null
      return numberAt(options, naofaltaTodos(config.digits).length)
    },
    initialPlay(config) {
      if (config.stage === 'brinquedo') return { mechanic: 'naofalta', frente: [] }
      if (config.stage === 'desenho')
        return {
          mechanic: 'naofalta',
          veredito: null,
          ponto: false,
          trocas: 0,
          answer: null,
          porque: null,
        }
      return { mechanic: 'naofalta', achados: [], porque: null }
    },
    playIssue(config, play) {
      if (config.stage === 'objeto') {
        const digits = config.digits ?? []
        if (play.achados?.some((key) => !naofaltaValido(digits, key)))
          return 'Número que as cartas não formam.'
        return null
      }
      if (config.stage === 'brinquedo')
        return play.frente?.some((d) => !config.digits?.includes(d)) ? 'Carta desconhecida.' : null
      if (unknownCard(play.answer, config.options)) return 'Carta desconhecida.'
      const trocas = play.trocas ?? 0
      if (trocas > 0 && !play.ponto) return 'Troca antes do ponto.'
      if (trocas > naofaltaTrocas(config.numero ?? 0)) return 'Troca a mais.'
      if (play.answer != null && trocas < naofaltaTrocas(config.numero ?? 0))
        return 'Carta antes das trocas.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return (play.achados?.length ?? 0) > 0
      if (config.stage === 'brinquedo') return (play.frente?.length ?? 0) > 0
      return play.answer != null || play.veredito != null
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      if (config.stage === 'objeto') {
        const digits = config.digits ?? []
        const tem = (play.achados ?? []).filter((key) => naofaltaValido(digits, key))
        const todos = naofaltaTodos(digits).length
        if (tem.length < todos)
          return xnotYet(
            'Ainda falta: olhe o galho que tem lugar vazio.',
            `${tem.length} números.`,
            ['falta'],
          )
        return xporqueAvalia(
          config,
          solution,
          play.porque,
          xok(solution.explanation, `${tem.length} números.`),
        )
      }
      const answer = play.answer ?? null
      const right = solution.answer ?? -1
      if (answer !== null) {
        if (answer === right)
          return xporqueAvalia(
            config,
            solution,
            play.porque,
            xok(solution.explanation, `Carta ${answer}.`),
          )
        return xnotYet(
          whyOf(solution.whys, answer) ?? 'Conte o quadro casa por casa.',
          `Carta ${answer}.`,
          [`carta-${answer}`, ...naofaltaColunas(answer, right).map((k) => `coluna-${k}`)],
        )
      }
      if (play.veredito === 'certo')
        return xnotYet(solution.agree ?? 'Será? Teste no quadro.', 'Concordou com a placa.')
      if (play.veredito == null)
        return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
      return xnotYet('Escolha nas cartas: quanto ficou?', 'Sem carta.')
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (xescolheuPorque(before, after)) return true
      if (config.stage === 'objeto') {
        const count = after.achados?.length ?? 0
        return (
          count > (before.achados?.length ?? 0) &&
          count >= naofaltaTodos(config.digits ?? []).length
        )
      }
      if (config.stage === 'brinquedo') return false
      return xconcordou(before, after) || picked(before.answer, after.answer)
    },
  },
)

// ── V02 O colar que eu invento ───────────────────────────────────────────────────────────

/** As contas da paleta do colar (cor e forma diferentes: a cor não é a única pista). */
export const MEUCOLAR_CONTAS = ['vermelha', 'azul', 'amarela', 'verde'] as const
const conta = z.enum(MEUCOLAR_CONTAS)
const forma = z.enum(EXPLORADOR_SHAPES)
export type MeucolarForma = z.infer<typeof forma>

/**
 * Colar (objeto): a criança inventa o bloco (3 contas da paleta); o colar mostra os 3 primeiros
 * blocos e o resto vai para o saquinho; ela escolhe a conta da posição longe entre as do bloco,
 * “Conferir montando” acende o colar inteiro e sobe o porquê. Faixa (desenho): o bloco 1, 2, 3 e
 * as casas de uma janela tampadas; marcar as que repetem a figura dada e “Pronto” (a 1ª etapa,
 * conferida na tela com os dados públicos); depois a figura de uma posição longe. Brinquedo do
 * cartão: a janela de casas; tocar revela a figura.
 */
const meucolarConfig = z
  .strictObject({
    mechanic: z.literal('meucolar'),
    stage: xstage,
    /** Colar: as contas da paleta, o tamanho do bloco e a posição perguntada. */
    paleta: z.array(conta).min(2).max(4).refine(xunique).readonly().optional(),
    bloco: xint(2, 4).optional(),
    alvo: xint(5, 30).optional(),
    /** Faixa e brinquedo: o bloco de figuras que se repete. */
    padrao: z.array(forma).min(2).max(4).refine(xunique).readonly().optional(),
    /** Faixa e brinquedo: as casas tampadas (da primeira à última) e a casa já contada. */
    janela: z
      .tuple([xint(2, 99), xint(2, 99)])
      .readonly()
      .optional(),
    mostra: xint(1, 99).optional(),
    /** Faixa: a posição longe da 2ª etapa e as figuras para escolher. */
    longe: xint(10, 999).optional(),
    figuras: z.array(forma).min(2).max(4).refine(xunique).readonly().optional(),
    porque: xporque.optional(),
    card: card.optional(),
  })
  .readonly()
const meucolarPlay = z
  .strictObject({
    mechanic: z.literal('meucolar'),
    /** Colar: o bloco inventado, a conta escolhida (o lugar no bloco) e se já montou. */
    bloco: z.array(conta.nullable()).min(2).max(4).readonly().optional(),
    answer: xint(0, 3).nullable().optional(),
    montou: z.boolean().optional(),
    /** Faixa: as casas marcadas e as já abertas; `achou` é a 1ª etapa feita. */
    marcadas: z.array(xint(1, 99)).max(12).refine(xunique).readonly().optional(),
    abertas: z.array(xint(1, 99)).max(12).refine(xunique).readonly().optional(),
    achou: z.boolean().optional(),
    /** Faixa: a figura escolhida para a posição longe. */
    figura: forma.nullable().optional(),
    porque: xporqueEscolha.optional(),
  })
  .readonly()
const meucolarSolution = z
  .strictObject({
    mechanic: z.literal('meucolar'),
    /** Faixa: a figura da posição longe e o porquê de cada figura errada. */
    figura: forma.optional(),
    whys: z
      .array(z.strictObject({ figura: forma, text: z.string().trim().min(1).max(300) }).readonly())
      .max(3)
      .readonly()
      .optional(),
    explanation: xexplanation,
    porque: xporqueSolucao.optional(),
    card: cardSolution.optional(),
  })
  .readonly()
type MeucolarConfig = z.infer<typeof meucolarConfig>
type MeucolarPlay = z.infer<typeof meucolarPlay>

/** A figura de uma posição (1, 2, 3…) num bloco que se repete. */
export const meucolarFigura = <T>(padrao: readonly T[], posicao: number): T | undefined =>
  padrao[(posicao - 1) % padrao.length]

/** O lugar no bloco (0, 1, 2…) da conta na posição pedida. */
export const meucolarLugar = (bloco: number, alvo: number) => (alvo - 1) % bloco

/** O bloco está cheio e não tem todas as contas iguais (assim não dá para ver o padrão). */
export function meucolarBlocoErro(play: MeucolarPlay): 'incompleto' | 'iguais' | null {
  const bloco = play.bloco ?? []
  if (!bloco.length || bloco.some((item) => item === null)) return 'incompleto'
  return new Set(bloco).size === 1 ? 'iguais' : null
}

/** A conta escolhida é a da posição pedida (com contas repetidas, qualquer lugar igual vale). */
export function meucolarAcertou(config: MeucolarConfig, play: MeucolarPlay): boolean {
  const bloco = play.bloco ?? []
  if (play.answer == null || meucolarBlocoErro(play)) return false
  const lugar = meucolarLugar(bloco.length, config.alvo ?? 1)
  return bloco[play.answer] === bloco[lugar]
}

/** As casas da janela da faixa. */
export function meucolarJanela(config: MeucolarConfig): number[] {
  const [de, ate] = config.janela ?? [1, 0]
  return Array.from({ length: Math.max(0, ate - de + 1) }, (_, i) => de + i)
}

/** As casas da janela que repetem a figura da casa contada (o que a criança marca). */
export function meucolarCertas(config: MeucolarConfig): number[] {
  const padrao = config.padrao ?? []
  const alvo = meucolarFigura(padrao, config.mostra ?? 1)
  return meucolarJanela(config).filter((n) => meucolarFigura(padrao, n) === alvo)
}

export const MEUCOLAR_NOME: Readonly<Record<MeucolarForma, string>> = {
  estrela: 'estrela',
  bola: 'círculo',
  quadrado: 'quadrado',
  triangulo: 'triângulo',
  coracao: 'coração',
}

/**
 * O “Pronto” da faixa (a 1ª etapa, pública): a primeira casa marcada sem a figura (ela abre e diz
 * o porquê) ou a que faltou marcar. `null` = marcou certo.
 */
export function meucolarFaixaErro(
  config: MeucolarConfig,
  marcadas: readonly number[],
): { texto: string; ruins: number[]; casa: number | null } | null {
  const padrao = config.padrao ?? []
  const certas = meucolarCertas(config)
  const mostra = config.mostra ?? 0
  const passo = padrao.length
  const nomeDe = (n: number) => MEUCOLAR_NOME[meucolarFigura(padrao, n) ?? 'estrela']
  const ruins = marcadas.filter((n) => !certas.includes(n)).sort((a, b) => a - b)
  const primeira = ruins[0]
  if (primeira !== undefined) {
    const lugar = (primeira - 1) % passo
    // “de novo” quando a janela já tinha um começo de bloco antes desta casa (22, depois 25).
    const recomecos = meucolarJanela(config).filter(
      (n) => n < primeira && (n - 1) % passo === 0,
    ).length
    const texto =
      lugar === 0
        ? `A ${primeira} é ${nomeDe(primeira)}: o bloco recomeçou${recomecos ? ' de novo' : ''}.`
        : `A ${primeira} é ${nomeDe(primeira)}: vem depois da ${nomeDe(primeira - lugar)}.`
    return { texto, ruins, casa: primeira }
  }
  const nome = nomeDe(mostra)
  const faltam = certas.filter((n) => !marcadas.includes(n))
  if (!faltam.length) return null
  if (faltam.length === certas.length)
    return { texto: `Marque as casas que são ${nome}. A ${mostra} é uma delas.`, ruins, casa: null }
  const falta = faltam[0] ?? 0
  if (falta === mostra)
    return {
      texto: `Falta a ${mostra}: o Zappy contou que ela é ${nome}.`,
      ruins,
      casa: mostra,
    }
  return { texto: `Falta uma: ${falta - passo} mais ${passo}.`, ruins, casa: falta }
}

const meucolar = defineExplorador(
  { config: meucolarConfig, play: meucolarPlay, solution: meucolarSolution },
  {
    label: 'O colar que eu invento',
    guide: {
      skill: 'Posição longe em qualquer padrão',
      home: 'Façam um colar com feijões de duas cores e escondam um pedaço: qual é a conta 30?',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(config.card?.options, 'numero', 'O cartão do colar usa números.')
      if (kind) return kind
      if (config.stage === 'objeto') {
        if (!config.paleta || !config.bloco || !config.alvo || !config.porque)
          return [['paleta'], 'O colar precisa da paleta, do bloco, da posição e do porquê.']
        if (config.alvo <= config.bloco * 3)
          return [['alvo'], 'A posição pedida fica no saquinho (depois dos três blocos).']
        if (config.padrao || config.janela) return [['padrao'], 'O colar é inventado.']
        return null
      }
      if (!config.padrao || !config.janela || !config.mostra)
        return [['padrao'], 'A faixa precisa do bloco, da janela e da casa contada.']
      if (config.janela[1] - config.janela[0] < 2 || config.janela[1] - config.janela[0] > 5)
        return [['janela'], 'A janela tem de 3 a 6 casas.']
      if (config.paleta || config.bloco || config.alvo)
        return [['paleta'], 'A faixa não usa contas.']
      if (config.stage === 'desenho') {
        if (!meucolarJanela(config).includes(config.mostra))
          return [['mostra'], 'A casa contada fica na janela.']
        if (meucolarCertas(config).length < 2)
          return [['janela'], 'A figura aparece pelo menos duas vezes na janela.']
        if (!config.longe || !config.figuras)
          return [['longe'], 'A 2ª etapa precisa da posição longe e das figuras.']
        const longe = meucolarFigura(config.padrao, config.longe)
        if (!longe || !config.figuras.includes(longe))
          return [['figuras'], 'A figura da posição longe precisa estar entre as figuras.']
        return config.porque ? [['porque'], 'A faixa não tem porquê.'] : null
      }
      if (config.mostra !== config.janela[0])
        return [['mostra'], 'No brinquedo, a primeira casa já vem aberta.']
      return config.porque ? [['porque'], 'O brinquedo do cartão não tem porquê.'] : null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage !== 'desenho')
        return solution.figura || solution.whys ? 'Só a faixa tem figura na solução.' : null
      const certa = meucolarFigura(config.padrao ?? [], config.longe ?? 1)
      if (solution.figura !== certa) return `A figura certa é ${certa}.`
      if (
        solution.whys?.some(
          (item) => item.figura === certa || !config.figuras?.includes(item.figura),
        )
      )
        return 'O porquê fala de uma figura que não existe (ou da certa).'
      return null
    },
    cardExpected(config, options) {
      if (config.stage !== 'brinquedo' || !config.padrao || !config.mostra) return null
      const padrao = config.padrao
      const alvo = meucolarFigura(padrao, config.mostra)
      const iguais = options.flatMap((option, index) =>
        option.kind === 'numero' &&
        option.value !== config.mostra &&
        meucolarFigura(padrao, option.value) === alvo
          ? [index]
          : [],
      )
      return iguais.length === 1 ? (iguais[0] ?? null) : null
    },
    initialPlay(config) {
      if (config.stage === 'objeto')
        return {
          mechanic: 'meucolar',
          bloco: Array.from({ length: config.bloco ?? 3 }, () => null),
          answer: null,
          montou: false,
          porque: null,
        }
      if (config.stage === 'desenho')
        return { mechanic: 'meucolar', marcadas: [], abertas: [], achou: false, figura: null }
      return { mechanic: 'meucolar', abertas: [] }
    },
    playIssue(config, play) {
      if (config.stage === 'objeto') {
        const bloco = play.bloco ?? []
        if (bloco.length !== (config.bloco ?? 3)) return 'Bloco de outro tamanho.'
        if (bloco.some((item) => item !== null && !config.paleta?.includes(item)))
          return 'Conta que não está na paleta.'
        if (play.answer != null && (play.answer >= bloco.length || meucolarBlocoErro(play)))
          return 'Escolheu antes de o bloco ficar pronto.'
        if (play.montou && !meucolarAcertou(config, play)) return 'Montou sem acertar a conta.'
        return null
      }
      const janela = meucolarJanela(config)
      if ([...(play.marcadas ?? []), ...(play.abertas ?? [])].some((n) => !janela.includes(n)))
        return 'Casa fora da janela.'
      if (play.achou && meucolarFaixaErro(config, play.marcadas ?? []))
        return 'Passou de etapa sem marcar as casas certas.'
      if (play.figura != null && (!play.achou || !config.figuras?.includes(play.figura)))
        return 'Figura antes da hora.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return play.answer != null
      if (config.stage === 'desenho') return play.figura != null
      return (play.abertas?.length ?? 0) > 0
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      if (config.stage === 'desenho') {
        if (!play.achou)
          return xnotYet(
            `Marque as casas que são ${MEUCOLAR_NOME[meucolarFigura(config.padrao ?? [], config.mostra ?? 1) ?? 'estrela']} e toque em Pronto.`,
            'Primeira etapa.',
          )
        const figura = play.figura ?? null
        if (figura === null)
          return xnotYet(`Escolha a figura da posição ${config.longe}.`, 'Sem figura.')
        if (figura === solution.figura) return xok(solution.explanation, `Figura ${figura}.`)
        return xnotYet(
          solution.whys?.find((item) => item.figura === figura)?.text ??
            'Conte os blocos inteiros até lá.',
          `Figura ${figura}.`,
          [`figura-${figura}`],
        )
      }
      const erro = meucolarBlocoErro(play)
      if (erro === 'incompleto')
        return xnotYet(`Ponha ${config.bloco ?? 3} contas no bloco.`, 'Bloco incompleto.')
      if (erro === 'iguais')
        return xnotYet(
          'Assim não dá para ver o padrão. Use pelo menos duas cores.',
          'Bloco com as contas iguais.',
          ['iguais'],
        )
      if (play.answer == null)
        return xnotYet(
          `Toque na conta que você acha que é a ${config.alvo}ª.`,
          'Sem conta escolhida.',
        )
      const b = config.bloco ?? 3
      if (!meucolarAcertou(config, play))
        return xnotYet(
          `Conte de ${b} em ${b}: ${b}, ${2 * b}, ${3 * b}… até perto de ${config.alvo}.`,
          `Conta ${play.answer + 1} do bloco.`,
          [`carta-${play.answer}`, 'fins'],
        )
      if (!play.montou)
        return xnotYet(
          'Será? Toque em Conferir montando e veja o colar inteiro.',
          'Acertou a conta; falta montar.',
          ['montar'],
        )
      return xporqueAvalia(
        config,
        solution,
        play.porque,
        xok(solution.explanation, `Conta ${play.answer + 1} do bloco.`),
      )
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (xescolheuPorque(before, after)) return true
      if (config.stage === 'objeto')
        return picked(before.answer, after.answer) || (Boolean(after.montou) && !before.montou)
      if (config.stage === 'desenho') return after.figura != null && after.figura !== before.figura
      return false
    },
  },
)

// ── V03 Menos cubos, mesma vista ─────────────────────────────────────────────────────────

/**
 * Planta (objeto e desenho): `colunas` × 2 fileiras; `heights` traz a fileira de trás (0…) e
 * depois a da frente, da esquerda para a direita. De frente, cada coluna mostra a mais alta das
 * duas; de lado (olhando da direita, só na planta 2 × 2), a coluna da frente e a de trás. O
 * objeto é o contraexemplo (o Dedé diz que precisa de todos; “Vale sempre” / “Não vale”); o
 * desenho é inventar (a vista de frente com o menor número de cubos). Os dois têm Conferir e o
 * porquê. Brinquedo do cartão: as camadas 2 × 2 da caixa; tocar numa peça e numa camada encaixa.
 */
const menoscubosConfig = z
  .strictObject({
    mechanic: z.literal('menoscubos'),
    stage: xstage,
    /** Planta: quantas colunas (2 ou 3) e quantos cubos cabem numa casa (o toque seguinte zera). */
    colunas: xint(2, 3).optional(),
    max: xint(1, 4).optional(),
    /** Planta: a vista de frente pedida (uma altura por coluna) e, na 2 × 2, a de lado. */
    frente: z.array(xint(0, 4)).min(2).max(3).readonly().optional(),
    lado: z.array(xint(0, 4)).length(2).readonly().optional(),
    /** Contraexemplo: a frase geral do Dedé. */
    placa: xplaca.optional(),
    /** Brinquedo: os cubinhos de cada peça e a caixa de camadas 2 × 2. */
    pecas: z.array(xint(1, 3)).min(2).max(4).readonly().optional(),
    caixa: z
      .strictObject({ w: xint(2, 2), d: xint(2, 2), h: xint(1, 2) })
      .readonly()
      .optional(),
    porque: xporque.optional(),
    card: card.optional(),
  })
  .readonly()
const menoscubosPlay = z
  .strictObject({
    mechanic: z.literal('menoscubos'),
    /** Planta: os cubos em cada casa (trás e depois frente). */
    heights: z.array(xint(0, 4)).min(4).max(6).readonly().optional(),
    veredito: xveredito.optional(),
    /** Brinquedo: a peça em cada lugar da caixa (camada de baixo 0–3, de cima 4–7), −1 vazio. */
    caixa: z.array(xint(-1, 3)).min(4).max(8).readonly().optional(),
    porque: xporqueEscolha.optional(),
  })
  .readonly()
const menoscubosSolution = z
  .strictObject({
    mechanic: z.literal('menoscubos'),
    /** Planta: o menor número de cubos com as vistas pedidas. */
    minimo: xint(1, 24).optional(),
    /** Contraexemplo: o engano de “Vale sempre”. */
    agree: xshortText.optional(),
    explanation: xexplanation,
    porque: xporqueSolucao.optional(),
    card: cardSolution.optional(),
  })
  .readonly()
type MenoscubosConfig = z.infer<typeof menoscubosConfig>

/** A vista de frente: em cada coluna, a mais alta das duas fileiras. */
export function menoscubosFrente(heights: readonly number[], colunas: number): number[] {
  return Array.from({ length: colunas }, (_, i) =>
    Math.max(heights[i] ?? 0, heights[i + colunas] ?? 0),
  )
}

/** A vista de lado da planta 2 × 2, olhando da direita: a coluna da frente e a de trás. */
export function menoscubosLado(heights: readonly number[]): [number, number] {
  return [Math.max(heights[2] ?? 0, heights[3] ?? 0), Math.max(heights[0] ?? 0, heights[1] ?? 0)]
}

export const menoscubosSoma = (heights: readonly number[]) =>
  heights.reduce((sum, value) => sum + value, 0)

/** As vistas pedidas batem com a construção. */
function vistasBatem(config: MenoscubosConfig, heights: readonly number[]) {
  const colunas = config.colunas ?? 2
  return (
    menoscubosFrente(heights, colunas).join() === (config.frente ?? []).join() &&
    (!config.lado || menoscubosLado(heights).join() === config.lado.join())
  )
}

/** O menor número de cubos com as vistas pedidas (testa todas as construções da planta). */
export function menoscubosMinimo(config: MenoscubosConfig): number | null {
  const casas = 2 * (config.colunas ?? 2)
  const max = config.max ?? 2
  let menor: number | null = null
  const total = (max + 1) ** casas
  for (let code = 0; code < total; code++) {
    const heights = Array.from(
      { length: casas },
      (_, i) => Math.floor(code / (max + 1) ** i) % (max + 1),
    )
    if (!vistasBatem(config, heights)) continue
    const soma = menoscubosSoma(heights)
    if (menor === null || soma < menor) menor = soma
  }
  return menor
}

const COLUNA_2 = ['da esquerda', 'da direita'] as const
const COLUNA_3 = ['da esquerda', 'do meio', 'da direita'] as const
const LADO = ['da frente', 'de trás'] as const

/** A vista que não bate (a coluna pisca) e o porquê, ou `null`. */
export function menoscubosErro(
  config: MenoscubosConfig,
  heights: readonly number[],
): { vista: 'frente' | 'lado'; coluna: number; texto: string } | null {
  const colunas = config.colunas ?? 2
  const alvo = config.frente ?? []
  const frente = menoscubosFrente(heights, colunas)
  const nomes = colunas === 2 ? COLUNA_2 : COLUNA_3
  // No contraexemplo (com a vista de lado) o protótipo diz “mostra só”; no inventar, “fica com”.
  const diz = (v: number) => (config.lado ? `mostra só ${v}` : `fica com ${v}`)
  const i = frente.findIndex((v, k) => v !== alvo[k])
  if (i >= 0)
    return {
      vista: 'frente',
      coluna: i,
      texto: `De frente, a coluna ${nomes[i]} ${diz(frente[i] ?? 0)}. Precisa de ${alvo[i]}.`,
    }
  if (!config.lado) return null
  const lado = menoscubosLado(heights)
  const j = lado.findIndex((v, k) => v !== config.lado?.[k])
  if (j < 0) return null
  return {
    vista: 'lado',
    coluna: j,
    texto: `De lado, a coluna ${LADO[j]} ${diz(lado[j] ?? 0)}. Precisa de ${config.lado[j]}.`,
  }
}

/** Os cubos escondidos atrás: em cada coluna com as duas fileiras, a casa mais baixa. */
export function menoscubosEscondidos(heights: readonly number[], colunas: number): number[] {
  const escondidos: number[] = []
  for (let k = 0; k < colunas; k++) {
    const tras = heights[k] ?? 0
    const frente = heights[k + colunas] ?? 0
    if (tras > 0 && frente > 0) escondidos.push(tras <= frente ? k : k + colunas)
  }
  return escondidos
}

/** O brinquedo: todos os lugares da caixa têm peça (encheu). */
export const menoscubosCaixaCheia = (caixa: readonly number[]) => caixa.every((p) => p >= 0)

const menoscubos = defineExplorador(
  { config: menoscubosConfig, play: menoscubosPlay, solution: menoscubosSolution },
  {
    label: 'Menos cubos, mesma vista',
    guide: {
      skill: 'Vistas e o menor número de cubos',
      home: 'Com blocos ou caixinhas: montem uma torre que, de frente, pareça 2 e 2 usando o menor número de peças.',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(config.card?.options, 'caixa', 'O cartão das peças usa caixas.')
      if (kind) return kind
      if (config.stage === 'brinquedo') {
        const { pecas, caixa } = config
        if (!pecas || !caixa) return [['pecas'], 'O brinquedo precisa das peças e da caixa.']
        if (menoscubosSoma(pecas) !== caixa.w * caixa.d * caixa.h)
          return [['pecas'], 'As peças enchem a caixa, sem sobrar nem faltar.']
        if (pecas.some((n) => n > 4)) return [['pecas'], 'Cada peça cabe numa camada.']
        return config.porque ? [['porque'], 'O brinquedo do cartão não tem porquê.'] : null
      }
      const colunas = config.colunas ?? 0
      if (!colunas || !config.max || !config.frente || !config.porque)
        return [['frente'], 'A planta precisa das colunas, do máximo, da vista e do porquê.']
      if (config.frente.length !== colunas) return [['frente'], 'Uma altura por coluna.']
      if (config.frente.some((v) => v > (config.max ?? 0)))
        return [['frente'], 'A vista não cabe na planta.']
      if (config.pecas || config.caixa) return [['pecas'], 'A planta não usa as peças.']
      if (config.stage === 'objeto') {
        if (colunas !== 2 || !config.lado || !config.placa)
          return [['lado'], 'O contraexemplo é a planta 2 × 2, com a vista de lado e a placa.']
        return null
      }
      if (config.lado || config.placa) return [['lado'], 'O inventar só tem a vista de frente.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage === 'brinquedo')
        return solution.minimo === undefined ? null : 'O brinquedo não tem mínimo.'
      const minimo = menoscubosMinimo(config)
      if (minimo === null) return 'Nenhuma construção da planta tem essas vistas.'
      if (solution.minimo !== minimo) return `O menor número de cubos é ${minimo}.`
      if (config.stage === 'objeto') {
        const todos = 2 * (config.colunas ?? 2) * (config.max ?? 2)
        if (minimo >= todos) return 'O contraexemplo precisa dar com menos que a planta cheia.'
        if (!solution.agree) return 'Falta o engano de “Vale sempre”.'
      }
      return null
    },
    cardExpected(config, options) {
      if (config.stage !== 'brinquedo' || !config.pecas) return null
      const cubos = menoscubosSoma(config.pecas)
      const iguais = options.flatMap((option, index) =>
        option.kind === 'caixa' && option.w * option.d * option.h === cubos ? [index] : [],
      )
      return iguais.length === 1 ? (iguais[0] ?? null) : null
    },
    initialPlay(config) {
      if (config.stage === 'brinquedo') {
        const caixa = config.caixa ?? { w: 2, d: 2, h: 2 }
        return {
          mechanic: 'menoscubos',
          caixa: Array.from({ length: caixa.w * caixa.d * caixa.h }, () => -1),
        }
      }
      const heights = Array.from({ length: 2 * (config.colunas ?? 2) }, () => 0)
      if (config.stage === 'objeto')
        return { mechanic: 'menoscubos', heights, veredito: null, porque: null }
      return { mechanic: 'menoscubos', heights, porque: null }
    },
    playIssue(config, play) {
      if (config.stage === 'brinquedo') {
        const caixa = play.caixa ?? []
        const pecas = config.pecas ?? []
        const tamanho = config.caixa ? config.caixa.w * config.caixa.d * config.caixa.h : 8
        if (caixa.length !== tamanho) return 'Caixa de outro tamanho.'
        for (const [p, n] of pecas.entries()) {
          const lugares = caixa.flatMap((q, k) => (q === p ? [k] : []))
          if (lugares.length && lugares.length !== n) return 'Peça partida.'
          if (new Set(lugares.map((k) => Math.floor(k / 4))).size > 1)
            return 'Peça em duas camadas.'
        }
        return caixa.some((q) => q >= pecas.length) ? 'Peça desconhecida.' : null
      }
      const heights = play.heights ?? []
      if (heights.length !== 2 * (config.colunas ?? 2)) return 'Planta de outro tamanho.'
      if (heights.some((v) => v > (config.max ?? 0))) return 'Cubos demais numa casa.'
      if (config.stage === 'objeto' && play.veredito == null && menoscubosSoma(heights) > 0)
        return 'Montou antes de responder à placa.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'brinquedo') return (play.caixa ?? []).some((q) => q >= 0)
      return menoscubosSoma(play.heights ?? []) > 0 || play.veredito != null
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      if (config.stage === 'objeto' && play.veredito == null)
        return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
      const heights = play.heights ?? []
      const soma = menoscubosSoma(heights)
      if (soma === 0) {
        if (play.veredito === 'certo')
          return xnotYet(solution.agree ?? 'Será? Teste na planta.', 'Concordou com a placa.')
        return xnotYet('Toque nas casas da planta para pôr cubos.', 'Planta vazia.')
      }
      const erro = menoscubosErro(config, heights)
      if (erro)
        return xnotYet(erro.texto, `Vista de ${erro.vista} errada.`, [
          `${erro.vista}-${erro.coluna}`,
        ])
      const minimo = solution.minimo ?? soma
      if (config.stage === 'objeto') {
        const todos = heights.length * (config.max ?? 2)
        if (soma >= todos)
          return xnotYet(
            `Assim dá certo, mas o Dedé disse que PRECISA de ${todos}. Tente com menos.`,
            `${soma} cubos.`,
          )
        if (soma > minimo) return xnotYet(`Deu com ${soma}! Dá com menos ainda?`, `${soma} cubos.`)
      } else if (soma > minimo)
        return xnotYet(
          'Vista certa! Mas sobram cubos escondidos atrás. Tire os que não aparecem.',
          `${soma} cubos.`,
          menoscubosEscondidos(heights, config.colunas ?? 3).map((k) => `casa-${k}`),
        )
      return xporqueAvalia(
        config,
        solution,
        play.porque,
        xok(solution.explanation, `${soma} cubos.`),
      )
    },
    hasCheckButton: (config) => config.stage !== 'brinquedo',
    decides(config, before, after) {
      if (xescolheuPorque(before, after)) return true
      return config.stage === 'objeto' && xconcordou(before, after)
    },
  },
)

// ── V04 Contado duas vezes ───────────────────────────────────────────────────────────────

/** As coisas da história inventada (o desenho e as palavras de cada uma). */
export const DUASVEZES_COISAS = ['pratos', 'pessoas', 'brinquedos'] as const
const coisa = z.enum(DUASVEZES_COISAS)
export type DuasvezesCoisa = z.infer<typeof coisa>
export const DUASVEZES_PALAVRAS: Readonly<
  Record<DuasvezesCoisa, { sing: string; plur: string; onde: string }>
> = {
  pratos: { sing: 'prato', plur: 'pratos', onde: 'Na mesa' },
  pessoas: { sing: 'pessoa', plur: 'pessoas', onde: 'No carro' },
  brinquedos: { sing: 'brinquedo', plur: 'brinquedos', onde: 'Na caixa' },
}
const acontece = z.enum(['chegam', 'saem'])

/**
 * Fila (objeto e brinquedo do cartão): crianças em fila e uma delas marcada (a Debinha, o Dedé),
 * contada da esquerda; “+ criança” e “− criança” mudam a fila pela direita até ela ficar na
 * posição pedida da direita. No objeto, o Dedé diz que é só somar (“Vale sempre” / “Não vale”);
 * com a fila certa vêm as cartas e, com a certa, o porquê. História (desenho): a criança monta um
 * problema (coisa, começo, chegam ou saem, quantos) cuja resposta é a pedida; “Pronto” confere na
 * tela (dados públicos) e guarda; dois problemas diferentes nos números fecham a rodada.
 */
const duasvezesConfig = z
  .strictObject({
    mechanic: z.literal('duasvezes'),
    stage: xstage,
    /** Fila: quem está marcada (a Debinha, com a foto, ou o Dedé, só em texto; a chave é `teo`). */
    quem: z.enum(['debinha', 'teo']).optional(),
    /** Fila: quantas crianças no começo, o lugar dela da esquerda e o lugar pedido da direita. */
    fila: xint(2, 14).optional(),
    lugar: xint(1, 13).optional(),
    direita: xint(1, 13).optional(),
    placa: xplaca.optional(),
    options: xoptions.optional(),
    /** História: a resposta pedida. */
    alvo: xint(2, 20).optional(),
    porque: xporque.optional(),
    card: card.optional(),
  })
  .readonly()
const duasvezesPlay = z
  .strictObject({
    mechanic: z.literal('duasvezes'),
    /** Fila: quantas crianças agora, o veredito e a carta. */
    n: xint(1, 14).optional(),
    veredito: xveredito.optional(),
    answer: xint(0, 999).nullable().optional(),
    /** História: a que está no montador. */
    coisa: coisa.optional(),
    ini: xint(1, 12).optional(),
    op: acontece.optional(),
    q: xint(1, 9).optional(),
    /** História: os problemas guardados (“pratos:5+3”, “pessoas:10-2”). */
    achados: xachados.optional(),
    porque: xporqueEscolha.optional(),
  })
  .readonly()
const duasvezesSolution = z
  .strictObject({
    mechanic: z.literal('duasvezes'),
    answer: xint(0, 999).optional(),
    whys: xwhys,
    agree: xshortText.optional(),
    /** A fala da placa é verdadeira. */
    falaCerta: xfalaCerta,
    explanation: xexplanation,
    porque: xporqueSolucao.optional(),
    card: cardSolution.optional(),
  })
  .readonly()
type DuasvezesConfig = z.infer<typeof duasvezesConfig>

/** Quem está marcada na fila: o nome com o artigo e a terminação do ordinal. */
export function duasvezesQuem(config: DuasvezesConfig) {
  return config.quem === 'teo'
    ? { nome: 'o Dedé', Nome: 'O Dedé', o: 'º' }
    : { nome: 'a Debinha', Nome: 'A Debinha', o: 'ª' }
}

/** O total da fila: ela entra nas duas contagens uma vez só (5 + 7 − 1). */
export const duasvezesTotal = (config: DuasvezesConfig) =>
  (config.lugar ?? 1) + (config.direita ?? 1) - 1

/** A história lida pelo Zappy (“Na mesa há 5 pratos. Chegam 3. Ficam 8 pratos.”). */
export function duasvezesHistoria(
  item: DuasvezesCoisa,
  ini: number,
  op: 'chegam' | 'saem',
  q: number,
  final?: number,
): string {
  const P = DUASVEZES_PALAVRAS[item]
  const pl = (n: number) => `${n} ${n === 1 ? P.sing : P.plur}`
  const acont =
    op === 'chegam' ? (q === 1 ? 'Chega 1.' : `Chegam ${q}.`) : q === 1 ? 'Sai 1.' : `Saem ${q}.`
  const fim = final === undefined ? 'Quantos ficam?' : `Ficam ${pl(final)}.`
  return `${P.onde} há ${pl(ini)}. ${acont} ${fim}`
}

/** A chave de um problema guardado: a coisa e os números (“pratos:5+3”). */
export const duasvezesChave = (
  item: DuasvezesCoisa,
  ini: number,
  op: 'chegam' | 'saem',
  q: number,
) => `${item}:${ini}${op === 'chegam' ? '+' : '-'}${q}`

/** Lê a chave de volta (ou `null` se não é um problema). */
export function duasvezesLer(key: string) {
  const m = /^(pratos|pessoas|brinquedos):(\d{1,2})([+-])(\d)$/.exec(key)
  if (!m) return null
  const ini = Number(m[2])
  const q = Number(m[4])
  const op: 'chegam' | 'saem' = m[3] === '+' ? 'chegam' : 'saem'
  return { coisa: m[1] as DuasvezesCoisa, ini, op, q, numeros: `${ini}${m[3]}${q}` }
}

/** Quanto a história dá (ou `null` se saem mais do que tem). */
export const duasvezesResultado = (ini: number, op: 'chegam' | 'saem', q: number) =>
  op === 'chegam' ? ini + q : q > ini ? null : ini - q

const duasvezes = defineExplorador(
  { config: duasvezesConfig, play: duasvezesPlay, solution: duasvezesSolution },
  {
    label: 'Contado duas vezes',
    guide: {
      skill: 'Fila pelos dois lados e inventar problemas',
      home: 'Em fila no corredor: “Você é a 3ª daqui e a 4ª de lá. Quantos somos?”. Depois a criança inventa uma pergunta para vocês.',
    },
    configIssue(config) {
      const stageIssue = cardStageIssue(config.stage, Boolean(config.card))
      if (stageIssue) return stageIssue
      const kind = cardKindIssue(config.card?.options, 'numero', 'O cartão da fila usa números.')
      if (kind) return kind
      if (config.stage === 'desenho') {
        if (!config.alvo) return [['alvo'], 'A história precisa da resposta pedida.']
        if (config.fila || config.lugar || config.placa || config.options)
          return [['fila'], 'A história não tem fila.']
        return config.porque ? [['porque'], 'A história não tem porquê.'] : null
      }
      const { fila, lugar, direita } = config
      if (!fila || !lugar || !direita)
        return [['fila'], 'A fila precisa das crianças, do lugar e da posição da direita.']
      if (fila < lugar) return [['fila'], 'Ela começa na fila.']
      if (duasvezesTotal(config) > 14) return [['direita'], 'A fila não cabe.']
      if (fila === duasvezesTotal(config)) return [['fila'], 'A fila começa com outro tamanho.']
      if (config.stage === 'objeto') {
        if (!config.placa || !config.options || !config.porque)
          return [['placa'], 'A fila do contraexemplo precisa da placa, das cartas e do porquê.']
        return null
      }
      return config.placa || config.options || config.porque
        ? [['placa'], 'O brinquedo só tem a fila.']
        : null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage !== 'objeto')
        return solution.answer === undefined ? null : 'Só a fila do contraexemplo tem carta.'
      const issue = answerIssue(
        solution.answer,
        duasvezesTotal(config),
        config.options,
        solution.whys,
      )
      if (issue) return issue
      return solution.agree ? null : 'Falta o engano de “Vale sempre”.'
    },
    cardExpected(config, options) {
      if (config.stage !== 'brinquedo' || !config.lugar || !config.direita) return null
      return numberAt(options, duasvezesTotal(config))
    },
    initialPlay(config) {
      if (config.stage === 'desenho')
        return {
          mechanic: 'duasvezes',
          coisa: 'pratos',
          ini: 6,
          op: 'chegam',
          q: 1,
          achados: [],
        }
      if (config.stage === 'brinquedo') return { mechanic: 'duasvezes', n: config.fila ?? 7 }
      return {
        mechanic: 'duasvezes',
        n: config.fila ?? 9,
        veredito: null,
        answer: null,
        porque: null,
      }
    },
    playIssue(config, play) {
      if (config.stage === 'desenho') {
        const vistos = new Set<string>()
        for (const key of play.achados ?? []) {
          const lido = duasvezesLer(key)
          if (!lido || duasvezesResultado(lido.ini, lido.op, lido.q) !== config.alvo)
            return 'Problema que não dá a resposta pedida.'
          if (vistos.has(lido.numeros)) return 'O mesmo problema duas vezes.'
          vistos.add(lido.numeros)
        }
        return null
      }
      const n = play.n ?? 0
      if (n < (config.lugar ?? 1)) return 'Tirou a criança marcada da fila.'
      if (unknownCard(play.answer, config.options)) return 'Carta desconhecida.'
      if (play.answer != null && n !== duasvezesTotal(config)) return 'Carta antes da fila certa.'
      if (config.stage === 'objeto' && play.veredito == null && n !== config.fila)
        return 'Mexeu na fila antes de responder à placa.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'desenho') return (play.achados?.length ?? 0) > 0
      if (config.stage === 'brinquedo') return play.n !== config.fila
      return play.answer != null || play.veredito != null
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return xnotYet('Escolha uma das cartas, de A até E.', 'Brinquedo.')
      if (config.stage === 'desenho') {
        const achados = play.achados ?? []
        if (achados.length < 2)
          return xnotYet(
            achados.length
              ? 'Agora invente outro jeito, diferente.'
              : `Invente um problema em que a resposta seja ${config.alvo}. Depois, Pronto.`,
            `${achados.length} problema.`,
          )
        const ultimo = duasvezesLer(achados.at(-1) ?? '')
        const lida = ultimo
          ? duasvezesHistoria(ultimo.coisa, ultimo.ini, ultimo.op, ultimo.q, config.alvo)
          : ''
        return xok(
          `${lida} ${solution.explanation}`.trim(),
          `Dois problemas: ${achados.join(' | ')}.`,
        )
      }
      const answer = play.answer ?? null
      if (answer !== null) {
        if (answer === solution.answer)
          return xporqueAvalia(
            config,
            solution,
            play.porque,
            xok(solution.explanation, `Carta ${answer}.`),
          )
        return xnotYet(
          whyOf(solution.whys, answer) ?? 'Conte a fila de novo, com calma.',
          `Carta ${answer}.`,
          [`carta-${answer}`, 'marcada'],
        )
      }
      if (play.veredito === 'certo')
        return xconcordaCom(
          solution,
          solution.agree ?? 'Será? Monte a fila.',
          'Concordou com a placa.',
        )
      if (play.veredito == null)
        return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
      const Q = duasvezesQuem(config)
      return xnotYet(
        `Use mais e menos até ${Q.nome} ser ${Q.nome.slice(0, 1)} ${config.direita}${Q.o} da direita.`,
        `${play.n ?? 0} crianças.`,
      )
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (xescolheuPorque(before, after)) return true
      if (config.stage === 'desenho') {
        const count = after.achados?.length ?? 0
        return count > (before.achados?.length ?? 0) && count >= 2
      }
      if (config.stage === 'brinquedo') return false
      return xconcordou(before, after) || picked(before.answer, after.answer)
    },
  },
)

export const V1_MECHANICS = ['naofalta', 'meucolar', 'menoscubos', 'duasvezes'] as const
export const V1_CONFIGS = [
  naofaltaConfig,
  meucolarConfig,
  menoscubosConfig,
  duasvezesConfig,
] as const
export const V1_PLAYS = [naofaltaPlay, meucolarPlay, menoscubosPlay, duasvezesPlay] as const
export const V1_SOLUTIONS = [
  naofaltaSolution,
  meucolarSolution,
  menoscubosSolution,
  duasvezesSolution,
] as const
export const V1_LOGICA = { naofalta, meucolar, menoscubos, duasvezes } as const
