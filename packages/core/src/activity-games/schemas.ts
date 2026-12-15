import { z } from 'zod'
import { type FaiscaCell, faiscaFittingTurns, faiscaPlacedCells } from './geometry'

/**
 * Jogos da Faísca (5–6 anos): treze mecânicas manipuláveis, uma rodada por etapa.
 * A configuração é pública (vai à criança). A solução fica na revisão fixada e só o servidor
 * a lê. O estado guarda o que a criança fez com as mãos, nunca o resultado.
 */
export const FAISCA_GAME_ENGINE_VERSION = 'faisca-games-v1'

export const FAISCA_GAME_MECHANICS = [
  'ninhos',
  'barquinho',
  'balanca',
  'colar',
  'encaixe',
  'caminho',
  'montagem',
  'medir',
  'sequencia',
  'pistas',
  'sorteio',
  'desenho',
  'cubos3d',
] as const
export type FaiscaGameMechanic = (typeof FAISCA_GAME_MECHANICS)[number]

export const FAISCA_BEAD_COLORS = [
  'amarelo',
  'azul',
  'verde',
  'rosa',
  'roxo',
  'vermelho',
  'laranja',
] as const
export const FAISCA_PICTURES = [
  'semente',
  'broto',
  'planta',
  'flor',
  'manha',
  'meiodia',
  'tarde',
  'noite',
  'ovos',
  'lagarta',
  'casulo',
  'borboleta',
  'pintinho',
  'maca',
  'estrela',
  'gato',
  'peixe',
] as const
export const FAISCA_CHANCE_ITEMS = ['estrela', 'lua'] as const
export const FAISCA_CHANCE_ANSWERS = ['certeza', 'pode', 'impossivel'] as const
export const FAISCA_MONSTER_COLORS = ['azul', 'verde', 'rosa'] as const
export const FAISCA_PATH_COMMANDS = ['up', 'right', 'down', 'left'] as const
export const FAISCA_DRAW_WIDTH = 1000
export const FAISCA_DRAW_HEIGHT = 600
export const FAISCA_DRAW_STROKES_MAX = 30
export const FAISCA_DRAW_POINTS_MAX = 200
export const FAISCA_DRAW_REACH = 70
/** Distância mínima entre as figuras do desenho: cada uma vira um alvo de 112 unidades. */
export const FAISCA_DRAW_ITEM_GAP = 120

const id = z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/)
const int = (min: number, max: number) => z.number().int().min(min).max(max)
const unique = (values: readonly unknown[]) =>
  new Set(values.map((value) => JSON.stringify(value))).size === values.length
const options = z.array(int(0, 9)).min(2).max(4).refine(unique).readonly()
const explanation = z.string().trim().min(1).max(800)
const bead = z.enum(FAISCA_BEAD_COLORS)
const picture = z.enum(FAISCA_PICTURES)
const cell = z.tuple([int(-2, 12), int(-2, 12)]).readonly()
const cells = z.array(cell).min(1).max(16).refine(unique).readonly()
const point = z.strictObject({ x: int(0, 9), y: int(0, 9) }).readonly()
const answer = int(0, 9).nullable()

const ninhos = z
  .strictObject({
    mechanic: z.literal('ninhos'),
    birds: int(1, 8),
    nests: int(1, 8),
    question: z.enum(['nos_ninhos', 'sem_ninho', 'ninhos_faltam']),
    options,
  })
  .readonly()
const barquinho = z
  .strictObject({
    mechanic: z.literal('barquinho'),
    start: int(0, 9),
    moves: z
      .array(z.strictObject({ dir: z.enum(['in', 'out']), count: int(1, 5) }).readonly())
      .min(1)
      .max(3)
      .readonly(),
    options,
  })
  .readonly()
const balanca = z
  .strictObject({
    mechanic: z.literal('balanca'),
    left: int(0, 12),
    right: int(0, 12),
    maxMoves: int(1, 12).optional(),
  })
  .readonly()
const colar = z
  .strictObject({
    mechanic: z.literal('colar'),
    colors: z.array(bead).min(2).max(4).refine(unique).readonly(),
    beads: z.array(bead.nullable()).min(4).max(16).readonly(),
    leaf: z.array(int(0, 15)).max(4).refine(unique).readonly().optional(),
    cut: z.boolean(),
  })
  .readonly()
const encaixe = z
  .strictObject({
    mechanic: z.literal('encaixe'),
    piece: cells,
    holes: z
      .array(z.strictObject({ id, cells }).readonly())
      .min(1)
      .max(3)
      .refine((holes) => unique(holes.map((hole) => hole.id)))
      .readonly(),
    startTurns: int(0, 3),
  })
  .readonly()
