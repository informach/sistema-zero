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
 * Explorador · acampamento 2: jogos E05–E08 (fitas e régua, robô, álbum e sorvetes, gráfico e tabela).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`.
 *
 * Cada jogo tem as três variantes do protótipo: o objeto (R1), o desenho (R2) e o brinquedo do
 * cartão (R3, só apoio: quem confere é o cartão A–E).
 */

// ── Peças comuns do acampamento ──

const PALAVRAS = [
  'zero',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
  'onze',
  'doze',
] as const
/** O número por extenso até doze (para as falas); depois, o algarismo. */
const palavra = (n: number) => PALAVRAS[n] ?? String(n)
/** No feminino (“duas figurinhas”, “uma foto”). */
const palavraF = (n: number) => (n === 1 ? 'uma' : n === 2 ? 'duas' : palavra(n))
const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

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

// ── E05 A fita e a régua ──

export const EXPLORADOR_FITA_CORES = ['rosa', 'azul'] as const
const fita = z
  .strictObject({
    color: z.enum(EXPLORADOR_FITA_CORES),
    /** O comprimento em clipes. */
    length: xint(2, 10),
    /** Onde a fita começa, em clipes a partir da parede (0 = encostada). */
    start: xint(0, 8),
  })
  .readonly()
/** As fitas cabem na mesa de 12 clipes a partir da parede. */
export const EXPLORADOR_FITA_MESA = 12
const fitasConfig = z
  .strictObject({
    mechanic: z.literal('fitas'),
    stage: xstage,
    /** Objeto: as duas fitas soltas na mesa (a criança encosta na parede e mede com clipes). */
    ribbons: z.array(fita).length(2).readonly().optional(),
    /** Desenho e brinquedo: a régua de 0 a `size` cm e o objeto em cima dela, de `from` a `to`. */
    ruler: z
      .strictObject({
        size: xint(6, 12),
        object: z.enum(['fita', 'lapis']),
        from: xint(0, 11),
        to: xint(1, 12),
      })
      .readonly()
      .optional(),
    /** As cartas da medida (no brinquedo do cartão, só apoio). */
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const fitasPlay = z
  .strictObject({
    mechanic: z.literal('fitas'),
    /** Onde começa cada fita (objeto) ou o objeto na régua (desenho e brinquedo). */
    at: z.array(xint(0, 12)).min(1).max(2).readonly(),
    /** Mediu com clipes (objeto). */
    clips: z.boolean(),
    /** A fita escolhida (objeto). */
    pick: xint(0, 1).nullable(),
    /** A carta escolhida (desenho e brinquedo). */
    answer: xint(0, 999).nullable(),
  })
  .readonly()
const fitasSolution = z
  .strictObject({
    mechanic: z.literal('fitas'),
    /** Objeto: a fita mais comprida (0 ou 1). Régua: a medida, em cm. */
    answer: xint(0, 999),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type FitasConfig = z.infer<typeof fitasConfig>

/** A fita mais comprida, ou o tamanho do objeto na régua. */
function fitasCerto(config: FitasConfig): number | null {
  const [a, b] = config.ribbons ?? []
  if (a && b) return a.length === b.length ? null : a.length > b.length ? 0 : 1
  return config.ruler ? config.ruler.to - config.ruler.from : null
}

const fitas = defineExplorador(
  { config: fitasConfig, play: fitasPlay, solution: fitasSolution },
  {
    label: 'A fita e a régua',
    guide: {
      skill: 'Medir do mesmo começo',
      home: 'Para comparar, as duas coisas começam do mesmo lugar. Meçam objetos com uma régua começando do 2 e contem os espaços.',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['numero'])
      if (cartao) return cartao
      if (config.stage === 'objeto') {
        if (!config.ribbons || config.ruler || config.options)
          return [['ribbons'], 'O objeto tem só as duas fitas, sem régua nem cartas.']
        const [a, b] = config.ribbons
        if (a?.color === b?.color) return [['ribbons'], 'Uma fita de cada cor.']
        if (a?.length === b?.length) return [['ribbons'], 'Uma fita precisa ser mais comprida.']
        if (config.ribbons.some((item) => item.start + item.length > EXPLORADOR_FITA_MESA))
          return [['ribbons'], 'A fita precisa caber na mesa.']
        return null
      }
      const ruler = config.ruler
      if (!ruler || config.ribbons || !config.options)
        return [['ruler'], 'A régua precisa do objeto e das cartas.']
      if (ruler.from >= ruler.to || ruler.to > ruler.size)
        return [['ruler'], 'O objeto começa antes de terminar e cabe na régua.']
      if (semCarta(config.options, ruler.to - ruler.from))
        return [['options'], 'Falta a carta com a medida.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.answer !== fitasCerto(config))
        return config.ribbons
          ? 'A certa é a fita mais comprida.'
          : 'A medida é do começo ao fim do objeto.'
      if (porqueDe(solution.whys, solution.answer)) return 'O porquê é das cartas erradas.'
      return null
    },
    cardExpected(config, options) {
      const ruler = config.ruler
      return ruler ? numeroEm(options, ruler.to - ruler.from) : null
    },
    initialPlay: (config) => ({
      mechanic: 'fitas',
      at: config.ribbons ? config.ribbons.map((item) => item.start) : [config.ruler?.from ?? 0],
      clips: false,
      pick: null,
      answer: null,
    }),
    playIssue(config, play) {
      if (config.ribbons) {
        if (play.at.length !== 2) return 'Uma posição para cada fita.'
        if (
          play.at.some(
            (start, index) => start + (config.ribbons?.[index]?.length ?? 0) > EXPLORADOR_FITA_MESA,
          )
        )
          return 'A fita saiu da mesa.'
        return play.answer === null ? null : 'Aqui não tem cartas.'
      }
      const ruler = config.ruler
      if (!ruler || play.at.length !== 1) return 'Uma posição para o objeto.'
      if ((play.at[0] ?? 0) + ruler.to - ruler.from > ruler.size) return 'O objeto saiu da régua.'
      if (play.pick !== null) return 'Aqui não tem fitas para escolher.'
      if (play.answer !== null && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      return null
    },
    answered: (config, play) => (config.ribbons ? play.pick !== null : play.answer !== null),
    evaluate(config, solution, play) {
      const ribbons = config.ribbons
      if (ribbons) {
        if (play.pick === null) return xnotYet('Toque na fita mais comprida.', 'Sem escolha.')
        const escolhida = ribbons[play.pick]
        const certa = ribbons[solution.answer]
        if (!escolhida || !certa) return xnotYet('Toque numa das fitas.', 'Sem escolha.')
        if (play.pick === solution.answer)
          return xok(solution.explanation, `Fita ${escolhida.color}.`)
        const juntas = play.at[0] === play.at[1]
        return xnotYet(
          juntas
            ? `Na parede, a ${certa.color} passa: ${certa.length} clipes contra ${escolhida.length}.`
            : `A ${escolhida.color} só estava mais para a frente. Na parede, a ${certa.color} passa!`,
          `Fita ${escolhida.color}.`,
          ['parede', `fita-${play.pick}`],
        )
      }
      const ruler = config.ruler
      if (!ruler) return xnotYet('Toque na carta com a medida.', 'Sem régua.')
      const n = play.answer
      if (n === null) return xnotYet('Toque na carta com a medida.', 'Sem carta.')
      if (n === solution.answer) return xok(solution.explanation, `Carta ${n}.`)
      const objeto = ruler.object === 'fita' ? 'da fita' : 'do lápis'
      const largura = ruler.to - ruler.from
      // Longe do lugar de antes, “é onde termina” não vale mais: a fala volta para os espaços.
      const mexeu = play.at[0] !== ruler.from && n !== ruler.from + ruler.to && n !== largura + 1
      const porque = mexeu ? undefined : porqueDe(solution.whys, n)
      return xnotYet(
        porque ??
          (mexeu
            ? `Conte os espaços embaixo ${objeto}. Eles mostram a medida.`
            : `Conte os espaços embaixo ${objeto}.`),
        `Carta ${n}.`,
        ['vaos', `carta-${n}`],
      )
    },
    hasCheckButton: () => false,
    decides: (config, before, after) =>
      config.ribbons
        ? after.pick !== null && after.pick !== before.pick
        : after.answer !== null && after.answer !== before.answer,
  },
)

// ── E06 Para onde o robô vai? ──

/** As direções no sentido do relógio (girar para a direita soma 1). */
export const EXPLORADOR_ROBO_DIRECOES = ['cima', 'direita', 'baixo', 'esquerda'] as const
export const EXPLORADOR_ROBO_COMANDOS = ['frente', 'direita', 'esquerda'] as const
export type ExploradorRoboDirecao = (typeof EXPLORADOR_ROBO_DIRECOES)[number]
export type ExploradorRoboComando = (typeof EXPLORADOR_ROBO_COMANDOS)[number]
/** Quantos comandos cabem na fila do programa. */
export const EXPLORADOR_ROBO_MAX = 8
const PASSO: Record<ExploradorRoboDirecao, readonly [number, number]> = {
  cima: [0, -1],
  direita: [1, 0],
  baixo: [0, 1],
  esquerda: [-1, 0],
}

/** A direção depois de girar `turns` quartos de volta para a direita (negativo: esquerda). */
export function exploradorRoboGira(
  facing: ExploradorRoboDirecao,
  turns: number,
): ExploradorRoboDirecao {
  const index = EXPLORADOR_ROBO_DIRECOES.indexOf(facing)
  return EXPLORADOR_ROBO_DIRECOES[(((index + turns) % 4) + 4) % 4] ?? 'cima'
}

export type ExploradorRoboPasso = Readonly<{
  x: number
  y: number
  facing: ExploradorRoboDirecao
  /** Bateu na borda neste comando (o robô fica parado). */
  bump: boolean
}>

/**
 * O robô anda o programa na malha: cada comando vira um passo (onde ele está e para onde olha). Na
 * borda ele bate e para (os passos acabam ali).
 */
export function exploradorRoboAnda(
  grid: Readonly<{ columns: number; rows: number }>,
  start: Readonly<{ at: readonly [number, number]; facing: ExploradorRoboDirecao }>,
  program: readonly ExploradorRoboComando[],
): ExploradorRoboPasso[] {
  let [x, y] = start.at
  let facing = start.facing
  const passos: ExploradorRoboPasso[] = []
  for (const command of program) {
    if (command === 'direita') facing = exploradorRoboGira(facing, 1)
    else if (command === 'esquerda') facing = exploradorRoboGira(facing, -1)
    else {
      const [dx, dy] = PASSO[facing]
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= grid.columns || ny >= grid.rows) {
        passos.push({ x, y, facing, bump: true })
        break
      }
      x = nx
      y = ny
    }
    passos.push({ x, y, facing, bump: false })
  }
  return passos
}

const troca = (command: ExploradorRoboComando): ExploradorRoboComando =>
  command === 'direita' ? 'esquerda' : command === 'esquerda' ? 'direita' : command

const roboCasa = z.tuple([xint(0, 7), xint(0, 7)]).readonly()
const roboConfig = z
  .strictObject({
    mechanic: z.literal('robo'),
    stage: xstage,
    /** Objeto e desenho: a malha do bairro. */
    grid: z
      .strictObject({ columns: xint(3, 7), rows: xint(3, 7) })
      .readonly()
      .optional(),
    /** Objeto e desenho: onde o robô começa e para onde ele olha (`cima` = de costas para nós). */
    robot: z
      .strictObject({ at: roboCasa, facing: z.enum(EXPLORADOR_ROBO_DIRECOES) })
      .readonly()
      .optional(),
    /** Objeto: a padaria, onde o programa precisa parar o robô. */
    goal: roboCasa.optional(),
    /** Desenho: o programa dado e as casas marcadas (A, B, C…), uma delas é onde ele para. */
    program: z
      .array(z.enum(EXPLORADOR_ROBO_COMANDOS))
      .min(1)
      .max(EXPLORADOR_ROBO_MAX)
      .readonly()
      .optional(),
    spots: z.array(roboCasa).min(2).max(4).refine(xunique).readonly().optional(),
    /** Brinquedo: a seta que gira, de onde começa e quantos quartos de volta (para a direita). */
    arrow: z
      .strictObject({ from: z.enum(EXPLORADOR_ROBO_DIRECOES), turns: xint(1, 4) })
      .readonly()
      .optional(),
    card: card.optional(),
  })
  .readonly()
const roboPlay = z
  .strictObject({
    mechanic: z.literal('robo'),
    /** Objeto: o programa montado (a criança aperta Andar para ele rodar e conferir). */
    program: z.array(z.enum(EXPLORADOR_ROBO_COMANDOS)).max(EXPLORADOR_ROBO_MAX).readonly(),
    /** Desenho: a casa tocada (índice em `spots`). */
    spot: xint(0, 3).nullable(),
    /** Brinquedo: quantos quartos de volta a seta já deu. */
    turns: xint(0, 12),
  })
  .readonly()
const roboSolution = z
  .strictObject({
    mechanic: z.literal('robo'),
    /** Desenho: a casa onde o robô para (índice em `spots`). */
    spot: xint(0, 3).optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type RoboConfig = z.infer<typeof roboConfig>

const dentro = (config: RoboConfig, [x, y]: readonly [number, number]) =>
  Boolean(config.grid && x < config.grid.columns && y < config.grid.rows)

/** Onde o programa deixa o robô (ou `null` se bate na borda). */
function roboFim(
  config: RoboConfig,
  program: readonly ExploradorRoboComando[],
): readonly [number, number] | null {
  if (!config.grid || !config.robot) return null
  const passos = exploradorRoboAnda(config.grid, config.robot, program)
  if (passos.some((passo) => passo.bump)) return null
  const fim = passos.at(-1)
  return fim ? [fim.x, fim.y] : config.robot.at
}
const mesmaCasa = (a: readonly number[] | null | undefined, b: readonly number[] | undefined) =>
  Boolean(a && b && a[0] === b[0] && a[1] === b[1])

/** Chega na padaria com a direita e a esquerda trocadas (todas, ou uma de cada vez)? */
function roboTrocado(config: RoboConfig, program: readonly ExploradorRoboComando[]) {
  const chega = (prog: readonly ExploradorRoboComando[]) =>
    mesmaCasa(roboFim(config, prog), config.goal)
  if (chega(program.map(troca))) return true
  return program.some(
    (command, index) =>
      command !== 'frente' &&
      chega(program.map((item, other) => (other === index ? troca(item) : item))),
  )
}

const robo = defineExplorador(
  { config: roboConfig, play: roboPlay, solution: roboSolution },
  {
    label: 'Para onde o robô vai?',
    guide: {
      skill: 'A direita de quem anda',
      home: 'A direita do robô depende de para onde ele olha. A criança pode desenhar comandos para o robô e seguir suas próprias setas.',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['seta'])
      if (cartao) return cartao
      if (config.stage === 'brinquedo') {
        if (!config.arrow || config.grid || config.program)
          return [['arrow'], 'O brinquedo do cartão é só a seta que gira.']
        return null
      }
      if (!config.grid || !config.robot || config.arrow)
        return [['grid'], 'O robô precisa da malha e de onde começa.']
      if (!dentro(config, config.robot.at)) return [['robot'], 'O robô começa dentro da malha.']
      if (config.stage === 'objeto') {
        if (!config.goal || config.program || config.spots)
          return [['goal'], 'No objeto, a criança monta o programa até a padaria.']
        if (!dentro(config, config.goal) || mesmaCasa(config.goal, config.robot.at))
          return [['goal'], 'A padaria fica na malha, longe do robô.']
        return null
      }
      if (!config.program || !config.spots || config.goal)
        return [['program'], 'No desenho, o programa vem pronto e há casas para tocar.']
      if (config.spots.some((spot) => !dentro(config, spot)))
        return [['spots'], 'As casas ficam na malha.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage !== 'desenho')
        return solution.spot === undefined ? null : 'Só o desenho tem casa.'
      const fim = config.program ? roboFim(config, config.program) : null
      if (!fim) return 'O programa dado não pode bater na borda.'
      const certas = (config.spots ?? []).filter((spot) => mesmaCasa(fim, spot))
      if (certas.length !== 1) return 'Uma casa, e só uma, é onde o robô para.'
      if (solution.spot === undefined || !mesmaCasa(fim, config.spots?.[solution.spot]))
        return 'A casa certa é onde o programa para o robô.'
      return null
    },
    cardExpected(config, options) {
      if (!config.arrow) return null
      const fim = exploradorRoboGira(config.arrow.from, config.arrow.turns)
      return options.findIndex((option) => option.kind === 'seta' && option.arrow === fim)
    },
    initialPlay: () => ({ mechanic: 'robo', program: [], spot: null, turns: 0 }),
    playIssue(config, play) {
      if (play.spot !== null && play.spot >= (config.spots?.length ?? 0))
        return 'Casa desconhecida.'
      if (play.program.length && config.stage !== 'objeto') return 'O programa só no objeto.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.program.length > 0
        : config.stage === 'desenho'
          ? play.spot !== null
          : play.turns > 0,
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo') {
        const turns = config.arrow?.turns ?? 0
        if (play.turns === turns) return xok(solution.explanation, `${play.turns} quartos.`)
        return xnotYet(
          play.turns < turns
            ? `Deu ${palavra(play.turns)} de ${palavra(turns)} quartos de volta.`
            : `Passou: deu ${palavra(play.turns)} quartos.`,
          `${play.turns} quartos.`,
        )
      }
      if (config.stage === 'desenho') {
        if (play.spot === null) return xnotYet('Toque na casa onde ele vai parar.', 'Sem casa.')
        const letra = String.fromCharCode(65 + play.spot)
        if (play.spot === solution.spot) return xok(solution.explanation, `Casa ${letra}.`)
        const espelho = roboFim(config, (config.program ?? []).map(troca))
        if (mesmaCasa(espelho, config.spots?.[play.spot]))
          return xnotYet(
            'Ele está de frente para você: a direita dele é a sua esquerda!',
            `Casa ${letra}.`,
            ['maos', `casa-${play.spot}`],
          )
        return xnotYet(
          `Ele vira antes de andar de novo. Siga os ${palavra(config.program?.length ?? 0)} comandos.`,
          `Casa ${letra}.`,
          [`casa-${play.spot}`],
        )
      }
      const program = play.program
      const resumo = `Programa de ${program.length} comandos.`
      if (!program.length || !config.grid || !config.robot)
        return xnotYet('Toque nos comandos para montar o programa.', 'Sem programa.')
      const passos = exploradorRoboAnda(config.grid, config.robot, program)
      const fim = passos.at(-1)
      const batida = passos.findIndex((passo) => passo.bump)
      if (batida < 0 && mesmaCasa(fim ? [fim.x, fim.y] : null, config.goal))
        return xok(solution.explanation, resumo)
      if (roboTrocado(config, program))
        return xnotYet('Direita de quem? A direita do robô! Olhe a mão verde dele.', resumo, [
          'maos',
        ])
      if (batida >= 0)
        return xnotYet(
          `Bateu na borda no comando ${batida + 1}. Olhe para onde o robô está virado.`,
          resumo,
          [`comando-${batida}`],
        )
      if (passos.some((passo) => mesmaCasa([passo.x, passo.y], config.goal)))
        return xnotYet('Passou pela padaria, mas não parou nela.', resumo)
      return xnotYet('Parou longe da padaria. Veja onde ele virou.', resumo)
    },
    hasCheckButton: () => false,
    // O objeto confere no Andar (botão que decide); o desenho, na casa tocada.
    decides: (config, before, after) =>
      config.stage === 'desenho' && after.spot !== null && after.spot !== before.spot,
  },
)

// ── E07 Sem esquecer, sem repetir ──

export const EXPLORADOR_BICHOS = ['gato', 'cachorro', 'coelho', 'urso'] as const
export const EXPLORADOR_CHAPEUS = ['vermelho', 'azul', 'amarelo'] as const
export const EXPLORADOR_SABORES = ['morango', 'chocolate', 'limao'] as const
export const EXPLORADOR_CASQUINHAS = ['simples', 'chocolate'] as const
const albumCasa = z.tuple([xint(0, 3), xint(0, 2)]).readonly()
const albumConfig = z
  .strictObject({
    mechanic: z.literal('album'),
    stage: xstage,
    /** Objeto e brinquedo: os bichos (linhas da tabela) e os chapéus (colunas) das fotos. */
    animals: z.array(z.enum(EXPLORADOR_BICHOS)).min(1).max(4).refine(xunique).readonly().optional(),
    hats: z.array(z.enum(EXPLORADOR_CHAPEUS)).min(1).max(3).refine(xunique).readonly().optional(),
    /** Desenho: os sabores (linhas), as casquinhas (colunas) e as casas proibidas [linha, coluna]. */
    flavors: z
      .array(z.enum(EXPLORADOR_SABORES))
      .min(2)
      .max(3)
      .refine(xunique)
      .readonly()
      .optional(),
    cones: z
      .array(z.enum(EXPLORADOR_CASQUINHAS))
      .min(2)
      .max(2)
      .refine(xunique)
      .readonly()
      .optional(),
    forbidden: z.array(albumCasa).min(1).max(2).refine(xunique).readonly().optional(),
    /** As cartas do total (no brinquedo do cartão, aparecem com a tabela cheia). */
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const albumPlay = z
  .strictObject({
    mechanic: z.literal('album'),
    /** As fotos [bicho, chapéu]: no objeto, na ordem do álbum; no brinquedo, as casas acesas. */
    photos: z.array(albumCasa).max(12).refine(xunique).readonly(),
    /** Desenho: a marca de cada casa (linha × casquinhas + coluna): 0 nada, 1 pode, 2 proibido. */
    ticks: z.array(xint(0, 2)).max(6).readonly(),
    answer: xint(0, 999).nullable(),
  })
  .readonly()
const albumSolution = z
  .strictObject({
    mechanic: z.literal('album'),
    /** Quantas fotos (bichos × chapéus) ou quantos sorvetes (as casas menos as proibidas). */
    answer: xint(0, 999),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type AlbumConfig = z.infer<typeof albumConfig>

const albumCasas = (config: AlbumConfig) =>
  config.stage === 'desenho'
    ? (config.flavors?.length ?? 0) * (config.cones?.length ?? 0)
    : (config.animals?.length ?? 0) * (config.hats?.length ?? 0)
const albumCerto = (config: AlbumConfig) =>
  albumCasas(config) - (config.stage === 'desenho' ? (config.forbidden?.length ?? 0) : 0)

const album = defineExplorador(
  { config: albumConfig, play: albumPlay, solution: albumSolution },
  {
    label: 'Sem esquecer, sem repetir',
    guide: {
      skill: 'Contar com tabela',
      home: 'Uma tabela ajuda a contar todas as combinações sem esquecer nem repetir. Montem roupas de boneco e anotem numa tabela.',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['numero'])
      if (cartao) return cartao
      if (config.stage === 'desenho') {
        if (!config.flavors || !config.cones || !config.forbidden || !config.options)
          return [['flavors'], 'Os sorvetes precisam da tabela, da casa proibida e das cartas.']
        if (config.animals || config.hats) return [['animals'], 'Sem bichos nos sorvetes.']
        if (
          config.forbidden.some(
            ([row, column]) =>
              row >= (config.flavors?.length ?? 0) || column >= (config.cones?.length ?? 0),
          )
        )
          return [['forbidden'], 'A casa proibida fica na tabela.']
      } else {
        if (!config.animals || !config.hats) return [['animals'], 'Faltam os bichos e os chapéus.']
        if (config.flavors || config.cones || config.forbidden)
          return [['flavors'], 'Sem sorvetes nas fotos.']
        if (config.stage === 'objeto' && config.options)
          return [['options'], 'O álbum confere sozinho, sem cartas.']
        if (config.stage === 'brinquedo' && !config.options)
          return [['options'], 'O brinquedo mostra as cartas com a tabela cheia.']
      }
      if (config.options && semCarta(config.options, albumCerto(config)))
        return [['options'], 'Falta a carta com o total.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.answer !== albumCerto(config)) return 'O total é cada linha com cada coluna.'
      if (porqueDe(solution.whys, solution.answer)) return 'O porquê é das cartas erradas.'
      return null
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo' ? numeroEm(options, albumCerto(config)) : null,
    initialPlay: (config) => ({
      mechanic: 'album',
      photos: [],
      ticks: config.stage === 'desenho' ? Array(albumCasas(config)).fill(0) : [],
      answer: null,
    }),
    playIssue(config, play) {
      const rows = config.animals?.length ?? 0
      const columns = config.hats?.length ?? 0
      if (play.photos.some(([row, column]) => row >= rows || column >= columns))
        return 'Foto desconhecida.'
      if (config.stage === 'desenho' && play.ticks.length !== albumCasas(config))
        return 'Uma marca para cada casa.'
      if (play.answer !== null && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'objeto' ? play.photos.length > 0 : play.answer !== null,
    evaluate(config, solution, play) {
      if (config.stage === 'objeto') {
        const falta = solution.answer - play.photos.length
        if (falta <= 0) return xok(solution.explanation, `${play.photos.length} fotos.`)
        const tem = new Set(play.photos.map(([row, column]) => `${row}-${column}`))
        const faltam = (config.animals ?? []).flatMap((_, row) =>
          (config.hats ?? [])
            .map((__, column) => `${row}-${column}`)
            .filter((key) => !tem.has(key))
            .map((key) => `falta-${key}`),
        )
        return xnotYet(
          `${maiuscula(palavraF(falta))} ${falta === 1 ? 'foto falta' : 'fotos faltam'}. Organize o álbum para ver quais.`,
          `${play.photos.length} fotos.`,
          faltam,
        )
      }
      const n = play.answer
      if (n === null) return xnotYet('Toque na carta com o total.', 'Sem carta.')
      if (n === solution.answer) return xok(solution.explanation, `Carta ${n}.`)
      const todas = config.stage === 'desenho' && n === albumCasas(config)
      return xnotYet(
        porqueDe(solution.whys, n) ?? 'Conte as casas da tabela, uma por uma.',
        `Carta ${n}.`,
        [
          `carta-${n}`,
          ...(todas
            ? (config.forbidden ?? []).map(([row, column]) => `proibida-${row}-${column}`)
            : []),
        ],
      )
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'objeto')
        return (
          after.photos.length > before.photos.length && after.photos.length >= albumCerto(config)
        )
      return after.answer !== null && after.answer !== before.answer
    },
  },
)

// ── E08 A tabela da turma ──

export const EXPLORADOR_FRUTAS = ['maca', 'banana', 'uva', 'laranja'] as const
export const EXPLORADOR_BRINQUEDOS = ['bola', 'pipa', 'jogo'] as const
const graficoConfig = z
  .strictObject({
    mechanic: z.literal('grafico'),
    stage: xstage,
    /** Objeto: as frutas (colunas do gráfico) e o voto de cada criança (índice da fruta). */
    fruits: z.array(z.enum(EXPLORADOR_FRUTAS)).min(2).max(4).refine(xunique).readonly().optional(),
    votes: z.array(xint(0, 3)).min(2).max(10).readonly().optional(),
    /** Objeto: a fruta comparada com a que ganhou (“quantos votos a mais que a banana?”). */
    versus: xint(0, 3).optional(),
    /** Desenho: o gráfico de figurinhas, cada uma vale `scale` crianças; a linha `fill` está vazia. */
    pictogram: z
      .strictObject({
        scale: xint(2, 5),
        rows: z
          .array(
            z.strictObject({ fruit: z.enum(EXPLORADOR_FRUTAS), stickers: xint(0, 6) }).readonly(),
          )
          .min(2)
          .max(4)
          .readonly(),
        fill: xint(0, 3),
        /** Quantas crianças escolheram a fruta da linha vazia. */
        children: xint(1, 30),
        /** As figurinhas soltas para pôr. */
        bank: xint(2, 9),
      })
      .readonly()
      .optional(),
    /** Brinquedo: a tabela (colunas = brinquedos; linhas = meninas e meninos) e a coluna perguntada. */
    table: z
      .strictObject({
        columns: z.array(z.enum(EXPLORADOR_BRINQUEDOS)).min(2).max(3).refine(xunique).readonly(),
        girls: z.array(xint(0, 20)).min(2).max(3).readonly(),
        boys: z.array(xint(0, 20)).min(2).max(3).readonly(),
        ask: xint(0, 2),
      })
      .readonly()
      .optional(),
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const graficoPlay = z
  .strictObject({
    mechanic: z.literal('grafico'),
    /** Objeto: a coluna onde cada voto foi posto (`null` = ainda na mesa). */
    placed: z.array(xint(0, 3).nullable()).max(10).readonly(),
    /** Desenho: quantas figurinhas a criança pôs na linha vazia. */
    stickers: xint(0, 9),
    answer: xint(0, 999).nullable(),
  })
  .readonly()
const graficoSolution = z
  .strictObject({
    mechanic: z.literal('grafico'),
    /** Objeto: os votos a mais; desenho: as figurinhas da linha; brinquedo: o total da coluna. */
    answer: xint(0, 999),
    whys: xwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type GraficoConfig = z.infer<typeof graficoConfig>

const NOME_FRUTA: Record<(typeof EXPLORADOR_FRUTAS)[number], string> = {
  maca: 'maçã',
  banana: 'banana',
  uva: 'uva',
  laranja: 'laranja',
}

/** Os votos de cada fruta. */
const contaVotos = (config: GraficoConfig) =>
  (config.fruits ?? []).map(
    (_, fruit) => (config.votes ?? []).filter((vote) => vote === fruit).length,
  )

function graficoCerto(config: GraficoConfig): number | null {
  if (config.stage === 'objeto') {
    const votos = contaVotos(config)
    return votos.length ? Math.max(...votos) - (votos[config.versus ?? 0] ?? 0) : null
  }
  const picto = config.pictogram
  if (config.stage === 'desenho')
    return picto && picto.children % picto.scale === 0 ? picto.children / picto.scale : null
  const table = config.table
  return table ? (table.girls[table.ask] ?? 0) + (table.boys[table.ask] ?? 0) : null
}

const grafico = defineExplorador(
  { config: graficoConfig, play: graficoPlay, solution: graficoSolution },
  {
    label: 'A tabela da turma',
    guide: {
      skill: 'Ler gráficos e tabelas',
      home: 'A legenda diz quanto vale cada figura. A criança pode inventar votos, montar um gráfico e contar quem ganhou e por quanto.',
    },
    configIssue(config) {
      const cartao = cartaoIssue(config, ['numero'])
      if (cartao) return cartao
      const certo = graficoCerto(config)
      if (config.stage === 'objeto') {
        const fruits = config.fruits
        if (!fruits || !config.votes || config.versus === undefined || !config.options)
          return [['votes'], 'O gráfico precisa das frutas, dos votos, da comparação e das cartas.']
        if (config.votes.some((vote) => vote >= fruits.length))
          return [['votes'], 'Voto de fruta desconhecida.']
        const votos = contaVotos(config)
        const max = Math.max(...votos)
        if (votos.filter((value) => value === max).length !== 1)
          return [['votes'], 'Uma fruta, e só uma, ganha.']
        if (config.versus >= fruits.length || votos[config.versus] === max)
          return [['versus'], 'A comparação é com outra fruta.']
      } else if (config.stage === 'desenho') {
        const picto = config.pictogram
        if (!picto || config.fruits || config.table)
          return [['pictogram'], 'O desenho é o gráfico de figurinhas.']
        if (picto.fill >= picto.rows.length || picto.rows[picto.fill]?.stickers !== 0)
          return [['pictogram', 'fill'], 'A linha a completar existe e começa vazia.']
        if (certo === null || certo > picto.bank)
          return [['pictogram', 'children'], 'As figurinhas soltas precisam dar a conta exata.']
        if (config.options) return [['options'], 'O gráfico de figurinhas confere sem cartas.']
      } else {
        const table = config.table
        if (!table || !config.options) return [['table'], 'O brinquedo é a tabela com as cartas.']
        const n = table.columns.length
        if (table.girls.length !== n || table.boys.length !== n || table.ask >= n)
          return [['table'], 'Um número por brinquedo, em cada linha.']
      }
      if (config.options && certo !== null && semCarta(config.options, certo))
        return [['options'], 'Falta a carta com a resposta.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.answer !== graficoCerto(config)) return 'A resposta não corresponde ao gráfico.'
      if (porqueDe(solution.whys, solution.answer)) return 'O porquê é das cartas erradas.'
      return null
    },
    cardExpected(config, options) {
      const certo = config.stage === 'brinquedo' ? graficoCerto(config) : null
      return certo === null ? null : numeroEm(options, certo)
    },
    initialPlay: (config) => ({
      mechanic: 'grafico',
      placed: (config.votes ?? []).map(() => null),
      stickers: 0,
      answer: null,
    }),
    playIssue(config, play) {
      if (play.placed.length !== (config.votes?.length ?? 0)) return 'Um lugar para cada voto.'
      if (play.placed.some((column) => column !== null && column >= (config.fruits?.length ?? 0)))
        return 'Coluna desconhecida.'
      if (play.stickers > (config.pictogram?.bank ?? 0)) return 'Figurinhas demais.'
      if (play.answer !== null && !config.options?.includes(play.answer))
        return 'Carta desconhecida.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'desenho' ? play.stickers > 0 : play.answer !== null,
    evaluate(config, solution, play) {
      if (config.stage === 'desenho') {
        const picto = config.pictogram
        const n = play.stickers
        const scale = picto?.scale ?? 2
        const fruta = NOME_FRUTA[picto?.rows[picto.fill]?.fruit ?? 'banana']
        const resumo = `${n} figurinhas.`
        if (n === solution.answer) return xok(solution.explanation, resumo)
        if (n === 0) return xnotYet(`Toque nas figurinhas para pôr na ${fruta}.`, resumo)
        const vale = `Cada figurinha vale ${scale === 2 ? 'DUAS' : palavra(scale).toUpperCase()} crianças. Olhe a legenda!`
        if (n > solution.answer)
          return xnotYet(
            n === picto?.children
              ? `${maiuscula(palavraF(n))} figurinhas são ${n * scale} crianças! ${vale}`
              : vale,
            resumo,
            ['legenda', 'vale'],
          )
        return xnotYet(
          `${maiuscula(palavraF(n))} ${n === 1 ? 'figurinha vale' : 'figurinhas valem'} ${n * scale} crianças. Ainda faltam.`,
          resumo,
          ['vale'],
        )
      }
      if (config.stage === 'objeto') {
        const fruits = config.fruits ?? []
        const votes = config.votes ?? []
        const soltos = play.placed.filter((column) => column === null).length
        if (soltos)
          return xnotYet(
            `${soltos === 1 ? 'Falta um voto' : `Faltam ${palavra(soltos)} votos`} para levar.`,
            `${soltos} votos na mesa.`,
          )
        const errado = play.placed.findIndex((column, index) => column !== votes[index])
        if (errado >= 0) {
          const fruta = NOME_FRUTA[fruits[votes[errado] ?? 0] ?? 'maca']
          return xnotYet(
            `Esse voto é de ${fruta}. Leve para a coluna da ${fruta}.`,
            'Voto na coluna errada.',
            [`voto-${errado}`],
          )
        }
      }
      const n = play.answer
      if (n === null) return xnotYet('Escolha o número nas cartas.', 'Sem carta.')
      if (n === solution.answer) return xok(solution.explanation, `Carta ${n}.`)
      return xnotYet(
        porqueDe(solution.whys, n) ?? 'Compare as duas colunas.',
        `Carta ${n}.`,
        config.stage === 'objeto' ? ['diferenca', `carta-${n}`] : [`carta-${n}`],
      )
    },
    hasCheckButton: (config) => config.stage === 'desenho',
    decides: (config, before, after) =>
      config.stage !== 'desenho' && after.answer !== null && after.answer !== before.answer,
  },
)

export const M2_MECHANICS = ['fitas', 'robo', 'album', 'grafico'] as const
export const M2_CONFIGS = [fitasConfig, roboConfig, albumConfig, graficoConfig] as const
export const M2_PLAYS = [fitasPlay, roboPlay, albumPlay, graficoPlay] as const
export const M2_SOLUTIONS = [fitasSolution, roboSolution, albumSolution, graficoSolution] as const
export const M2_LOGICA = { fitas, robo, album, grafico } as const
