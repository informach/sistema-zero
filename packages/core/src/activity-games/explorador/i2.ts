import { z } from 'zod'
import { card, cardSolution, type FaiscaCardOption } from '../comum'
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
import {
  EXPLORADOR_ROBO_COMANDOS,
  EXPLORADOR_ROBO_DIRECOES,
  type ExploradorRoboComando,
  exploradorRoboAnda,
  exploradorRoboGira,
} from './m2'

/**
 * Explorador · Intermediário · acampamento 2 (Medir e organizar): jogos I05–I08, com os protótipos
 * do canvas (`I05-Metro`, `I06-Robo`, `I07-Combinacoes`, `I08-Pesquisa`).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * Cada jogo tem as três variantes: o objeto (R1), o desenho (R2) e o brinquedo do cartão (R3, só
 * apoio: quem confere é o cartão A–E). A 1ª etapa de uma rodada de duas etapas (a tabela cheia, as
 * plantas em ordem) o brinquedo confere sozinho com os dados públicos; o avaliador confere a
 * resposta final.
 */

// ── Peças comuns do acampamento ──

const PALAVRAS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito'] as const
/** O número por extenso até oito (para as falas); depois, o algarismo. */
const palavra = (n: number) => PALAVRAS[n] ?? String(n)

const porqueDe = (
  whys: readonly Readonly<{ value: number; text: string }>[] | undefined,
  value: number,
) => whys?.find((item) => item.value === value)?.text

const numeroEm = (options: readonly FaiscaCardOption[], value: number) =>
  options.findIndex((option) => option.kind === 'numero' && option.value === value)

/** O cartão só no brinquedo (R3), com as alternativas que o jogo desenha. */
function cartaoIssue(
  config: Readonly<{ stage: string; card?: Readonly<{ options: readonly FaiscaCardOption[] }> }>,
  kinds: readonly FaiscaCardOption['kind'][],
): [string[], string] | null {
  if ((config.stage === 'brinquedo') !== Boolean(config.card))
    return [
      ['card'],
      'O cartão de desafio vem só no brinquedo (rodada 3), e o brinquedo só com ele.',
    ]
  for (const option of config.card?.options ?? [])
    if (!kinds.includes(option.kind))
      return [['card', 'options'], 'Alternativa que este jogo não desenha.']
  return null
}

/** As cartas de número precisam trazer a resposta. */
const semCarta = (options: readonly number[] | undefined, value: number) =>
  !options?.includes(value)

/** O porquê é das cartas erradas (a certa fala a explicação). */
function whysIssue(
  whys: readonly Readonly<{ value: number; text: string }>[] | undefined,
  certo: number,
): string | null {
  return porqueDe(whys, certo) ? 'O porquê é das cartas erradas.' : null
}

// ── I05 A fita do metro e o troco ──

export const EXPLORADOR_METRO_CORES = ['azul', 'rosa'] as const
/** O metro do objeto: 100 centímetros. */
export const EXPLORADOR_METRO_CM = 100
/** As moedas e notas da reta do dinheiro (em reais). */
export const EXPLORADOR_DINHEIRO = [1, 2, 5, 10] as const