const caminho = z
  .strictObject({
    mechanic: z.literal('caminho'),
    columns: int(3, 8),
    rows: int(2, 6),
    start: point,
    home: point,
    rocks: z.array(point).max(12).refine(unique).readonly(),
    maxCommands: int(1, 12),
  })
  .readonly()
const montagem = z
  .strictObject({
    mechanic: z.literal('montagem'),
    target: cells,
    pieces: z
      .array(z.strictObject({ id, cells, color: bead }).readonly())
      .min(1)
      .max(5)
      .refine((pieces) => unique(pieces.map((piece) => piece.id)))
      .readonly(),
  })
  .readonly()
const snake = z
  .strictObject({
    id,
    color: z.enum(['verde', 'laranja']),
    length: int(2, 9),
    offset: int(0, 6),
  })
  .readonly()
const medir = z
  .strictObject({
    mechanic: z.literal('medir'),
    snakes: z.tuple([snake, snake]).readonly(),
    asks: z
      .array(z.enum(['maior', 'diferenca']))
      .min(1)
      .max(2)
      .refine(unique)
      .readonly(),
    /** "maior" antes de encostar na parede: a pegadinha de comparar sem o mesmo começo. */
    askBeforeAligning: z.boolean(),
    options: options.optional(),
  })
  .readonly()
const sequencia = z
  .strictObject({
    mechanic: z.literal('sequencia'),
    cards: z
      .array(z.strictObject({ id, picture }).readonly())
      .min(3)
      .max(6)
      .refine((cards) => unique(cards.map((card) => card.id)))
      .readonly(),
    slots: int(3, 5),
  })
  .readonly()
const monster = z
  .strictObject({
    id,
    color: z.enum(FAISCA_MONSTER_COLORS),
    eyes: int(1, 2),
    horns: z.boolean(),
  })
  .readonly()
const clue = z
  .strictObject({
    id,
    about: z.enum(['cor', 'olhos', 'chifres', 'boca']),
    color: z.enum(FAISCA_MONSTER_COLORS).optional(),
    eyes: int(1, 2).optional(),
    yes: z.boolean(),
  })
  .readonly()
const pistas = z
  .strictObject({
    mechanic: z.literal('pistas'),
    monsters: z
      .array(monster)
      .min(3)
      .max(8)
      .refine((items) => unique(items.map((item) => item.id)))
      .readonly(),
    clues: z
      .array(clue)
      .min(1)
      .max(5)
      .refine((items) => unique(items.map((item) => item.id)))
      .readonly(),
    askUseless: z.boolean(),
  })
  .readonly()
const chanceItem = z.enum(FAISCA_CHANCE_ITEMS)
const sorteio = z
  .strictObject({
    mechanic: z.literal('sorteio'),
    bag: z.array(chanceItem).min(1).max(6).readonly(),
    questions: z
      .array(z.strictObject({ target: chanceItem }).readonly())
      .max(2)
      .readonly(),
    /** Arrumar o saquinho para que sair este item seja certo. */
    arrange: chanceItem.optional(),
    draws: int(0, 5),
  })
  .readonly()
const drawItem = z
  .strictObject({ id, picture, x: int(0, FAISCA_DRAW_WIDTH), y: int(0, FAISCA_DRAW_HEIGHT) })
  .readonly()
const desenho = z
  .strictObject({
    mechanic: z.literal('desenho'),
    items: z
      .array(drawItem)
      .min(2)
      .max(10)
      .refine((items) => unique(items.map((item) => item.id)))
      .readonly(),
    rule: z.discriminatedUnion('kind', [
      z
        .strictObject({
          kind: z.literal('grupos'),
          size: int(2, 5),
          askRemainder: z.boolean(),
          options: options.optional(),
        })
        .readonly(),
      z.strictObject({ kind: z.literal('pares'), from: picture, to: picture }).readonly(),
    ]),
  })
  .readonly()
const cubos3d = z
  .strictObject({
    mechanic: z.literal('cubos3d'),
    cubes: z
      .array(z.tuple([int(0, 3), int(0, 3), int(0, 3)]).readonly())
      .min(1)
      .max(9)
      .refine(unique)
      .readonly(),
    options,
  })
  .readonly()

function configIssues(config: z.infer<typeof faiscaGameConfigUnion>): [string[], string] | null {
  if (config.mechanic === 'barquinho') {
    let total = config.start
    for (const move of config.moves) {
      total += move.dir === 'in' ? move.count : -move.count
      if (total < 0 || total > 9) return [['moves'], 'O barquinho precisa ter de 0 a 9 sapos.']
    }
  }
  if (config.mechanic === 'balanca' && (config.left + config.right) % 2 !== 0)
    return [['right'], 'A balança só equilibra com um total par de maçãs.']
  if (config.mechanic === 'balanca' && config.left === config.right)
    return [['right'], 'A balança não pode começar equilibrada.']
  if (config.mechanic === 'colar') {
    const blanks = config.beads.flatMap((value, index) => (value === null ? [index] : []))
    if (blanks.length === 0) return [['beads'], 'Deixe ao menos uma conta para a criança.']
    if (config.beads.some((value) => value !== null && !config.colors.includes(value)))
      return [['beads'], 'As contas mostradas precisam estar na paleta.']
    if (config.leaf?.some((index) => !blanks.includes(index)))
      return [['leaf'], 'A folha só cobre contas que a criança vai preencher.']
  }
  if (config.mechanic === 'caminho') {
    const inside = (p: { x: number; y: number }) => p.x < config.columns && p.y < config.rows
    if (![config.start, config.home, ...config.rocks].every(inside))
      return [['rocks'], 'Tudo precisa ficar dentro da malha.']
    if (
      config.rocks.some(
        (rock) =>
          (rock.x === config.start.x && rock.y === config.start.y) ||
          (rock.x === config.home.x && rock.y === config.home.y),
      )
    )
      return [['rocks'], 'A pedra não pode estar no começo nem na casa.']
    const shortest = faiscaShortestPath(config)
    if (shortest === null || shortest > config.maxCommands)
      return [['maxCommands'], 'O Zappy precisa conseguir chegar em casa com as setas permitidas.']
  }
  if (config.mechanic === 'medir') {
    const [a, b] = config.snakes
    if (a.id === b.id || a.length === b.length)
      return [['snakes'], 'As duas cobrinhas precisam ter tamanhos diferentes.']
    if (
      config.asks.includes('diferenca') &&
      !config.options?.includes(Math.abs(a.length - b.length))
    )
      return [['options'], 'As cartas precisam incluir a diferença.']
  }
  if (config.mechanic === 'sequencia' && config.cards.length < config.slots)
    return [['slots'], 'São necessárias cartas para todas as casinhas.']
  if (config.mechanic === 'pistas') {
    for (const item of config.clues) {
      if (item.about === 'cor' && !item.color)
        return [['clues'], 'A pista de cor precisa dizer a cor.']
      if (item.about === 'olhos' && !item.eyes)
        return [['clues'], 'A pista de olhos precisa dizer quantos.']
    }
  }
  if (config.mechanic === 'sorteio' && config.questions.length === 0 && !config.arrange)
    return [['questions'], 'Faça uma pergunta ou peça para arrumar o saquinho.']
  if (
    config.mechanic === 'desenho' &&
    config.items.some((item, index) =>
      config.items
        .slice(index + 1)
        .some((other) => Math.hypot(item.x - other.x, item.y - other.y) < FAISCA_DRAW_ITEM_GAP),
    )
  )
    return [['items'], 'Deixe as figuras mais afastadas umas das outras.']
  if (config.mechanic === 'desenho' && config.rule.kind === 'grupos' && config.rule.askRemainder) {
    if (!config.rule.options?.includes(config.items.length % config.rule.size))
      return [['rule', 'options'], 'As cartas precisam incluir quantos sobram.']
  }
  if (config.mechanic === 'desenho' && config.rule.kind === 'pares') {
    const { from, to } = config.rule
    if (from === to || config.items.some((item) => item.picture !== from && item.picture !== to))
      return [['rule'], 'Os pares ligam duas figuras diferentes.']
  }
  if (config.mechanic === 'cubos3d') {
    const has = (x: number, y: number, z: number) =>
      config.cubes.some((c) => c[0] === x && c[1] === y && c[2] === z)
    if (config.cubes.some(([x, y, z]) => y > 0 && !has(x, y - 1, z)))
      return [['cubes'], 'Todo cubinho de cima precisa estar apoiado em outro.']
    if (!config.options.includes(config.cubes.length))
      return [['options'], 'As cartas precisam incluir a quantidade de cubinhos.']
  }
  return null
}

const faiscaGameConfigUnion = z.discriminatedUnion('mechanic', [
  ninhos,
  barquinho,
  balanca,
  colar,
  encaixe,
  caminho,
  montagem,
  medir,
  sequencia,
  pistas,
  sorteio,
  desenho,
  cubos3d,
])
export const FaiscaGameConfigSchema = faiscaGameConfigUnion
  .superRefine((config, ctx) => {
    const issue = configIssues(config)
    if (issue) ctx.addIssue({ code: 'custom', path: issue[0], message: issue[1] })
  })
  .readonly()
export type FaiscaGameConfig = z.infer<typeof FaiscaGameConfigSchema>
export type FaiscaGameConfigOf<M extends FaiscaGameMechanic> = Extract<
  FaiscaGameConfig,
  { mechanic: M }