const metroConfig = z
  .strictObject({
    mechanic: z.literal('metro'),
    stage: xstage,
    /** Objeto: as duas fitas de presente soltas (a cor e quantos centímetros medem). */
    fitas: z
      .array(z.strictObject({ cor: z.enum(EXPLORADOR_METRO_CORES), cm: xint(1, 99) }).readonly())
      .length(2)
      .readonly()
      .optional(),
    /** Desenho: o preço e a nota com que pagou; a placa traz o troco que o Dedé deu. */
    troco: z
      .strictObject({ preco: xint(1, 998), pago: xint(2, 999) })
      .readonly()
      .optional(),
    placa: xplaca.optional(),
    /** Brinquedo: uma fita em metros e a outra em centímetros. */
    comparar: z
      .strictObject({ metros: xint(1, 9), centimetros: xint(1, 999) })
      .readonly()
      .optional(),
    /** Objeto: as cartas do que falta até o metro (aparecem com as duas fitas no metro). */
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const metroPlay = z
  .strictObject({
    mechanic: z.literal('metro'),
    /** Objeto: as fitas no metro, na ordem em que entraram (a primeira no zero). */
    postas: z.array(xint(0, 1)).max(2).refine(xunique).readonly(),
    /** Objeto: a carta escolhida. */
    answer: xint(0, 999).nullable(),
    /** Desenho: o que a criança respondeu à placa do Dedé. */
    veredito: xveredito,
    /** Desenho: as moedas e notas postas na reta, a partir do preço. */
    moedas: z.array(xint(1, 10)).max(30).readonly(),
    /** Brinquedo: trocou os metros por centímetros e tocou no pedaço que sobra. */
    trocou: z.boolean(),
    viu: z.boolean(),
  })
  .readonly()
const metroSolution = z
  .strictObject({
    mechanic: z.literal('metro'),
    whys: xwhys,
    /** Desenho: o porquê de “Está certo” (o Dedé errou o troco). */
    porque: xshortText.optional(),
    /** A fala da placa é verdadeira. */
    falaCerta: xfalaCerta,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type MetroConfig = z.infer<typeof metroConfig>

/** Quanto as fitas medem juntas. */
const metroSoma = (config: MetroConfig) =>
  (config.fitas ?? []).reduce((total, fita) => total + fita.cm, 0)
/** Onde a reta do dinheiro chegou (o preço mais as moedas). */
export const exploradorMetroChegou = (preco: number, moedas: readonly number[]) =>
  moedas.reduce((total, value) => total + value, preco)

const metro = defineExplorador(
  { config: metroConfig, play: metroPlay, solution: metroSolution },
  {
    label: 'A fita do metro e o troco',
    guide: {
      skill: 'Metro, centímetro e troco',
      home: 'Brinquem de lojinha com moedas: o troco se conta “subindo” do preço até a nota.',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['numero'])
      if (cartao) return cartao
      if (config.stage === 'objeto') {
        if (!config.fitas || !config.options || config.troco || config.placa || config.comparar)
          return [['fitas'], 'O objeto tem as duas fitas e as cartas.']
        const [a, b] = config.fitas
        if (a?.cor === b?.cor) return [['fitas'], 'Uma fita de cada cor.']
        if (metroSoma(config) >= EXPLORADOR_METRO_CM)
          return [['fitas'], 'As duas juntas não chegam ao metro.']
        if (semCarta(config.options, EXPLORADOR_METRO_CM - metroSoma(config)))
          return [['options'], 'Falta a carta com o que falta até o 100.']
        return null
      }
      if (config.stage === 'desenho') {
        if (!config.troco || !config.placa || config.fitas || config.options || config.comparar)
          return [['troco'], 'O desenho é o troco na reta, com a placa do Dedé.']
        const falta = config.troco.pago - config.troco.preco
        if (falta < 2 || falta > 30) return [['troco'], 'O troco cabe na reta: de 2 a 30 reais.']
        return null
      }
      if (!config.comparar || config.fitas || config.troco || config.options)
        return [['comparar'], 'O brinquedo compara as fitas em metros e centímetros.']
      const metros = config.comparar.metros * 100
      if (config.comparar.centimetros <= metros || config.comparar.centimetros >= metros + 100)
        return [['comparar'], 'A fita em centímetros passa um pouco da outra.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage === 'desenho')
        return solution.porque ? null : 'O conferir precisa do porquê de “Está certo”.'
      if (solution.porque) return 'Só o conferir tem o porquê de “Está certo”.'
      return config.fitas ? whysIssue(solution.whys, EXPLORADOR_METRO_CM - metroSoma(config)) : null
    },
    cardExpected(config, options) {
      const comparar = config.comparar
      return comparar ? numeroEm(options, comparar.centimetros - comparar.metros * 100) : null
    },
    initialPlay: () => ({
      mechanic: 'metro',
      postas: [],
      answer: null,
      veredito: null,
      moedas: [],
      trocou: false,
      viu: false,
    }),
    playIssue(config, play) {
      if (play.answer !== null && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      if (play.answer !== null && play.postas.length < 2) return 'As cartas vêm com as duas fitas.'
      if (play.postas.length && !config.fitas) return 'Só o objeto tem fitas.'
      if (play.moedas.some((value) => !(EXPLORADOR_DINHEIRO as readonly number[]).includes(value)))
        return 'Moeda desconhecida.'
      if ((play.moedas.length || play.veredito) && !config.troco) return 'Só o desenho tem a reta.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.answer !== null
        : config.stage === 'desenho'
          ? play.veredito !== null || play.moedas.length > 0
          : false,
    evaluate(config, solution, play) {
      const troco = config.troco
      if (troco) {
        const chegou = exploradorMetroChegou(troco.preco, play.moedas)
        const resumo = `Chegou ao ${chegou}.`
        if (chegou === troco.pago) return xok(solution.explanation, resumo)
        if (chegou > troco.pago)
          return xnotYet(`Passou do ${troco.pago}: tire a última.`, resumo, [
            'passou',
            `moeda-${play.moedas.length - 1}`,
          ])
        if (play.veredito === 'certo' && !play.moedas.length)
          return xconcordaCom(
            solution,
            solution.porque ?? 'Confira na reta.',
            'Disse que está certo.',
            ['reta'],
          )
        if (play.veredito === null)
          return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
        return xnotYet(`Ainda está no ${chegou}. Continue até o ${troco.pago}.`, resumo)
      }
      if (!config.fitas) return xnotYet('Escolha uma das cartas.', 'Sem carta.')
      if (play.postas.length < 2)
        return xnotYet('Primeiro ponha as duas fitas no metro.', `${play.postas.length} fitas.`)
      const n = play.answer
      if (n === null) return xnotYet('Escolha nas cartas: quanto falta até o 100?', 'Sem carta.')
      const soma = metroSoma(config)
      if (n === EXPLORADOR_METRO_CM - soma) return xok(solution.explanation, `Carta ${n}.`)
      const dezena = Math.ceil(soma / 10) * 10
      const marks = n === soma ? ['falta'] : n === dezena - soma ? ['pulos', 'fim'] : ['pulos']
      return xnotYet(porqueDe(solution.whys, n) ?? `Conte do ${soma} até o 100.`, `Carta ${n}.`, [
        ...marks,
        `carta-${n}`,
      ])
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      const troco = config.troco
      if (!troco) return after.answer !== null && after.answer !== before.answer
      if (xconcordou(before, after)) return true
      const antes = exploradorMetroChegou(troco.preco, before.moedas)
      const agora = exploradorMetroChegou(troco.preco, after.moedas)
      return agora > antes && agora >= troco.pago
    },
  },
)

// ── I06 O robô e as voltas ──

const voltasCasa = z.tuple([xint(0, 7), xint(0, 7)]).readonly()
/** Quantos cartões cabem no programa da Debinha. */
export const EXPLORADOR_VOLTAS_MAX = 8
/** Até quantos passos a seta do brinquedo gira. */
export const EXPLORADOR_VOLTAS_PASSOS = 16

const voltasConfig = z
  .strictObject({
    mechanic: z.literal('voltas'),
    stage: xstage,
    /** Objeto e desenho: a malha quadrada (lado × lado), o robô e o alvo. */
    lado: xint(3, 7).optional(),
    robot: z
      .strictObject({ at: voltasCasa, facing: z.enum(EXPLORADOR_ROBO_DIRECOES) })
      .readonly()
      .optional(),
    /** A biblioteca (objeto) ou a bandeira (desenho). */
    goal: voltasCasa.optional(),
    /** Objeto: o programa da Debinha, com um cartão trocado (a criança conserta). */
    program: z
      .array(z.enum(EXPLORADOR_ROBO_COMANDOS))
      .min(2)
      .max(EXPLORADOR_VOLTAS_MAX)
      .readonly()
      .optional(),
    /** Desenho: o que se repete (a criança escolhe nas cartas quantas vezes). */
    repeat: z.array(z.enum(EXPLORADOR_ROBO_COMANDOS)).min(1).max(6).readonly().optional(),
    options: xoptions.optional(),
    /** Brinquedo: a seta gira um quarto de volta para a direita a cada passo. */
    seta: z
      .strictObject({
        from: z.enum(EXPLORADOR_ROBO_DIRECOES),
        passos: xint(1, EXPLORADOR_VOLTAS_PASSOS),
      })
      .readonly()
      .optional(),
    card: card.optional(),
  })
  .readonly()
const voltasPlay = z
  .strictObject({
    mechanic: z.literal('voltas'),
    /** Objeto: o programa como está (tocar num cartão troca Frente → Direita → Esquerda). */
    program: z.array(z.enum(EXPLORADOR_ROBO_COMANDOS)).max(EXPLORADOR_VOLTAS_MAX).readonly(),
    /** Desenho: quantas vezes repetir (a carta). */
    answer: xint(0, 999).nullable(),
    /** Brinquedo: quantos passos a seta já deu. */
    passos: xint(0, EXPLORADOR_VOLTAS_PASSOS),
  })
  .readonly()
const voltasSolution = z
  .strictObject({
    mechanic: z.literal('voltas'),
    /** Desenho: quantas repetições levam à bandeira. */
    answer: xint(1, 12).optional(),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type VoltasConfig = z.infer<typeof voltasConfig>

/** O programa da repetição: o corpo `vezes` vezes. */
export const exploradorVoltasRepete = (corpo: readonly ExploradorRoboComando[], vezes: number) =>
  Array.from({ length: vezes }, () => corpo).flat()

const mesma = (a: readonly number[] | undefined, b: readonly number[] | undefined) =>
  Boolean(a && b && a[0] === b[0] && a[1] === b[1])

/** Onde o programa deixa o robô: a casa, ou o comando em que bateu. */
function voltasFim(config: VoltasConfig, program: readonly ExploradorRoboComando[]) {
  const lado = config.lado ?? 5
  const robot = config.robot ?? { at: [0, 0] as const, facing: 'cima' as const }
  const passos = exploradorRoboAnda({ columns: lado, rows: lado }, robot, program)
  const bump = passos.findIndex((passo) => passo.bump)
  const fim = passos.at(-1)
  return { bump, at: fim ? ([fim.x, fim.y] as const) : robot.at }
}
const chega = (config: VoltasConfig, program: readonly ExploradorRoboComando[]) => {
  const fim = voltasFim(config, program)
  return fim.bump < 0 && mesma(fim.at, config.goal)
}
const dentroDe = (config: VoltasConfig, [x, y]: readonly [number, number]) =>
  x < (config.lado ?? 0) && y < (config.lado ?? 0)
/** As cartas que levam o robô à bandeira (o certo é uma, e só uma). */
const voltasCertas = (config: VoltasConfig) =>
  (config.options ?? []).filter((n) =>
    chega(config, exploradorVoltasRepete(config.repeat ?? [], n)),
  )

const voltas = defineExplorador(
  { config: voltasConfig, play: voltasPlay, solution: voltasSolution },
  {
    label: 'O robô e as voltas',
    guide: {
      skill: 'Direção de quem anda e giros repetidos',
      home: 'A criança desenha comandos para o robô e segue o roteiro. Pode trocar uma seta, testar o efeito e corrigir o programa.',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['seta'])
      if (cartao) return cartao
      if (config.stage === 'brinquedo') {
        if (!config.seta || config.lado || config.program || config.repeat)
          return [['seta'], 'O brinquedo do cartão é só a seta que gira.']
        return null
      }
      if (!config.lado || !config.robot || !config.goal || config.seta)
        return [['lado'], 'O robô precisa da malha, de onde começa e do alvo.']
      if (!dentroDe(config, config.robot.at) || !dentroDe(config, config.goal))
        return [['goal'], 'O robô e o alvo ficam dentro da malha.']
      if (mesma(config.robot.at, config.goal)) return [['goal'], 'O alvo fica longe do robô.']
      if (config.stage === 'objeto') {
        const program = config.program
        if (!program || config.repeat || config.options)
          return [['program'], 'No objeto, a criança conserta o programa da Debinha.']
        if (chega(config, program)) return [['program'], 'O programa da Debinha tem um erro.']
        const conserta = program.some((_, index) =>
          EXPLORADOR_ROBO_COMANDOS.some((command) =>
            chega(
              config,
              program.map((item, other) => (other === index ? command : item)),
            ),
          ),
        )
        if (!conserta) return [['program'], 'Trocar um cartão leva o robô ao alvo.']
        return null
      }
      if (!config.repeat || !config.options || config.program)
        return [['repeat'], 'No desenho, a criança escolhe quantas vezes repetir.']
      if (voltasCertas(config).length !== 1)
        return [['options'], 'Uma carta, e só uma, leva o robô à bandeira.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage !== 'desenho')
        return solution.answer === undefined ? null : 'Só o desenho tem a carta certa.'
      if (solution.answer === undefined || solution.answer !== voltasCertas(config)[0])
        return 'A carta certa é a que leva o robô à bandeira.'
      return whysIssue(solution.whys, solution.answer)
    },
    cardExpected(config, options) {
      if (!config.seta) return null
      const fim = exploradorRoboGira(config.seta.from, config.seta.passos)
      return options.findIndex((option) => option.kind === 'seta' && option.arrow === fim)
    },
    initialPlay: (config) => ({
      mechanic: 'voltas',
      program: config.program ?? [],
      answer: null,
      passos: 0,
    }),
    playIssue(config, play) {
      if (play.program.length !== (config.program?.length ?? 0))
        return 'Os cartões do programa só trocam, não somem.'
      if (play.answer !== null && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.program.some((command, index) => command !== config.program?.[index])
        : config.stage === 'desenho'
          ? play.answer !== null
          : false,
    evaluate(config, solution, play) {
      if (config.stage === 'desenho') {
        const n = play.answer
        if (n === null) return xnotYet('Escolha nas cartas quantas vezes repetir.', 'Sem carta.')
        if (n === solution.answer) return xok(solution.explanation, `Repete ${n}.`)
        const fim = voltasFim(config, exploradorVoltasRepete(config.repeat ?? [], n))
        const marks =
          fim.bump >= 0 ? ['parede'] : n < (solution.answer ?? 0) ? ['alvo'] : ['passou']
        return xnotYet(porqueDe(solution.whys, n) ?? 'Conte os degraus.', `Repete ${n}.`, [
          ...marks,
          `carta-${n}`,
        ])
      }
      if (config.stage !== 'objeto') return xnotYet('Escolha uma das cartas.', 'Sem carta.')
      const program = play.program
      const resumo = `Programa de ${program.length} cartões.`
      const fim = voltasFim(config, program)
      if (fim.bump < 0 && mesma(fim.at, config.goal)) return xok(solution.explanation, resumo)
      if (fim.bump >= 0) {
        const vira = program.slice(0, fim.bump).filter((command) => command !== 'frente')
        return xnotYet(
          vira.at(-1) === 'esquerda'
            ? 'Bateu na parede: ele virou para a esquerda dele.'
            : 'Bateu na parede. Siga o robô com o dedo.',
          resumo,
          ['parede', `comando-${fim.bump}`],
        )
      }
      return xnotYet('Parou longe. Mude só o cartão que está trocado.', resumo, ['alvo'])
    },
    hasCheckButton: () => false,
    // O objeto confere no Andar (botão que decide); o desenho, na carta (o robô anda e confere).
    decides: (config, before, after) =>
      config.stage === 'desenho' && after.answer !== null && after.answer !== before.answer,
  },
)

// ── I07 Todas as combinações ──

export const EXPLORADOR_PAES = ['frances', 'forma'] as const
export const EXPLORADOR_RECHEIOS = ['queijo', 'presunto', 'ovo'] as const
export const EXPLORADOR_SUCOS = ['laranja', 'uva'] as const
export const EXPLORADOR_ADESIVOS = ['estrela', 'coracao', 'lua', 'bola', 'losango'] as const
export const EXPLORADOR_MOLDURAS = ['redonda', 'quadrada', 'triangular'] as const

const lista = <T extends readonly [string, ...string[]]>(itens: T, max: number) =>
  z.array(z.enum(itens)).min(1).max(max).refine(xunique).readonly()

const combinarConfig = z
  .strictObject({
    mechanic: z.literal('combinar'),
    stage: xstage,
    /** Objeto: as cartas de algarismo (números de dois algarismos com cartas diferentes). */
    digits: z.array(xint(1, 9)).min(2).max(4).refine(xunique).readonly().optional(),
    /** Desenho: a árvore dos lanches (pão → recheio → suco). */
    arvore: z
      .strictObject({
        paes: lista(EXPLORADOR_PAES, 2),
        recheios: lista(EXPLORADOR_RECHEIOS, 3),
        sucos: lista(EXPLORADOR_SUCOS, 2),
      })
      .readonly()
      .optional(),
    /** Brinquedo: a tabela adesivos × molduras, com a casa proibida [adesivo, moldura]. */
    quadros: z
      .strictObject({
        adesivos: lista(EXPLORADOR_ADESIVOS, 5),
        molduras: lista(EXPLORADOR_MOLDURAS, 3),
        proibida: z.tuple([xint(0, 4), xint(0, 2)]).readonly(),
      })
      .readonly()
      .optional(),
    /** Desenho: as cartas do total. */
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const combinarPlay = z
  .strictObject({
    mechanic: z.literal('combinar'),
    /** Objeto: os números guardados no álbum (“14”); brinquedo: as casas acesas (“1-2”). */
    achados: xachados,
    /** Desenho: os galhos abertos (“p0” é um pão; “p0-2”, o recheio 2 do pão 0). */
    abertos: xachados,
    answer: xint(0, 999).nullable(),
  })
  .readonly()
const combinarSolution = z
  .strictObject({
    mechanic: z.literal('combinar'),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CombinarConfig = z.infer<typeof combinarConfig>

/** Quantos números de dois algarismos diferentes saem das cartas. */
const combinarTodos = (config: CombinarConfig) => {
  const n = config.digits?.length ?? 0
  return n * (n - 1)
}
const lanches = (config: CombinarConfig) =>
  (config.arvore?.paes.length ?? 0) *
  (config.arvore?.recheios.length ?? 0) *
  (config.arvore?.sucos.length ?? 0)
/** Um número do álbum vale se tem duas cartas diferentes do jogo. */
const numeroValido = (config: CombinarConfig, key: string) => {
  const digits = config.digits ?? []
  return (
    /^\d\d$/.test(key) &&
    key[0] !== key[1] &&
    digits.includes(Number(key[0])) &&
    digits.includes(Number(key[1]))
  )
}
/** Os galhos que podem abrir na árvore. */
const galhoValido = (config: CombinarConfig, key: string) => {
  const m = /^p(\d)(?:-(\d))?$/.exec(key)
  if (!m) return false
  return (
    Number(m[1]) < (config.arvore?.paes.length ?? 0) &&
    (m[2] === undefined || Number(m[2]) < (config.arvore?.recheios.length ?? 0))
  )
}
/** Os galhos todos abertos (o que a árvore completa mostra). */
export function exploradorCombinarArvore(paes: number, recheios: number): string[] {
  return Array.from({ length: paes }, (_, p) => [
    `p${p}`,
    ...Array.from({ length: recheios }, (__, r) => `p${p}-${r}`),
  ]).flat()
}

const combinar = defineExplorador(
  { config: combinarConfig, play: combinarPlay, solution: combinarSolution },
  {
    label: 'Todas as combinações',
    guide: {
      skill: 'Contar sem esquecer e sem repetir',
      home: 'Montem lanches de mentira com 2 pães e 3 recheios e desenhem a árvore.',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['numero'])
      if (cartao) return cartao
      if (config.stage === 'objeto') {
        if (!config.digits || config.arvore || config.quadros || config.options)
          return [['digits'], 'O objeto tem só as cartas de algarismo (o álbum confere sozinho).']
        return null
      }
      if (config.stage === 'desenho') {
        if (!config.arvore || !config.options || config.digits || config.quadros)
          return [['arvore'], 'O desenho é a árvore dos lanches, com as cartas.']
        if (semCarta(config.options, lanches(config)))
          return [['options'], 'Falta a carta com o total de lanches.']
        return null
      }
      const quadros = config.quadros
      if (!quadros || config.digits || config.arvore || config.options)
        return [['quadros'], 'O brinquedo é a tabela dos quadros.']
      if (
        quadros.proibida[0] >= quadros.adesivos.length ||
        quadros.proibida[1] >= quadros.molduras.length
      )
        return [['quadros', 'proibida'], 'A casa proibida fica na tabela.']
      return null
    },
    solutionIssue: (config, solution) =>
      config.arvore ? whysIssue(solution.whys, lanches(config)) : null,
    cardExpected(config, options) {
      const quadros = config.quadros
      return quadros
        ? numeroEm(options, quadros.adesivos.length * quadros.molduras.length - 1)
        : null
    },
    initialPlay: () => ({ mechanic: 'combinar', achados: [], abertos: [], answer: null }),
    playIssue(config, play) {
      if (config.stage === 'objeto' && play.achados.some((key) => !numeroValido(config, key)))
        return 'Número que as cartas não formam.'
      if (play.abertos.some((key) => !galhoValido(config, key))) return 'Galho desconhecido.'
      if (play.answer !== null && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.achados.length > 0
        : config.stage === 'desenho'
          ? play.answer !== null
          : false,
    evaluate(config, solution, play) {
      if (config.stage === 'objeto') {
        const todos = combinarTodos(config)
        const tem = play.achados.filter((key) => numeroValido(config, key))
        if (tem.length >= todos) return xok(solution.explanation, `${tem.length} números.`)
        const digits = config.digits ?? []
        const faltam = digits
          .filter((d) => tem.filter((key) => Number(key[0]) === d).length < digits.length - 1)
          .map((d) => `falta-${d}`)
        return xnotYet(
          `Ainda falta. Para cada carta na frente, há ${palavra(digits.length - 1)} números.`,
          `${tem.length} números.`,
          faltam,
        )
      }
      if (config.stage !== 'desenho') return xnotYet('Escolha uma das cartas.', 'Sem carta.')
      const n = play.answer
      if (n === null)
        return xnotYet('Escolha nas cartas: quantos lanches diferentes?', 'Sem carta.')
      if (n === lanches(config)) return xok(solution.explanation, `Carta ${n}.`)
      const semSuco =
        n === (config.arvore?.paes.length ?? 0) * (config.arvore?.recheios.length ?? 0)
      return xnotYet(
        porqueDe(solution.whys, n) ?? 'Complete a árvore e conte as folhas.',
        `Carta ${n}.`,
        [...(semSuco ? ['sucos', 'fechados'] : ['fechados']), `carta-${n}`],
      )
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'objeto')
        return (
          after.achados.length > before.achados.length &&
          after.achados.length >= combinarTodos(config)
        )
      return after.answer !== null && after.answer !== before.answer
    },
  },
)

// ── I08 A pesquisa da escola ──

export const EXPLORADOR_PESQUISA_FRUTAS = ['maca', 'banana', 'uva'] as const
export const EXPLORADOR_PESQUISA_BRINQUEDOS = ['bola', 'pipa', 'jogo'] as const
const linhaDaTurma = z.array(xint(0, 99).nullable()).length(3).readonly()

const pesquisaConfig = z
  .strictObject({
    mechanic: z.literal('pesquisa'),
    stage: xstage,
    /** Objeto: as fichas, uma de cada vez: [turma (0 = A, 1 = B), fruta (índice)]. */
    fichas: z
      .array(z.tuple([xint(0, 1), xint(0, 2)]).readonly())
      .min(2)
      .max(20)
      .readonly()
      .optional(),
    /** Objeto: a pergunta depois da tabela: quantos votos a fruta [0] teve a mais que a [1]. */
    compara: z
      .tuple([xint(0, 2), xint(0, 2)])
      .readonly()
      .optional(),
    /** Desenho: as alturas das plantas (em cm), na ordem em que aparecem soltas. */
    plantas: z.array(xint(1, 30)).length(3).refine(xunique).readonly().optional(),
    /** Brinquedo: a turma toda e a tabela meninas/meninos × bola, pipa, jogo (uma casa vazia). */
    turma: z
      .strictObject({ total: xint(2, 99), meninas: linhaDaTurma, meninos: linhaDaTurma })
      .readonly()
      .optional(),
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const pesquisaPlay = z
  .strictObject({
    mechanic: z.literal('pesquisa'),
    /** Objeto: a casa de cada ficha posta (turma × 3 + fruta), na ordem das fichas. */
    lugares: z.array(xint(0, 5)).max(20).readonly(),
    /** Desenho: a planta em cada lugar (1º, 2º, 3º), ou `null`. */
    lugar: z.array(xint(0, 2).nullable()).max(3).readonly(),
    /** Desenho: conferiu que as plantas estão em ordem (a 1ª etapa, que o brinquedo confere). */
    ordem: z.boolean(),
    answer: xint(0, 999).nullable(),
    /** Brinquedo: as casas que já saltaram na reta (“0-1”) e o pedaço que falta, tocado. */
    saltos: xachados,
    viu: z.boolean(),
  })
  .readonly()
const pesquisaSolution = z
  .strictObject({
    mechanic: z.literal('pesquisa'),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type PesquisaConfig = z.infer<typeof pesquisaConfig>

/** Os votos de cada casa da tabela (turma × fruta). */
export function exploradorPesquisaTabela(fichas: readonly (readonly [number, number])[]) {
  const tabela = [
    [0, 0, 0],
    [0, 0, 0],
  ]
  for (const [turma, fruta] of fichas) {
    const linha = tabela[turma]
    if (linha) linha[fruta] = (linha[fruta] ?? 0) + 1
  }
  return tabela
}
const pesquisaCerto = (config: PesquisaConfig): number | null => {
  if (config.fichas && config.compara) {
    const [a, b] = exploradorPesquisaTabela(config.fichas)
    const total = (fruta: number) => (a?.[fruta] ?? 0) + (b?.[fruta] ?? 0)
    return total(config.compara[0]) - total(config.compara[1])
  }
  if (config.plantas) return [...config.plantas].sort((x, y) => x - y)[1] ?? null
  return null
}
/** O que falta das casas que aparecem até a turma toda. */
export function exploradorPesquisaFalta(
  turma: Readonly<{
    total: number
    meninas: readonly (number | null)[]
    meninos: readonly (number | null)[]
  }>,
) {
  const soma = [...turma.meninas, ...turma.meninos].reduce<number>((t, v) => t + (v ?? 0), 0)
  return turma.total - soma
}
/** As plantas estão nos três lugares, da menor para a maior? */
export function exploradorPesquisaEmOrdem(
  plantas: readonly number[],
  lugar: readonly (number | null)[],
) {
  const alturas = lugar.map((b) => (b === null ? null : (plantas[b] ?? null)))
  return (
    alturas.length === 3 &&
    alturas.every(
      (h, k) => h !== null && (k === 0 || (alturas[k - 1] ?? Number.POSITIVE_INFINITY) < h),
    )
  )
}

const pesquisa = defineExplorador(
  { config: pesquisaConfig, play: pesquisaPlay, solution: pesquisaSolution },
  {
    label: 'A pesquisa da escola',
    guide: {
      skill: 'Tabela de dupla entrada e o valor do meio',
      home: 'A criança pode criar uma pesquisa fictícia sobre frutas e organizar os votos de adultos e crianças numa tabela de duas entradas.',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['numero'])
      if (cartao) return cartao
      const certo = pesquisaCerto(config)
      if (config.stage === 'objeto') {
        if (!config.fichas || !config.compara || !config.options || config.plantas || config.turma)
          return [['fichas'], 'O objeto tem as fichas, a pergunta e as cartas.']
        if (certo === null || certo <= 0)
          return [['compara'], 'A primeira fruta da pergunta tem mais votos.']
        if (semCarta(config.options, certo)) return [['options'], 'Falta a carta com a resposta.']
        return null
      }
      if (config.stage === 'desenho') {
        if (!config.plantas || !config.options || config.fichas || config.turma)
          return [['plantas'], 'O desenho tem as três plantas e as cartas.']
        if (exploradorPesquisaEmOrdem(config.plantas, [0, 1, 2]))
          return [['plantas'], 'As plantas começam fora de ordem.']
        if (certo === null || semCarta(config.options, certo))
          return [['options'], 'Falta a carta com a do meio.']
        return null
      }
      const turma = config.turma
      if (!turma || config.fichas || config.plantas || config.options)
        return [['turma'], 'O brinquedo é a tabela da turma com a reta.']
      if ([...turma.meninas, ...turma.meninos].filter((value) => value === null).length !== 1)
        return [['turma'], 'Uma casa, e só uma, fica vazia.']
      if (exploradorPesquisaFalta(turma) <= 0)
        return [['turma', 'total'], 'As casas que aparecem não chegam à turma toda.']
      return null
    },
    solutionIssue(config, solution) {
      const certo = pesquisaCerto(config)
      return certo === null ? null : whysIssue(solution.whys, certo)
    },
    cardExpected: (config, options) =>
      config.turma ? numeroEm(options, exploradorPesquisaFalta(config.turma)) : null,
    initialPlay: (config) => ({
      mechanic: 'pesquisa',
      lugares: [],
      lugar: config.plantas ? [null, null, null] : [],
      ordem: false,
      answer: null,
      saltos: [],
      viu: false,
    }),
    playIssue(config, play) {
      const fichas = config.fichas ?? []
      if (play.lugares.length > fichas.length) return 'Fichas demais.'
      if (
        play.lugares.some((casa, index) => {
          const ficha = fichas[index]
          return !ficha || casa !== ficha[0] * 3 + ficha[1]
        })
      )
        return 'Ficha na casa errada.'
      if (play.lugar.length !== (config.plantas ? 3 : 0)) return 'Um lugar para cada planta.'
      if (!xunique(play.lugar.filter((b) => b !== null))) return 'A mesma planta em dois lugares.'
      if (play.answer !== null && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'brinquedo'
        ? false
        : config.stage === 'desenho'
          ? play.answer !== null || play.lugar.some((b) => b !== null)
          : play.answer !== null,
    evaluate(config, solution, play) {
      const certo = pesquisaCerto(config)
      if (config.stage === 'brinquedo' || certo === null)
        return xnotYet('Escolha uma das cartas.', 'Sem carta.')
      if (config.stage === 'objeto') {
        const faltam = (config.fichas?.length ?? 0) - play.lugares.length
        if (faltam > 0)
          return xnotYet('Primeiro ponha todas as fichas na tabela.', `Faltam ${faltam} fichas.`)
      } else {
        if (play.lugar.some((b) => b === null))
          return xnotYet('Ponha as três plantas nos lugares.', 'Plantas fora dos lugares.')
        if (!exploradorPesquisaEmOrdem(config.plantas ?? [], play.lugar))
          return xnotYet('Ainda não está em ordem: a menor vem primeiro.', 'Fora de ordem.', [
            'ordem',
          ])
      }
      const n = play.answer
      if (n === null)
        return xnotYet(
          config.stage === 'objeto'
            ? 'Some cada coluna e escolha nas cartas.'
            : 'Quanto mede a do meio? Escolha nas cartas.',
          'Sem carta.',
        )
      if (n === certo) return xok(solution.explanation, `Carta ${n}.`)
      return xnotYet(
        porqueDe(solution.whys, n) ??
          (config.stage === 'objeto' ? 'Some cada coluna antes de comparar.' : 'Olhe a do meio.'),
        `Carta ${n}.`,
        [config.stage === 'objeto' ? 'totais' : 'meio', `carta-${n}`],
      )
    },
    hasCheckButton: () => false,
    decides: (config, before, after) =>
      config.stage !== 'brinquedo' && after.answer !== null && after.answer !== before.answer,
  },
)

export const I2_MECHANICS = ['metro', 'voltas', 'combinar', 'pesquisa'] as const
export const I2_CONFIGS = [metroConfig, voltasConfig, combinarConfig, pesquisaConfig] as const
export const I2_PLAYS = [metroPlay, voltasPlay, combinarPlay, pesquisaPlay] as const
export const I2_SOLUTIONS = [
  metroSolution,
  voltasSolution,
  combinarSolution,
  pesquisaSolution,
] as const
export const I2_LOGICA = { metro, voltas, combinar, pesquisa } as const