>

const poseSchema = z
  .strictObject({ id, x: int(-2, 12), y: int(-2, 12), turns: int(0, 3) })
  .readonly()
const poses = z
  .array(poseSchema)
  .max(5)
  .refine((items) => unique(items.map((item) => item.id)))
  .readonly()

export const FaiscaGameSolutionSchema = z
  .discriminatedUnion('mechanic', [
    z.strictObject({ mechanic: z.literal('ninhos'), answer: int(0, 9), explanation }).readonly(),
    z.strictObject({ mechanic: z.literal('barquinho'), answer: int(0, 9), explanation }).readonly(),
    z.strictObject({ mechanic: z.literal('balanca'), explanation }).readonly(),
    z
      .strictObject({
        mechanic: z.literal('colar'),
        block: z.array(bead).min(2).max(4).readonly(),
        cutAfter: int(1, 15).optional(),
        explanation,
      })
      .readonly(),
    z.strictObject({ mechanic: z.literal('encaixe'), hole: id, explanation }).readonly(),
    z
      .strictObject({
        mechanic: z.literal('caminho'),
        goal: z.enum(['reach', 'shortest']),
        explanation,
      })
      .readonly(),
    z.strictObject({ mechanic: z.literal('montagem'), reference: poses, explanation }).readonly(),
    z
      .strictObject({
        mechanic: z.literal('medir'),
        bigger: id,
        difference: int(0, 9).optional(),
        explanation,
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('sequencia'),
        order: z.array(id).min(3).max(5).refine(unique).readonly(),
        explanation,
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('pistas'),
        hidden: id,
        useless: id.optional(),
        explanation,
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('sorteio'),
        answers: z.array(z.enum(FAISCA_CHANCE_ANSWERS)).max(2).readonly(),
        explanation,
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('desenho'),
        remainder: int(0, 9).optional(),
        more: picture.optional(),
        explanation,
      })
      .readonly(),
    z.strictObject({ mechanic: z.literal('cubos3d'), answer: int(0, 9), explanation }).readonly(),
  ])
  .readonly()
export type FaiscaGameSolution = z.infer<typeof FaiscaGameSolutionSchema>

const strokePoint = z.tuple([int(0, FAISCA_DRAW_WIDTH), int(0, FAISCA_DRAW_HEIGHT)]).readonly()
export const FaiscaGamePlaySchema = z.discriminatedUnion('mechanic', [
  z
    .strictObject({
      mechanic: z.literal('ninhos'),
      nestOf: z.array(int(0, 7).nullable()).max(8).readonly(),
      answer,
    })
    .readonly(),
  z.strictObject({ mechanic: z.literal('barquinho'), answer }).readonly(),
  z
    .strictObject({
      mechanic: z.literal('balanca'),
      left: int(0, 24),
      right: int(0, 24),
      moves: int(0, 200),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('colar'),
      filled: z.array(bead.nullable()).max(16).readonly(),
      cutAfter: int(1, 15).nullable(),
    })
    .readonly(),
  z
    .strictObject({ mechanic: z.literal('encaixe'), turns: int(0, 3), hole: id.nullable() })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('caminho'),
      commands: z.array(z.enum(FAISCA_PATH_COMMANDS)).max(12).readonly(),
    })
    .readonly(),
  z.strictObject({ mechanic: z.literal('montagem'), placed: poses }).readonly(),
  z
    .strictObject({
      mechanic: z.literal('medir'),
      offsets: z.tuple([int(0, 8), int(0, 8)]).readonly(),
      bigger: id.nullable(),
      difference: answer,
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('sequencia'),
      slots: z.array(id.nullable()).max(5).readonly(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('pistas'),
      crossed: z.array(id).max(8).refine(unique).readonly(),
      useless: id.nullable(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('sorteio'),
      answers: z.array(z.enum(FAISCA_CHANCE_ANSWERS).nullable()).max(2).readonly(),
      kept: z.array(z.boolean()).max(6).readonly(),
      draws: z.array(chanceItem).max(10).readonly(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('desenho'),
      strokes: z
        .array(z.array(strokePoint).min(2).max(FAISCA_DRAW_POINTS_MAX).readonly())
        .max(FAISCA_DRAW_STROKES_MAX)
        .readonly(),
      remainder: answer,
      more: picture.nullable(),
    })
    .readonly(),
  z.strictObject({ mechanic: z.literal('cubos3d'), answer }).readonly(),
])
export type FaiscaGamePlay = z.infer<typeof FaiscaGamePlaySchema>
export type FaiscaGamePlayOf<M extends FaiscaGameMechanic> = Extract<
  FaiscaGamePlay,
  { mechanic: M }
>

export const ActivityFaiscaGameStateSchema = z
  .strictObject({ kind: z.literal('faisca_game'), play: FaiscaGamePlaySchema })
  .readonly()
export type ActivityFaiscaGameState = z.infer<typeof ActivityFaiscaGameStateSchema>

/** Posições das contas que a criança preenche, em ordem. */
export function faiscaBeadBlanks(config: FaiscaGameConfigOf<'colar'>): number[] {
  return config.beads.flatMap((value, index) => (value === null ? [index] : []))
}

/** Menor número de setas; `null` sem caminho. Malha com y crescendo para baixo. */
export function faiscaShortestPath(config: FaiscaGameConfigOf<'caminho'>): number | null {
  const blocked = new Set(config.rocks.map((rock) => `${rock.x},${rock.y}`))
  const queue: [number, number, number][] = [[config.start.x, config.start.y, 0]]
  const seen = new Set([`${config.start.x},${config.start.y}`])
  for (let i = 0; i < queue.length; i++) {
    const [x, y, distance] = queue[i] as [number, number, number]
    if (x === config.home.x && y === config.home.y) return distance
    for (const [dx, dy] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ] as const) {
      const nx = x + dx
      const ny = y + dy
      const k = `${nx},${ny}`
      if (nx < 0 || ny < 0 || nx >= config.columns || ny >= config.rows) continue
      if (blocked.has(k) || seen.has(k)) continue
      seen.add(k)
      queue.push([nx, ny, distance + 1])
    }
  }
  return null
}

export type FaiscaPathTrace = Readonly<{
  points: readonly Readonly<{ x: number; y: number }>[]
  blockedAt: number | null
  reached: boolean
}>

/** Segue as setas; para no primeiro passo que bate numa pedra ou sai da malha. */
export function faiscaTracePath(
  config: FaiscaGameConfigOf<'caminho'>,
  commands: readonly (typeof FAISCA_PATH_COMMANDS)[number][],
): FaiscaPathTrace {
  const delta = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] } as const
  let { x, y } = config.start
  const points = [{ x, y }]
  for (const [index, command] of commands.entries()) {
    const nx = x + delta[command][0]
    const ny = y + delta[command][1]
    if (
      nx < 0 ||
      ny < 0 ||
      nx >= config.columns ||
      ny >= config.rows ||
      config.rocks.some((rock) => rock.x === nx && rock.y === ny)
    )
      return { points, blockedAt: index, reached: false }
    x = nx
    y = ny
    points.push({ x, y })
  }
  return { points, blockedAt: null, reached: x === config.home.x && y === config.home.y }
}

export function faiscaMonsterMatches(
  monsterItem: z.infer<typeof monster>,
  clueItem: z.infer<typeof clue>,
): boolean {
  if (clueItem.about === 'boca') return clueItem.yes
  const has =
    clueItem.about === 'cor'
      ? monsterItem.color === clueItem.color
      : clueItem.about === 'olhos'
        ? monsterItem.eyes === clueItem.eyes
        : monsterItem.horns
  return has === clueItem.yes
}

export function faiscaChanceAnswer(
  bag: readonly (typeof FAISCA_CHANCE_ITEMS)[number][],
  target: (typeof FAISCA_CHANCE_ITEMS)[number],
): (typeof FAISCA_CHANCE_ANSWERS)[number] {
  const count = bag.filter((item) => item === target).length
  return count === bag.length ? 'certeza' : count === 0 ? 'impossivel' : 'pode'
}

/** Coberta exatamente pelo alvo, sem sobreposição nem sobra. */
export function faiscaAssemblyCells(
  config: FaiscaGameConfigOf<'montagem'>,
  placed: readonly z.infer<typeof poseSchema>[],
): { cells: Map<string, number>; outside: string[]; overlap: string[]; holes: string[] } {
  const cellsMap = new Map<string, number>()
  for (const pose of placed) {
    const piece = config.pieces.find((item) => item.id === pose.id)
    if (!piece) continue
    for (const [x, y] of faiscaPlacedCells(piece.cells as FaiscaCell[], pose))
      cellsMap.set(`${x},${y}`, (cellsMap.get(`${x},${y}`) ?? 0) + 1)
  }
  const target = new Set(config.target.map(([x, y]) => `${x},${y}`))
  return {
    cells: cellsMap,
    outside: [...cellsMap.keys()].filter((key) => !target.has(key)),
    overlap: [...cellsMap.entries()].filter(([, n]) => n > 1).map(([key]) => key),
    holes: [...target].filter((key) => !cellsMap.has(key)),
  }
}

/** Erro editorial entre configuração e solução, ou `null`. */
export function faiscaGameSolutionIssue(
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
): string | null {
  if (config.mechanic !== solution.mechanic) return 'A solução pertence a outra mecânica.'
  if (config.mechanic === 'ninhos' && solution.mechanic === 'ninhos') {
    const expected =
      config.question === 'nos_ninhos'
        ? Math.min(config.birds, config.nests)
        : config.question === 'sem_ninho'
          ? Math.max(0, config.birds - config.nests)
          : Math.max(0, config.birds - config.nests)
    if (solution.answer !== expected) return 'A resposta não corresponde aos ninhos e passarinhos.'
    if (!config.options.includes(expected)) return 'As cartas precisam incluir a resposta.'
  }
  if (config.mechanic === 'barquinho' && solution.mechanic === 'barquinho') {
    const total = config.moves.reduce(
      (sum, move) => sum + (move.dir === 'in' ? move.count : -move.count),
      config.start,
    )
    if (solution.answer !== total) return 'A resposta não corresponde aos sapos do barquinho.'
    if (!config.options.includes(total)) return 'As cartas precisam incluir a resposta.'
  }
  if (config.mechanic === 'balanca' && config.maxMoves !== undefined) {
    if (Math.abs(config.left - config.right) / 2 > config.maxMoves)
      return 'O limite de passadas não permite equilibrar.'
  }
  if (config.mechanic === 'colar' && solution.mechanic === 'colar') {
    if (solution.block.some((color) => !config.colors.includes(color)))
      return 'O bloco usa uma cor fora da paleta.'
    const wrong = config.beads.some(
      (value, index) => value !== null && value !== solution.block[index % solution.block.length],
    )
    if (wrong) return 'As contas mostradas não seguem o bloco da solução.'
    if (config.cut !== (solution.cutAfter !== undefined))
      return 'Informe onde cortar somente quando a rodada pede o corte.'
    if (solution.cutAfter !== undefined && solution.cutAfter >= config.beads.length)
      return 'O corte precisa ficar dentro do colar.'
  }
  if (config.mechanic === 'encaixe' && solution.mechanic === 'encaixe') {
    const hole = config.holes.find((item) => item.id === solution.hole)
    if (!hole) return 'O buraco certo precisa existir.'
    if (faiscaFittingTurns(config.piece as FaiscaCell[], hole.cells as FaiscaCell[]).length === 0)
      return 'A peça precisa caber no buraco certo depois de girar.'
    if (
      faiscaFittingTurns(config.piece as FaiscaCell[], hole.cells as FaiscaCell[]).includes(
        config.startTurns,
      )
    )
      return 'A peça não pode começar já na posição certa.'
  }
  if (config.mechanic === 'montagem' && solution.mechanic === 'montagem') {
    if (
      solution.reference.length !== config.pieces.length ||
      config.pieces.some((piece) => !solution.reference.some((pose) => pose.id === piece.id))
    )
      return 'A referência precisa posicionar todas as peças.'
    const result = faiscaAssemblyCells(config, solution.reference)
    if (result.outside.length || result.overlap.length || result.holes.length)
      return 'A referência precisa cobrir o alvo sem sobras nem sobreposição.'
  }
  if (config.mechanic === 'medir' && solution.mechanic === 'medir') {
    const [a, b] = config.snakes
    const bigger = a.length > b.length ? a.id : b.id
    if (solution.bigger !== bigger) return 'A cobrinha maior não corresponde aos tamanhos.'
    const wantsDifference = config.asks.includes('diferenca')
    if (wantsDifference !== (solution.difference !== undefined))
      return 'Informe a diferença somente quando a rodada pergunta.'
    if (solution.difference !== undefined && solution.difference !== Math.abs(a.length - b.length))
      return 'A diferença não corresponde aos tamanhos.'
  }
  if (config.mechanic === 'sequencia' && solution.mechanic === 'sequencia') {
    if (solution.order.length !== config.slots)
      return 'A ordem precisa preencher todas as casinhas.'
    if (solution.order.some((item) => !config.cards.some((card) => card.id === item)))
      return 'A ordem usa uma carta que não existe.'
  }
  if (config.mechanic === 'pistas' && solution.mechanic === 'pistas') {
    const fits = config.monsters.filter((item) =>
      config.clues.every((entry) => faiscaMonsterMatches(item, entry)),
    )
    if (fits.length !== 1 || fits[0]?.id !== solution.hidden)
      return 'As pistas precisam apontar um único monstrinho, o escondido.'
    const useless = config.clues.filter((entry) =>
      config.monsters.every((item) => faiscaMonsterMatches(item, entry)),
    )
    if (config.askUseless) {
      if (useless.length !== 1 || useless[0]?.id !== solution.useless)
        return 'Precisa haver exatamente uma pista que não tira ninguém, a da solução.'
    } else if (solution.useless !== undefined) return 'Esta rodada não pergunta a pista inútil.'
  }
  if (config.mechanic === 'sorteio' && solution.mechanic === 'sorteio') {
    if (solution.answers.length !== config.questions.length)
      return 'Responda cada pergunta do saquinho.'
    if (
      config.questions.some(
        (question, index) =>
          solution.answers[index] !== faiscaChanceAnswer(config.bag, question.target),
      )
    )
      return 'As respostas não correspondem ao saquinho.'
    if (config.arrange && !config.bag.includes(config.arrange))
      return 'O saquinho precisa ter o item que vai sair com certeza.'
  }
  if (config.mechanic === 'desenho' && solution.mechanic === 'desenho') {
    if (config.rule.kind === 'grupos') {
      const rest = config.items.length % config.rule.size
      if (config.rule.askRemainder !== (solution.remainder !== undefined))
        return 'Informe o resto somente quando a rodada pergunta.'
      if (solution.remainder !== undefined && solution.remainder !== rest)
        return 'O resto não corresponde às figuras.'
    } else {
      const { from, to } = config.rule
      const a = config.items.filter((item) => item.picture === from).length
      const b = config.items.filter((item) => item.picture === to).length
      if (a === b) return 'Nos pares, um dos grupos precisa ter mais.'
      if (solution.more !== (a > b ? from : to)) return 'O grupo maior não corresponde às figuras.'
    }
  }
  if (config.mechanic === 'cubos3d' && solution.mechanic === 'cubos3d') {
    if (solution.answer !== config.cubes.length)
      return 'A resposta precisa contar todos os cubinhos.'
  }
  return null
}

export function createFaiscaGameState(config: FaiscaGameConfig): ActivityFaiscaGameState {
  const play = ((): FaiscaGamePlay => {
    switch (config.mechanic) {
      case 'ninhos':
        return { mechanic: 'ninhos', nestOf: Array(config.birds).fill(null), answer: null }
      case 'barquinho':
        return { mechanic: 'barquinho', answer: null }
      case 'balanca':
        return { mechanic: 'balanca', left: config.left, right: config.right, moves: 0 }
      case 'colar':
        return {
          mechanic: 'colar',
          filled: faiscaBeadBlanks(config).map(() => null),
          cutAfter: null,
        }
      case 'encaixe':
        return { mechanic: 'encaixe', turns: config.startTurns, hole: null }
      case 'caminho':
        return { mechanic: 'caminho', commands: [] }
      case 'montagem':
        return { mechanic: 'montagem', placed: [] }
      case 'medir':
        return {
          mechanic: 'medir',
          offsets: [config.snakes[0].offset, config.snakes[1].offset],
          bigger: null,
          difference: null,
        }
      case 'sequencia':
        return { mechanic: 'sequencia', slots: Array(config.slots).fill(null) }
      case 'pistas':
        return { mechanic: 'pistas', crossed: [], useless: null }
      case 'sorteio':
        return {
          mechanic: 'sorteio',
          answers: config.questions.map(() => null),
          kept: config.bag.map(() => true),
          draws: [],
        }
      case 'desenho':
        return { mechanic: 'desenho', strokes: [], remainder: null, more: null }
      case 'cubos3d':
        return { mechanic: 'cubos3d', answer: null }
    }
  })()
  return { kind: 'faisca_game', play }
}

/** Estado incompleto é salvável; ids desconhecidos, tamanhos trocados e mecânica errada não são. */
export function parseFaiscaGameState(
  config: FaiscaGameConfig,
  raw: unknown,
): ActivityFaiscaGameState {
  const state = ActivityFaiscaGameStateSchema.parse(raw)
  const play = state.play
  const fail = (message: string): never => {
    throw new Error(message)
  }
  if (play.mechanic !== config.mechanic) fail('A resposta pertence a outro jogo.')
  if (config.mechanic === 'ninhos' && play.mechanic === 'ninhos') {
    if (play.nestOf.length !== config.birds) fail('A quantidade de passarinhos não confere.')
    if (play.nestOf.some((nest) => nest !== null && nest >= config.nests))
      fail('Um passarinho foi para um ninho que não existe.')
    const used = play.nestOf.filter((nest) => nest !== null)
    if (new Set(used).size !== used.length) fail('Dois passarinhos no mesmo ninho.')
    if (play.answer !== null && !config.options.includes(play.answer)) fail('Carta desconhecida.')
  }
  if (config.mechanic === 'barquinho' && play.mechanic === 'barquinho') {
    if (play.answer !== null && !config.options.includes(play.answer)) fail('Carta desconhecida.')
  }
  if (config.mechanic === 'balanca' && play.mechanic === 'balanca') {
    if (play.left + play.right !== config.left + config.right) fail('A quantidade de maçãs mudou.')
    if (play.moves < Math.abs(play.left - config.left)) fail('As passadas não conferem.')
  }
  if (config.mechanic === 'colar' && play.mechanic === 'colar') {
    if (play.filled.length !== faiscaBeadBlanks(config).length) fail('As contas não conferem.')
    if (play.filled.some((value) => value !== null && !config.colors.includes(value)))
      fail('Uma conta usa uma cor fora da paleta.')
    if (play.cutAfter !== null && (!config.cut || play.cutAfter >= config.beads.length))
      fail('Esse colar não pede corte ali.')
  }
  if (config.mechanic === 'encaixe' && play.mechanic === 'encaixe') {
    if (play.hole !== null && !config.holes.some((hole) => hole.id === play.hole))
      fail('Buraco desconhecido.')
  }
  if (config.mechanic === 'caminho' && play.mechanic === 'caminho') {
    if (play.commands.length > config.maxCommands) fail('Setas demais para este caminho.')
  }
  if (config.mechanic === 'montagem' && play.mechanic === 'montagem') {
    if (play.placed.some((pose) => !config.pieces.some((piece) => piece.id === pose.id)))
      fail('Peça desconhecida.')
  }
  if (config.mechanic === 'medir' && play.mechanic === 'medir') {
    if (play.bigger !== null && !config.snakes.some((item) => item.id === play.bigger))
      fail('Cobrinha desconhecida.')
    if (play.difference !== null && !config.options?.includes(play.difference))
      fail('Carta desconhecida.')
  }
  if (config.mechanic === 'sequencia' && play.mechanic === 'sequencia') {
    if (play.slots.length !== config.slots) fail('As casinhas não conferem.')
    const used = play.slots.filter((value) => value !== null)
    if (new Set(used).size !== used.length) fail('Uma figura está em duas casinhas.')
    if (used.some((value) => !config.cards.some((card) => card.id === value)))
      fail('Figura desconhecida.')
  }
  if (config.mechanic === 'pistas' && play.mechanic === 'pistas') {
    if (play.crossed.some((value) => !config.monsters.some((item) => item.id === value)))
      fail('Monstrinho desconhecido.')
    if (play.useless !== null && !config.clues.some((item) => item.id === play.useless))
      fail('Pista desconhecida.')
  }
  if (config.mechanic === 'sorteio' && play.mechanic === 'sorteio') {
    if (play.answers.length !== config.questions.length) fail('As respostas não conferem.')
    if (play.kept.length !== config.bag.length) fail('O saquinho não confere.')
    if (!config.arrange && play.kept.some((value) => !value)) fail('Este saquinho não se arruma.')
    const bag = config.bag.filter((_, index) => play.kept[index])
    if (play.draws.some((item) => !bag.includes(item)))
      fail('Sorteio impossível para este saquinho.')
    if (play.draws.length > config.draws) fail('Sorteios demais.')
  }
  if (config.mechanic === 'desenho' && play.mechanic === 'desenho') {
    if (
      play.remainder !== null &&
      !(config.rule.kind === 'grupos' && config.rule.options?.includes(play.remainder))
    )
      fail('Carta desconhecida.')
    if (
      play.more !== null &&
      !(config.rule.kind === 'pares' && [config.rule.from, config.rule.to].includes(play.more))
    )
      fail('Escolha desconhecida.')
  }
  if (config.mechanic === 'cubos3d' && play.mechanic === 'cubos3d') {
    if (play.answer !== null && !config.options.includes(play.answer)) fail('Carta desconhecida.')
  }
  return state
}

/** Distingue uma jogada pronta para conferir de um começo vazio. */
export function isFaiscaGameAnswered(config: FaiscaGameConfig, raw: unknown): boolean {
  let state: ActivityFaiscaGameState
  try {
    state = parseFaiscaGameState(config, raw)
  } catch {
    return false
  }
  const play = state.play
  switch (play.mechanic) {
    case 'ninhos':
    case 'barquinho':
    case 'cubos3d':
      return play.answer !== null
    case 'balanca':
      return play.moves > 0
    case 'colar':
      return play.filled.every((value) => value !== null)
    case 'encaixe':
      return play.hole !== null
    case 'caminho':
      return play.commands.length > 0
    case 'montagem':
      return play.placed.length > 0
    case 'medir':
      return play.bigger !== null || play.difference !== null
    case 'sequencia':
      return play.slots.some((value) => value !== null)
    case 'pistas':
      return play.crossed.length > 0
    case 'sorteio':
      return (
        (config.mechanic === 'sorteio' &&
          config.questions.length > 0 &&
          play.answers.every((value) => value !== null)) ||
        play.kept.some((value) => !value) ||
        play.draws.length > 0
      )
    case 'desenho':
      return play.strokes.length > 0
  }
}
