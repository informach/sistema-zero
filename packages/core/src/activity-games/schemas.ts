import { z } from 'zod'
import {
  arquitetoBoard,
  arquitetoConfig,
  arquitetoIssue,
  arquitetoPlay,
  arquitetoSolution,
  initialArquitetoPlay,
  realizadorConfig,
  realizadorPlay,
  realizadorSolution,
  visionarioConfig,
  visionarioPlay,
  visionarioSolution,
} from './arquiteto-regras'
import {
  FAISCA_THREE_ORDERS,
  type FaiscaGridCell,
  faiscaBorderSides,
  faiscaCellsAdjacent,
  faiscaDominoTileable,
  faiscaFramePlacements,
  faiscaNetFoldsCube,
  faiscaTopView,
} from './avancado-geometria'
import { cenaDecisao } from './cenas-decisoes'
import {
  ANO_FIGURAS,
  type AnoFigura,
  card,
  cardSolution,
  cartaoIssue,
  EXPLORADOR_ARROWS,
  EXPLORADOR_BOOT_DIRECTIONS,
  EXPLORADOR_SHAPES,
  FAISCA_BEAD_COLORS,
  FAISCA_HOUSE_ITEMS,
  FAISCA_PAPER_SHAPES,
  type FaiscaCard,
  type FaiscaCardOption,
  paperMark,
} from './comum'
import {
  constructorBoard,
  constructorConfig,
  constructorIssue,
  constructorPlay,
  constructorSolution,
  initialConstructorPlay,
} from './construtor-regras'
import { decisaoValida, jogadaDecisao } from './decisoes'
import {
  EXPLORADOR_CONFIGS,
  EXPLORADOR_LOGICA,
  EXPLORADOR_MECHANIC_LABELS,
  EXPLORADOR_MECHANICS,
  EXPLORADOR_PLAYS,
  EXPLORADOR_SOLUTIONS,
  type ExploradorLogica,
  type ExploradorMechanic,
  isAulaExploradorMechanic,
  isAulaFaiscaMechanic,
  isExploradorMechanic,
} from './explorador'
import {
  createFaiscaFinPlay,
  FAISCA_FIN_PLAYS,
  FAISCA_FIN_SOLUTIONS,
  type FaiscaFinConfig,
  faiscaCofrinhoConfig,
  faiscaFinAnswered,
  faiscaFinConfigIssue,
  faiscaFinPlayIssue,
  faiscaFinSolutionIssue,
  faiscaMercadoConfig,
  faiscaMochilaConfig,
  faiscaPotesConfig,
} from './financas-schemas'
import { type FaiscaCell, faiscaFittingTurns, faiscaPlacedCells } from './geometry'
import {
  initialInventorPlay,
  inventorBoard,
  inventorConfig,
  inventorIssue,
  inventorPlay,
  inventorSolution,
} from './inventor-regras'
import {
  etapaDoPlano,
  jogadaDoPlano,
  movimentoInvalido,
  movimentoVazio,
  parteProntaNoPlano,
  prontoNoPlano,
  regraDoPlano,
} from './planejamento'
import { emptyVilaPlay, vilaBoard, vilaConfig, vilaPlay, vilaSolution } from './vila-regras'

export type ExploradorShape = (typeof EXPLORADOR_SHAPES)[number]
export type ExploradorArrow = (typeof EXPLORADOR_ARROWS)[number]
export type ExploradorBootDirection = (typeof EXPLORADOR_BOOT_DIRECTIONS)[number]

export {
  ANO_FIGURAS,
  type AnoFigura,
  EXPLORADOR_ARROWS,
  EXPLORADOR_BOOT_DIRECTIONS,
  EXPLORADOR_MECHANIC_LABELS,
  EXPLORADOR_MECHANICS,
  EXPLORADOR_SHAPES,
  type ExploradorMechanic,
  FAISCA_BEAD_COLORS,
  FAISCA_HOUSE_ITEMS,
  FAISCA_PAPER_SHAPES,
  type FaiscaCard,
  type FaiscaCardOption,
  isAulaExploradorMechanic,
  isAulaFaiscaMechanic,
  isExploradorMechanic,
}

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
  // Intermediário: quatro mecânicas novas.
  'espelho',
  'roda',
  'casas',
  'combinacoes',
  // Avançado: dez brinquedos novos.
  'filas',
  'malha',
  'molduras',
  'dominos',
  'regua',
  'contorno',
  'noites',
  'tocaaqui',
  'fotos',
  'moldes',
  // Explorador (7–8 anos): uma mecânica por jogo, na pasta `explorador/`.
  ...EXPLORADOR_MECHANICS,
  // Educação financeira · Básico: quatro brinquedos de dinheiro (`financas-schemas.ts`).
  'mercado',
  'mochila',
  'cofrinho',
  'potes',
  'fin_realizador',
  'fin_visionario',
  'fin_arquiteto',
  'fin_inventor',
  'fin_construtor',
  'vila',
  'decisoes',
  'planejamento',
] as const
export type FaiscaGameMechanic = (typeof FAISCA_GAME_MECHANICS)[number]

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
  'ovinhos',
  'lagarta',
  'casulo',
  'borboleta',
  'pintinho',
  'maca',
  'estrela',
  'gato',
  'peixe',
] as const
/** Figuras do trem (tema do colar): a cor da conta vira figura. */
export const FAISCA_TRAIN_PICTURES = { amarelo: 'sol', azul: 'lua', rosa: 'estrela' } as const
export const FAISCA_WEEK_DAYS = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
] as const
export const FAISCA_TRAIL_COLORS = ['azul', 'laranja', 'verde', 'rosa', 'roxo'] as const
export const FAISCA_HOUSE_RULES = [
  'em',
  'nao_em',
  'pontas',
  'nao_pontas',
  'direita',
  'antes',
] as const
export const FAISCA_WAYPOINTS = ['maca', 'flor'] as const
export const FAISCA_COMBO_ITEMS = [
  'cartola',
  'bone',
  'amarela',
  'verde',
  'roxa',
  'morango',
  'chocolate',
  'menta',
  'granulado',
  'calda',
  // Cores das listras das bandeiras (Avançado).
  'vermelha',
  'azul',
] as const
export const FAISCA_CARD_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const
/** Estrela e lua nos saquinhos; coração na caixa do Avançado; azul e vermelho, meias e bolas. */
export const FAISCA_CHANCE_ITEMS = ['estrela', 'lua', 'coracao', 'azul', 'vermelho'] as const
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
/** Cartas de bolinhas: até 12 (o Intermediário conta até doze). */
const options = z.array(int(0, 12)).min(2).max(4).refine(unique).readonly()
const explanation = z.string().trim().min(1).max(800)
const bead = z.enum(FAISCA_BEAD_COLORS)
const picture = z.enum(FAISCA_PICTURES)
const cell = z.tuple([int(-2, 12), int(-2, 12)]).readonly()
const cells = z.array(cell).min(1).max(16).refine(unique).readonly()
const point = z.strictObject({ x: int(0, 9), y: int(0, 9) }).readonly()
const answer = int(0, 12).nullable()
const shortText = z.string().trim().min(1).max(200)

const ninhos = z
  .strictObject({
    mechanic: z.literal('ninhos'),
    /** Quem se move (passarinhos; no tema filhotes, as minhocas). */
    birds: int(1, 12),
    /** Os lugares (ninhos; no tema filhotes, os filhotes). */
    nests: int(1, 8),
    /** Quantos cabem em cada lugar: 2 no “duas minhocas para cada filhote”. */
    perNest: int(2, 3).optional(),
    /** filhotes (Intermediário); carrinhos: crianças nos carrinhos da montanha-russa (Avançado). */
    theme: z.enum(['filhotes', 'carrinhos']).optional(),
    /** `minimo`: sentar todos usando o menor número de lugares (Avançado). */
    question: z.enum([
      'nos_ninhos',
      'sem_ninho',
      'ninhos_faltam',
      'alimentar',
      'faltam',
      'total',
      'minimo',
    ]),
    options: options.optional(),
    card: card.optional(),
  })
  .readonly()
const barquinho = z
  .strictObject({
    mechanic: z.literal('barquinho'),
    /** Quantos há no começo; com `ask: 'inicio'`, quantos há no FIM (a viagem volta). */
    start: int(0, 12),
    moves: z
      .array(z.strictObject({ dir: z.enum(['in', 'out']), count: int(1, 5) }).readonly())
      .min(1)
      .max(3)
      .readonly()
      .optional(),
    /** Paradas em que gente entra E sai ao mesmo tempo (no lugar de `moves`). */
    stops: z
      .array(z.strictObject({ in: int(0, 5), out: int(0, 5) }).readonly())
      .min(1)
      .max(3)
      .readonly()
      .optional(),
    theme: z.enum(['onibus', 'elevador']).optional(),
    ask: z.enum(['fim', 'inicio']).optional(),
    /** Sem cartas só no `criar`. */
    options: options.optional(),
    /**
     * Avançado, criar: a criança escolhe quanto entra (+) ou sai (−) em cada andar e faz o elevador
     * chegar com `target`; `ways` jeitos diferentes. Cada andar muda alguma coisa.
     */
    goal: z.literal('criar').optional(),
    target: int(0, 12).optional(),
    floors: int(1, 3).optional(),
    ways: int(1, 3).optional(),
    capacity: int(2, 12).optional(),
    card: card.optional(),
  })
  .readonly()
const balanca = z
  .strictObject({
    mechanic: z.literal('balanca'),
    left: int(0, 12),
    right: int(0, 12),
    maxMoves: int(1, 12).optional(),
    /** Melancias no prato esquerdo, que fica fixo; cada uma pesa `weight` maçãs. */
    melons: z
      .strictObject({ count: int(1, 3), weight: int(2, 4) })
      .readonly()
      .optional(),
    /** Maçãs na cesta, para pôr e tirar do prato direito (com melancias). */
    basket: int(1, 12).optional(),
    /**
     * Avançado: três tipos de peso, do mais pesado ao mais leve (frutas: melancia 4, abacaxi 2,
     * maçã 1; caixas: grande 6, média 3, pequena 1). `left` é o prato fixo, `basket` a cesta. As
     * balancinhas-dica mostram as trocas. Com `fruits`, `left`/`right` da raiz são 0.
     */
    fruits: z
      .strictObject({
        theme: z.enum(['frutas', 'caixas']),
        left: z.tuple([int(0, 3), int(0, 3), int(0, 6)]).readonly(),
        basket: z.tuple([int(0, 3), int(0, 6), int(0, 12)]).readonly(),
      })
      .readonly()
      .optional(),
    /** Equilibrar com o MENOR número de peças. */
    fewest: z.boolean().optional(),
    card: card.optional(),
  })
  .readonly()
const colar = z
  .strictObject({
    mechanic: z.literal('colar'),
    colors: z.array(bead).min(2).max(4).refine(unique).readonly(),
    /** O colar tem ao menos 4 contas; o trem pode mostrar só 3 vagões (um pedaço). */
    beads: z.array(bead.nullable()).min(3).max(16).readonly(),
    leaf: z.array(int(0, 15)).max(4).refine(unique).readonly().optional(),
    cut: z.boolean(),
    /**
     * Tema trem: `beads` são os vagões à vista, os outros até `wagons` estão no túnel. Pergunta o
     * vagão da bandeira (`flag`, contando do 1) ou quantas figuras de uma cor (`countOf`).
     */
    train: z
      .strictObject({
        wagons: int(4, 12),
        flag: int(1, 12).optional(),
        countOf: bead.optional(),
      })
      .readonly()
      .optional(),
    /**
     * Avançado, criar: `beads` é o bloco (todas vazias); o colar repete o bloco até `length` contas
     * e a conta `position` (contando do 1) tem de sair `color`, usando exatamente `colors` cores.
     */
    create: z
      .strictObject({ length: int(4, 16), position: int(1, 16), color: bead, colors: int(1, 4) })
      .readonly()
      .optional(),
    ways: int(1, 3).optional(),
    card: card.optional(),
  })
  .readonly()
const encaixe = z
  .strictObject({
    mechanic: z.literal('encaixe'),
    /** Uma peça só (com um ou mais buracos)… */
    piece: cells.optional(),
    /** …ou duas ou três peças parecidas para um buraco só (só uma cabe). */
    pieces: z
      .array(z.strictObject({ id, cells }).readonly())
      .min(2)
      .max(3)
      .refine((pieces) => unique(pieces.map((piece) => piece.id)))
      .readonly()
      .optional(),
    holes: z
      .array(z.strictObject({ id, cells }).readonly())
      .min(1)
      .max(3)
      .refine((holes) => unique(holes.map((hole) => hole.id)))
      .readonly(),
    startTurns: int(0, 3),
    card: card.optional(),
  })
  .readonly()
const caminho = z
  .strictObject({
    mechanic: z.literal('caminho'),
    columns: int(3, 8),
    rows: int(2, 6),
    start: point,
    /** Opcional só quando as setas já vêm prontas (`given`): o brinquedo do cartão. */
    home: point.optional(),
    rocks: z.array(point).max(12).refine(unique).readonly(),
    maxCommands: int(1, 12),
    /** Paradas obrigatórias: chegar em casa passando por todas. */
    waypoints: z
      .array(
        z
          .strictObject({ x: int(0, 9), y: int(0, 9), picture: z.enum(FAISCA_WAYPOINTS) })
          .readonly(),
      )
      .max(2)
      .readonly()
      .optional(),
    /** Setas já montadas: a criança só aperta Voar (ou, com `fix`, conserta uma). */
    given: z.array(z.enum(FAISCA_PATH_COMMANDS)).min(1).max(12).readonly().optional(),
    /** Avançado: o programa `given` tem defeito; trocar SÓ UMA seta (tocar gira a seta). */
    fix: z.boolean().optional(),
    /** Avançado, todos: achar todos os programas de exatamente `length` setas que chegam. */
    goal: z.literal('todos').optional(),
    length: int(1, 8).optional(),
    /** A placa “O Zappy diz:” (o Zappy errou?). */
    claim: shortText.optional(),
    card: card.optional(),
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
    /** Casas já ocupadas (cinza), em volta do alvo. */
    blocked: z.array(cell).max(16).refine(unique).readonly().optional(),
    /** Há peças a mais: elas podem ficar na bandeja. */
    spare: z.boolean().optional(),
    card: card.optional(),
  })
  .readonly()
const snake = z
  .strictObject({
    id,
    color: z.enum(['verde', 'laranja']),
    length: int(2, 9),
    offset: int(0, 6),
    /** Enrolada em zigue-zague, três gomos por linha: parece menor do que é. */
    coiled: z.boolean().optional(),
  })
  .readonly()
const medir = z
  .strictObject({
    mechanic: z.literal('medir'),
    /** Opcional só nos caminhos da formiga (`trails`). */
    snakes: z.tuple([snake, snake]).readonly().optional(),
    /** Medida de cada cobrinha em blocos: 1 pequeno, 2 grande. */
    units: z
      .tuple([int(1, 2), int(1, 2)])
      .readonly()
      .optional(),
    /** Com `units`: a criança põe os blocos (senão eles já aparecem desenhados). */
    fill: z.boolean().optional(),
    /** Caminhos da formiga na malha de pontos, em pedacinhos de uma unidade. */
    trails: z
      .array(
        z
          .strictObject({
            id,
            color: z.enum(FAISCA_TRAIL_COLORS),
            points: z.array(point).min(2).max(13).readonly(),
          })
          .readonly(),
      )
      .min(2)
      .max(5)
      .refine((items) => unique(items.map((item) => item.id)))
      .readonly()
      .optional(),
    card: card.optional(),
    asks: z
      .array(z.enum(['maior', 'diferenca', 'quantos']))
      .min(0)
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
    card: card.optional(),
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
    /**
     * Avançado: as pistas viram perguntas (“Tem chifre?”) que a criança escolhe; `yes` é a resposta
     * do monstrinho do Zappy. Ela pode fazer no máximo `choose` perguntas.
     */
    choose: int(1, 3).optional(),
    card: card.optional(),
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
    /** Até 6: no pior caso do Avançado dá para tirar a gaveta inteira. */
    draws: int(0, 6),
    /** Segundo saquinho: em qual é mais fácil tirar estrela? (`bag` é o primeiro) */
    compareWith: z.array(chanceItem).min(1).max(6).readonly().optional(),
    /** Itens na mesa para pôr no saquinho: arrumar para estrela e lua terem a mesma chance. */
    equalize: z.array(chanceItem).max(6).readonly().optional(),
    /** Tirar sem olhar até ter certeza de pegar este item (o brinquedo do cartão). */
    guarantee: chanceItem.optional(),
    /**
     * Avançado, criar: montar a caixa (`bag` são os tipos da bandeja) para que `may` possa sair, mas
     * não seja certo, e `never` seja impossível; `ways` caixas diferentes.
     */
    build: z
      .strictObject({ may: chanceItem, never: chanceItem, max: int(2, 8) })
      .readonly()
      .optional(),
    ways: int(1, 3).optional(),
    /**
     * Avançado, o pior caso: `bag` é o que há na gaveta; quantas tirar para ter CERTEZA de um par da
     * mesma cor (`par`) ou das duas cores (`cores`). “E se der azar?” tira na ordem do azar.
     */
    worst: z.enum(['par', 'cores']).optional(),
    theme: z.enum(['meias', 'bolas']).optional(),
    options: options.optional(),
    card: card.optional(),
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
    card: card.optional(),
  })
  .readonly()
const cubos3d = z
  .strictObject({
    mechanic: z.literal('cubos3d'),
    cubes: z
      .array(z.tuple([int(0, 4), int(0, 3), int(0, 3)]).readonly())
      .min(1)
      .max(12)
      .refine(unique)
      .readonly(),
    /** Sem cartas só na vista de cima. */
    options: options.optional(),
    /** Avançado: pintar na malha a vista de cima da construção (sem cartas). */
    view: z.literal('cima').optional(),
    /** Caixa a completar (largura, altura, fundo): a pergunta vira “quantos faltam?”. */
    target: z
      .tuple([int(1, 5), int(1, 3), int(1, 3)])
      .readonly()
      .optional(),
    card: card.optional(),
  })
  .readonly()
const espelho = z
  .strictObject({
    mechanic: z.literal('espelho'),
    /** Colunas de cada metade; o espelho fica entre `columns - 1` e `columns`. */
    columns: int(2, 4),
    rows: int(2, 5),
    colors: z.array(bead).min(1).max(2).refine(unique).readonly(),
    /** pintar: a criança pinta a metade direita. dobra: papel dobrado com furos (brinquedo do cartão). */
    mode: z.enum(['pintar', 'dobra']),
    /** Quadradinhos pintados da metade esquerda (modo pintar). */
    cells: z
      .array(z.strictObject({ x: int(0, 3), y: int(0, 4), color: bead }).readonly())
      .max(10)
      .readonly(),
    /** Furos na metade esquerda do papel dobrado (modo dobra). */
    marks: z.array(paperMark).max(4).readonly(),
    card: card.optional(),
  })
  .readonly()
const roda = z
  .strictObject({
    mechanic: z.literal('roda'),
    /** Onde o Zappy começa (0 = domingo) e como esse dia se chama na história. */
    start: int(0, 6),
    label: z.enum(['hoje', 'ontem']),
    /** Quantos dias andar a partir de `start`: o dia pedido. */
    steps: int(-6, 13),
    card: card.optional(),
  })
  .readonly()
const houseClue = z
  .strictObject({
    item: z.enum(FAISCA_HOUSE_ITEMS),
    rule: z.enum(FAISCA_HOUSE_RULES),
    /** Casa (0 a 2, da esquerda) para `em` e `nao_em`. */
    slot: int(0, 2).optional(),
    /** Para `antes` (na fila, `item` é mais alto) e `direita` (nas casas, à direita de `other`). */
    other: z.enum(FAISCA_HOUSE_ITEMS).optional(),
  })
  .readonly()
const casas = z
  .strictObject({
    mechanic: z.literal('casas'),
    /**
     * casas: bichos em três casas (azul, amarela, verde). fila: crianças do mais alto ao mais baixo.
     * cadeiras (Avançado): três cadeiras numa fila, a janela à esquerda (lugar 0).
     */
    mode: z.enum(['casas', 'fila', 'cadeiras']),
    items: z.array(z.enum(FAISCA_HOUSE_ITEMS)).length(3).refine(unique).readonly(),
    clues: z.array(houseClue).min(1).max(3).refine(unique).readonly(),
    /** Avançado, criar: as pistas deixam mais de um jeito; mostrar `ways` jeitos diferentes. */
    goal: z.literal('criar').optional(),
    ways: int(1, 3).optional(),
    claim: shortText.optional(),
    card: card.optional(),
  })
  .readonly()
const combinacoes = z
  .strictObject({
    mechanic: z.literal('combinacoes'),
    /** bandeiras (Avançado): listra de cima × listra de baixo, cores diferentes; achar todas. */
    theme: z.enum(['roupas', 'sorvete', 'bandeiras']),
    /** Linhas da tabela (chapéus, sabores) e colunas (camisetas, coberturas). */
    rows: z.array(z.enum(FAISCA_COMBO_ITEMS)).min(2).max(3).refine(unique).readonly(),
    columns: z.array(z.enum(FAISCA_COMBO_ITEMS)).min(2).max(3).refine(unique).readonly(),
    card: card.optional(),
  })
  .readonly()

// ── Avançado: brinquedos novos ───────────────────────────────────────────────────────────

/** Duas filas de crianças; ligar pares (uma de cima com uma de baixo) mostra quem sobra. */
const filas = z
  .strictObject({
    mechanic: z.literal('filas'),
    top: int(1, 8),
    bottom: int(1, 8),
    /** A fila que PARECE maior (espalhada): a pegadinha. */
    longer: z.enum(['top', 'bottom']),
    claim: shortText,
    card: card.optional(),
  })
  .readonly()
/** Pintar casas de uma malha: a figura `target` (vale em qualquer lugar da malha). */
const malha = z
  .strictObject({
    mechanic: z.literal('malha'),
    columns: int(3, 6),
    rows: int(3, 6),
    /** As figuras de exemplo, em ordem (figura 1, 2, 3…). */
    shown: z.array(cells).min(1).max(4).readonly(),
    /** O número da figura pedida e as suas casas. */
    label: int(2, 9),
    target: cells,
    /** A regra, dita no erro (“Cada figura ganha UM em cima e UM do lado.”). */
    rule: shortText,
    card: card.optional(),
  })
  .readonly()
const frameSize = z.tuple([int(1, 4), int(1, 4)]).readonly()
/** Molduras transparentes sobre uma figura em malha: achar TODOS os quadrados (ou fileiras). */
const molduras = z
  .strictObject({
    mechanic: z.literal('molduras'),
    columns: int(1, 4),
    rows: int(1, 4),
    /** Tamanhos das molduras da bandeja (largura × altura). */
    frames: z.array(frameSize).min(1).max(4).refine(unique).readonly(),
    /** Como o Zappy chama o que se procura. */
    noun: z.enum(['quadrado', 'fileira']),
    card: card.optional(),
  })
  .readonly()
/** Cobrir uma figura com dominós (tocar em duas casas vizinhas) ou mostrar que não dá. */
const dominos = z
  .strictObject({
    mechanic: z.literal('dominos'),
    cells,
    /** Criar: cobrir de `ways` jeitos diferentes (só em figura que dá para cobrir). */
    ways: int(1, 3).optional(),
    claim: shortText.optional(),
    card: card.optional(),
  })
  .readonly()
/** A régua quebrada: marcas de `start` a `end`; o objeto vai de `from` a `to`. */
const regua = z
  .strictObject({
    mechanic: z.literal('regua'),
    start: int(0, 11),
    end: int(1, 12),
    from: int(0, 11),
    to: int(1, 12),
    object: z.enum(['fita', 'lapis']),
    /** Sem cartas só no brinquedo do cartão. */
    options: options.optional(),
    card: card.optional(),
  })
  .readonly()
/** A volta da formiga em duas figuras: contar os lados da borda e escolher a volta maior. */
const contorno = z
  .strictObject({
    mechanic: z.literal('contorno'),
    figures: z
      .array(z.strictObject({ id, name: z.string().trim().min(1).max(40), cells }).readonly())
      .length(2)
      .refine((items) => unique(items.map((item) => item.id)))
      .readonly(),
    claim: shortText,
    card: card.optional(),
  })
  .readonly()
/**
 * Uma faixa de dias (dia da semana de cada placa, 0 = domingo) com luas entre eles (as noites).
 * noites: quantas noites de `today` até `event`. vizinhos: todos os dias seguidos a `day`.
 * dia: ontem foi `today`; andar `steps` dias (o brinquedo do cartão).
 */
const noites = z
  .strictObject({
    mechanic: z.literal('noites'),
    days: z.array(int(0, 6)).min(3).max(9).readonly(),
    ask: z.enum(['noites', 'vizinhos', 'dia']),
    today: int(0, 8),
    event: int(0, 8).optional(),
    steps: int(1, 6).optional(),
    options: options.optional(),
    card: card.optional(),
  })
  .readonly()
/** Amigos em roda; tocar em dois desenha o toca-aqui. Achar todos, sem repetir. */
const tocaaqui = z
  .strictObject({ mechanic: z.literal('tocaaqui'), people: int(3, 6), card: card.optional() })
  .readonly()
const order = z.tuple([int(0, 2), int(0, 2), int(0, 2)]).readonly()
/** Três bichos em fila para a foto; o álbum do Zappy já tem algumas ordens. Achar as que faltam. */
const fotos = z
  .strictObject({
    mechanic: z.literal('fotos'),
    animals: z.array(z.enum(FAISCA_HOUSE_ITEMS)).length(3).refine(unique).readonly(),
    /** As fotos do Zappy: o bicho (índice de `animals`) em cada lugar, da frente para trás. */
    album: z.array(order).min(1).max(5).refine(unique).readonly(),
    claim: shortText,
    card: card.optional(),
  })
  .readonly()
/** Moldes de papel de seis quadrados: marcar TODOS os que dobram numa caixa (cubo). */
const moldes = z
  .strictObject({
    mechanic: z.literal('moldes'),
    nets: z.array(cells).min(2).max(4).readonly(),
    card: card.optional(),
  })
  .readonly()

function configIssues(config: z.infer<typeof faiscaGameConfigUnion>): [string[], string] | null {
  const quantas = config.card
    ? cartaoIssue(config.card.options.length, !isExploradorGame(config))
    : null
  if (quantas) return [['card', 'options'], quantas]
  if (isExploradorGame(config)) return exploradorLogica(config).configIssue?.(config) ?? null
  const cardIssue = config.card ? faiscaCardOptionsIssue(config) : null
  if (cardIssue) return [['card', 'options'], cardIssue]
  if (config.mechanic === 'encaixe') {
    if ((config.piece === undefined) === (config.pieces === undefined))
      return [['pieces'], 'Use uma peça só ou duas a três peças, não os dois.']
    if (config.pieces && config.holes.length !== 1)
      return [['holes'], 'Com várias peças, o encaixe tem um buraco só.']
  }
  if (config.mechanic === 'ninhos') {
    const room = config.nests * (config.perNest ?? 1)
    if (config.theme && !config.perNest)
      return [['perNest'], 'No tema filhotes, diga quantas minhocas cada filhote come.']
    if (config.question === 'alimentar') {
      if (config.birds < room) return [['birds'], 'Para dar comida a todos, faltam minhocas.']
    } else if (config.question === 'minimo') {
      if (config.theme !== 'carrinhos') return [['theme'], 'O mínimo é dos carrinhos.']
      if (config.birds > room) return [['birds'], 'Precisa caber todo mundo nos carrinhos.']
      if (config.options) return [['options'], 'Sentar no mínimo não usa cartas.']
      if (faiscaMinimumSeats(config) === config.nests)
        return [['nests'], 'Deixe carrinho a mais, para o mínimo valer.']
    } else if (!config.options) return [['options'], 'Escolha as cartas da pergunta.']
    if (config.theme === 'carrinhos' && config.question !== 'minimo' && !config.card)
      return [['question'], 'Os carrinhos perguntam o mínimo.']
    if (config.question === 'faltam' && config.birds >= room)
      return [['birds'], 'Para perguntar quantas faltam, precisa faltar alguma.']
  }
  if (config.mechanic === 'barquinho' && config.goal === 'criar') {
    if (config.theme !== 'elevador') return [['theme'], 'Inventar a viagem é no elevador.']
    if (config.moves || config.stops || config.options || config.ask)
      return [['goal'], 'No criar, a criança escolhe as paradas: sem passos, paradas nem cartas.']
    if (config.target === undefined || !config.floors || !config.ways)
      return [['target'], 'Diga a meta, os andares e quantos jeitos.']
    if (config.target === config.start) return [['target'], 'A meta não pode ser o começo.']
    if (config.target > (config.capacity ?? 8) || config.start > (config.capacity ?? 8))
      return [['capacity'], 'A meta precisa caber no elevador.']
    if (config.card) return [['card'], 'Inventar não é cartão de desafio.']
  } else if (config.mechanic === 'barquinho') {
    if (
      config.goal ||
      config.target !== undefined ||
      config.floors ||
      config.ways ||
      config.capacity
    )
      return [['goal'], 'Meta, andares e jeitos só no criar.']
    if (!config.options) return [['options'], 'Escolha as cartas da pergunta.']
    if (!config.moves === !config.stops)
      return [['moves'], 'Use passos (entra ou sai) ou paradas, um dos dois.']
    const changes = config.stops
      ? config.stops.flatMap((stop) => [stop.in, -stop.out])
      : (config.moves ?? []).map((move) => (move.dir === 'in' ? move.count : -move.count))
    let total = config.ask === 'inicio' ? config.start - faiscaBusDelta(config) : config.start
    if (total < 0 || total > 12) return [['start'], 'O começo da viagem precisa ter de 0 a 12.']
    for (const change of changes) {
      total += change
      if (total < 0 || total > 12)
        return [['moves'], 'Em todo momento precisa haver de 0 a 12 passageiros.']
    }
  }
  if (config.mechanic === 'balanca' && config.fruits) {
    const weight = faiscaWeightOf(config.fruits.theme, config.fruits.left)
    if (config.melons || config.basket !== undefined || config.maxMoves !== undefined)
      return [['fruits'], 'Com os três pesos não há melancias soltas, cesta de maçãs nem limite.']
    if (config.left !== weight || config.right !== 0)
      return [['left'], 'Com os três pesos, `left` é o peso do prato fixo e `right` começa em 0.']
    if (weight === 0) return [['fruits', 'left'], 'Ponha algo no prato fixo.']
    if (faiscaFewestPieces(config.fruits.theme, config.fruits.basket, weight) === null)
      return [['fruits', 'basket'], 'A cesta precisa ter peças para equilibrar.']
  } else if (config.mechanic === 'balanca' && config.fewest) {
    return [['fewest'], 'O menor número de peças é com os três pesos.']
  } else if (config.mechanic === 'balanca' && config.melons) {
    const heavy = config.melons.count * config.melons.weight + config.left
    if (config.basket === undefined) return [['basket'], 'Ponha maçãs na cesta.']
    if (config.maxMoves !== undefined)
      return [['maxMoves'], 'Com melancias não há limite de passadas.']
    if (heavy === config.right) return [['right'], 'A balança não pode começar equilibrada.']
    if (heavy > 12 || config.basket + config.right < heavy)
      return [['basket'], 'A cesta precisa ter maçãs para equilibrar, até 12 no prato.']
  } else if (config.mechanic === 'balanca') {
    if (config.basket !== undefined) return [['basket'], 'A cesta só existe com melancias.']
    if ((config.left + config.right) % 2 !== 0)
      return [['right'], 'A balança só equilibra com um total par de maçãs.']
    if (config.left === config.right) return [['right'], 'A balança não pode começar equilibrada.']
  }
  if (config.mechanic === 'colar' && config.create) {
    const { length, position, color, colors } = config.create
    if (config.train || config.cut || config.leaf?.length)
      return [['create'], 'Inventar o bloco não usa trem, corte nem folha.']
    if (config.beads.some((value) => value !== null))
      return [['beads'], 'No criar, o bloco começa vazio.']
    if (position > length) return [['create'], 'A conta marcada fica dentro do colar.']
    if (!config.colors.includes(color)) return [['create'], 'A cor pedida está na paleta.']
    if (colors > config.colors.length || colors > config.beads.length)
      return [['create'], 'Não há cores ou contas para isso.']
    if (!config.ways) return [['ways'], 'Diga quantos colares diferentes.']
    if (config.card) return [['card'], 'Inventar não é cartão de desafio.']
  } else if (config.mechanic === 'colar' && config.ways)
    return [['ways'], 'Jeitos diferentes só no criar.']
  if (config.mechanic === 'colar' && !config.train && !config.create && config.beads.length < 4)
    return [['beads'], 'O colar precisa de pelo menos quatro contas.']
  if (config.mechanic === 'colar' && config.train) {
    const { wagons, flag, countOf } = config.train
    if (config.beads.some((value) => value === null))
      return [['beads'], 'No trem, os vagões à vista já vêm com figura.']
    if (config.colors.some((color) => !(color in FAISCA_TRAIN_PICTURES)))
      return [['colors'], 'O trem usa sol (amarelo), lua (azul) e estrela (rosa).']
    if (config.beads.some((value) => value !== null && !config.colors.includes(value)))
      return [['beads'], 'Os vagões precisam usar figuras da paleta.']
    if (config.beads.length >= wagons) return [['train'], 'Deixe vagões dentro do túnel.']
    if ((flag === undefined) === (countOf === undefined))
      return [['train'], 'Pergunte o vagão da bandeira ou quantas figuras, um dos dois.']
    if (flag !== undefined && (flag <= config.beads.length || flag > wagons))
      return [['train', 'flag'], 'A bandeira fica num vagão dentro do túnel.']
    if (countOf !== undefined && !config.colors.includes(countOf))
      return [['train', 'countOf'], 'Conte uma figura do trem.']
    if (countOf !== undefined && !config.card)
      return [['card'], 'Contar as figuras do trem é o brinquedo do cartão.']
    if (config.leaf?.length || config.cut) return [['train'], 'O trem não usa folha nem corte.']
  } else if (config.mechanic === 'colar' && !config.create) {
    const blanks = config.beads.flatMap((value, index) => (value === null ? [index] : []))
    if (blanks.length === 0) return [['beads'], 'Deixe ao menos uma conta para a criança.']
    if (config.beads.some((value) => value !== null && !config.colors.includes(value)))
      return [['beads'], 'As contas mostradas precisam estar na paleta.']
    if (config.leaf?.some((index) => !blanks.includes(index)))
      return [['leaf'], 'A folha só cobre contas que a criança vai preencher.']
  }
  if (config.mechanic === 'caminho') {
    const inside = (p: { x: number; y: number }) => p.x < config.columns && p.y < config.rows
    const same = (a: { x: number; y: number }, b?: { x: number; y: number }) =>
      b !== undefined && a.x === b.x && a.y === b.y
    const stops = config.waypoints ?? []
    if (
      ![config.start, ...(config.home ? [config.home] : []), ...config.rocks, ...stops].every(
        inside,
      )
    )
      return [['rocks'], 'Tudo precisa ficar dentro da malha.']
    if (config.rocks.some((rock) => same(rock, config.start) || same(rock, config.home)))
      return [['rocks'], 'A pedra não pode estar no começo nem na casa.']
    if (
      stops.some(
        (stop) =>
          same(stop, config.start) ||
          same(stop, config.home) ||
          config.rocks.some((rock) => same(rock, stop)),
      ) ||
      new Set(stops.map((stop) => `${stop.x},${stop.y}`)).size !== stops.length
    )
      return [['waypoints'], 'Cada parada fica numa casa livre só dela.']
    if (config.fix) {
      if (!config.given || !config.home) return [['given'], 'Conserte um programa que existe.']
      if (config.card || config.goal) return [['fix'], 'Consertar é uma rodada só dela.']
      if (faiscaTracePath(config, config.given).reached)
        return [['given'], 'O programa com defeito não pode chegar em casa.']
      if (faiscaFixes(config).length !== 1)
        return [['given'], 'Só uma troca de seta pode consertar o programa.']
    } else if (config.given) {
      if (!config.card) return [['card'], 'Setas prontas só no brinquedo do cartão.']
      if (config.given.length > config.maxCommands)
        return [['given'], 'As setas prontas passam do limite.']
      if (faiscaTracePath(config, config.given).blockedAt !== null)
        return [['given'], 'Com as setas prontas o Zappy bate ou sai da malha.']
    } else {
      if (!config.home) return [['home'], 'Marque a casa do Zappy.']
      const shortest = faiscaShortestPath(config)
      if (shortest === null || shortest > config.maxCommands)
        return [
          ['maxCommands'],
          'O Zappy precisa conseguir chegar em casa com as setas permitidas.',
        ]
    }
    if (config.goal === 'todos') {
      if (!config.length || config.length > config.maxCommands)
        return [['length'], 'Diga com quantas setas, dentro do limite.']
      if (config.given || config.waypoints?.length)
        return [['goal'], 'Achar todos parte de setas vazias, sem paradas.']
      const total = faiscaPathsOfLength(config).length
      if (total < 2 || total > 8) return [['length'], 'Precisa haver de 2 a 8 caminhos.']
    } else if (config.length !== undefined) return [['length'], 'O tamanho é só no achar todos.']
    if (config.fix && !config.claim) return [['claim'], 'O programa com defeito vem com a placa.']
  }
  if (config.mechanic === 'montagem' && config.blocked) {
    const target = new Set(config.target.map(([x, y]) => `${x},${y}`))
    if (config.blocked.some(([x, y]) => target.has(`${x},${y}`)))
      return [['blocked'], 'As casas ocupadas ficam fora do alvo.']
  }
  if (config.mechanic === 'medir' && config.trails) {
    if (config.snakes || config.units || config.asks.length)
      return [['trails'], 'Os caminhos da formiga não usam cobrinhas.']
    if (!config.card) return [['card'], 'Os caminhos da formiga são um cartão de desafio.']
    for (const trail of config.trails)
      if (faiscaTrailLength(trail.points) === null)
        return [['trails'], 'Cada caminho anda de um ponto ao vizinho, sem pular.']
  } else if (config.mechanic === 'medir') {
    if (!config.snakes) return [['snakes'], 'Desenhe as duas cobrinhas.']
    const [a, b] = config.snakes
    if (a.id === b.id) return [['snakes'], 'As duas cobrinhas precisam de nomes diferentes.']
    if (!config.asks.length) return [['asks'], 'Faça ao menos uma pergunta.']
    if (config.units) {
      if (config.snakes.some((item, index) => item.length % (config.units?.[index] ?? 1) !== 0))
        return [['units'], 'Os blocos precisam cobrir cada cobrinha sem sobrar.']
      if (config.units[0] === config.units[1] && a.length === b.length)
        return [['snakes'], 'As duas cobrinhas precisam ter tamanhos diferentes.']
      if (config.snakes.some((item) => item.offset !== 0))
        return [['snakes'], 'Medindo com blocos, as cobrinhas começam na parede.']
      if (config.asks.includes('quantos')) {
        const blocks = b.length / config.units[1]
        if (!config.options?.includes(blocks))
          return [['options'], 'As cartas precisam incluir quantos blocos cobrem a segunda.']
      }
    } else {
      if (a.length === b.length)
        return [['snakes'], 'As duas cobrinhas precisam ter tamanhos diferentes.']
      if (config.asks.includes('quantos') || config.fill)
        return [['units'], 'Para contar blocos, diga o tamanho dos blocos.']
    }
    if (
      config.asks.includes('diferenca') &&
      !config.options?.includes(Math.abs(a.length - b.length))
    )
      return [['options'], 'As cartas precisam incluir a diferença.']
  }
  if (config.mechanic === 'sequencia' && config.cards.length < config.slots)
    return [['slots'], 'São necessárias cartas para todas as casinhas.']
  if (config.mechanic === 'pistas' && config.choose !== undefined) {
    if (config.askUseless) return [['askUseless'], 'Escolhendo perguntas, não há pista inútil.']
    if (config.clues.length <= config.choose)
      return [['clues'], 'Ofereça mais perguntas do que a criança pode fazer.']
    const best = faiscaBestQuestions(config)
    if (best === null) return [['clues'], 'As perguntas precisam conseguir achar o monstrinho.']
  }
  if (config.mechanic === 'pistas') {
    for (const item of config.clues) {
      if (item.about === 'cor' && !item.color)
        return [['clues'], 'A pista de cor precisa dizer a cor.']
      if (item.about === 'olhos' && !item.eyes)
        return [['clues'], 'A pista de olhos precisa dizer quantos.']
    }
  }
  if (config.mechanic === 'sorteio') {
    const modes = [
      config.questions.length > 0 || config.arrange !== undefined,
      config.compareWith !== undefined,
      config.equalize !== undefined,
      config.guarantee !== undefined,
      config.build !== undefined,
      config.worst !== undefined,
    ].filter(Boolean).length
    if (modes !== 1)
      return [
        ['questions'],
        'Escolha uma brincadeira: perguntar, comparar dois saquinhos, igualar, ter certeza, montar a caixa ou o pior caso.',
      ]
    if (config.build) {
      const { may, never } = config.build
      if (may === never) return [['build'], 'O que pode sair e o que nunca sai são diferentes.']
      if (![may, never].every((item) => config.bag.includes(item)) || config.bag.length < 3)
        return [['bag'], 'A bandeja tem o que pode, o que nunca e mais alguma coisa.']
      if (!config.ways) return [['ways'], 'Diga quantas caixas diferentes.']
      if (config.draws !== 0 || config.options || config.card)
        return [['build'], 'Montar a caixa não sorteia nem usa cartas.']
    } else if (config.ways) return [['ways'], 'Jeitos diferentes só no montar a caixa.']
    if (config.worst) {
      const kinds = new Set(config.bag)
      if (kinds.size !== 2 || [...kinds].some((item) => item !== 'azul' && item !== 'vermelho'))
        return [['bag'], 'O pior caso usa azuis e vermelhas.']
      if (!config.theme) return [['theme'], 'Meias ou bolas?']
      if (config.draws !== config.bag.length)
        return [['draws'], 'No pior caso dá para tirar tudo: `draws` é o tamanho da gaveta.']
      if (!config.card && !config.options?.includes(faiscaWorstCase(config)))
        return [['options'], 'As cartas precisam incluir a resposta.']
    } else if (config.theme || config.options) return [['theme'], 'Tema e cartas só no pior caso.']
    if (config.equalize) {
      const stars = [...config.bag, ...config.equalize].filter((item) => item === 'estrela').length
      const moons = config.bag.length + config.equalize.length - stars
      if (stars === 0 || moons === 0)
        return [['equalize'], 'Para igualar, precisa haver estrela e lua.']
      const bagStars = config.bag.filter((item) => item === 'estrela').length
      if (bagStars * 2 === config.bag.length)
        return [['bag'], 'O saquinho não pode começar com a mesma chance.']
    }
    if (config.guarantee && !config.bag.includes(config.guarantee))
      return [['guarantee'], 'O saquinho precisa ter o item que se quer tirar.']
    if (config.guarantee && !config.card)
      return [['card'], 'Tirar até ter certeza é o brinquedo do cartão.']
  }
  if (config.mechanic === 'espelho') {
    if (config.colors.length > 1 && config.mode === 'dobra')
      return [['colors'], 'O papel dobrado tem uma cor só.']
    if (config.mode === 'pintar') {
      if (!config.cells.length) return [['cells'], 'Pinte ao menos um quadradinho da asa.']
      if (config.marks.length) return [['marks'], 'Furos só no papel dobrado.']
      if (config.cells.some((item) => item.x >= config.columns || item.y >= config.rows))
        return [['cells'], 'Os quadradinhos ficam na metade esquerda.']
      if (config.cells.some((item) => !config.colors.includes(item.color)))
        return [['cells'], 'Use as cores da paleta.']
      if (new Set(config.cells.map((item) => `${item.x},${item.y}`)).size !== config.cells.length)
        return [['cells'], 'Um quadradinho aparece duas vezes.']
    } else {
      if (!config.marks.length) return [['marks'], 'Faça ao menos um furo no papel.']
      if (config.cells.length) return [['cells'], 'O papel dobrado não tem quadradinhos pintados.']
      if (!config.card) return [['card'], 'O papel dobrado é um cartão de desafio.']
      if (config.marks.some((item) => item.x >= config.columns || item.y >= config.rows))
        return [['marks'], 'Os furos ficam na metade dobrada.']
    }
  }
  if (config.mechanic === 'casas') {
    for (const clueItem of config.clues) {
      if (!config.items.includes(clueItem.item))
        return [['clues'], 'A pista fala de quem não está.']
      const wantsSlot = clueItem.rule === 'em' || clueItem.rule === 'nao_em'
      if (wantsSlot !== (clueItem.slot !== undefined))
        return [['clues'], 'Só as pistas “mora em” e “não mora em” dizem a casa.']
      const wantsOther = clueItem.rule === 'antes' || clueItem.rule === 'direita'
      if (wantsOther !== (clueItem.other !== undefined))
        return [['clues'], 'A pista de altura e a de direita falam de dois.']
      if (
        clueItem.other &&
        (clueItem.other === clueItem.item || !config.items.includes(clueItem.other))
      )
        return [['clues'], 'Compare duas crianças diferentes da fila.']
      if (
        config.mode === 'cadeiras' &&
        (clueItem.rule === 'pontas' ||
          clueItem.rule === 'nao_pontas' ||
          clueItem.rule === 'direita')
      )
        return [['clues'], 'Nas cadeiras, as pistas dizem onde cada um senta.']
      if ((config.mode === 'fila') !== (clueItem.rule === 'antes'))
        return [['clues'], 'Na fila, as pistas comparam alturas; nas casas, dizem onde moram.']
    }
    const solutions = faiscaHouseSolutions(config).length
    if (config.goal === 'criar') {
      if (!config.ways || solutions < config.ways)
        return [['clues'], 'As pistas precisam deixar jeitos suficientes para mostrar.']
      if (config.card) return [['card'], 'Mostrar jeitos não é cartão de desafio.']
    } else if (config.ways) return [['ways'], 'Jeitos diferentes só no criar.']
    else if (solutions !== 1)
      return [['clues'], 'As pistas precisam deixar um jeito só de arrumar.']
  }
  if (config.mechanic === 'combinacoes' && config.theme === 'bandeiras') {
    const palette = ['vermelha', 'azul', 'amarela', 'verde', 'roxa']
    if (
      config.rows.some((item) => !palette.includes(item)) ||
      config.rows.length !== config.columns.length ||
      config.rows.some((item, index) => config.columns[index] !== item)
    )
      return [['rows'], 'As duas listras usam as mesmas cores.']
  } else if (config.mechanic === 'combinacoes') {
    const groups =
      config.theme === 'roupas'
        ? [
            ['cartola', 'bone'],
            ['amarela', 'verde', 'roxa'],
          ]
        : [
            ['morango', 'chocolate', 'menta'],
            ['granulado', 'calda'],
          ]
    if (
      config.rows.some((item) => !groups[0]?.includes(item)) ||
      config.columns.some((item) => !groups[1]?.includes(item))
    )
      return [['rows'], 'Use itens do tema: chapéus e camisetas, ou sabores e coberturas.']
  }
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
  if (config.mechanic === 'cubos3d' && config.view) {
    if (config.target || config.options)
      return [['view'], 'A vista de cima não usa caixa nem cartas.']
    if (!cubesConnectedToGround(config.cubes))
      return [['cubes'], 'Todo cubinho precisa estar colado na construção, ligada ao chão.']
    if (config.cubes.some(([x, , z]) => x > 2 || z > 2))
      return [['cubes'], 'A construção cabe na malha 3 × 3.']
  } else if (config.mechanic === 'cubos3d' && !config.options)
    return [['options'], 'Escolha as cartas da pergunta.']
  else if (config.mechanic === 'cubos3d') {
    const options = config.options ?? []
    const has = (x: number, y: number, z: number) =>
      config.cubes.some((c) => c[0] === x && c[1] === y && c[2] === z)
    if (config.target) {
      // Na caixa com buracos, a criança põe cubinhos: cada um em cima de outro.
      if (config.cubes.some(([x, y, z]) => y > 0 && !has(x, y - 1, z)))
        return [['cubes'], 'Todo cubinho de cima precisa estar apoiado em outro.']
    } else if (!cubesConnectedToGround(config.cubes)) {
      // Na torre para contar, um cubinho pode ficar colado do lado (o escondido embaixo some).
      return [['cubes'], 'Todo cubinho precisa estar colado na construção, ligada ao chão.']
    }
    if (config.target) {
      const [w, h, d] = config.target
      if (config.cubes.some(([x, y, z]) => x >= w || y >= h || z >= d))
        return [['cubes'], 'Os cubinhos ficam dentro da caixa.']
      if (config.cubes.length >= w * h * d) return [['target'], 'Deixe buracos na caixa.']
      if (!options.includes(faiscaCubesMissing(config)))
        return [['options'], 'As cartas precisam incluir quantos faltam.']
    } else if (!options.includes(config.cubes.length))
      return [['options'], 'As cartas precisam incluir a quantidade de cubinhos.']
  }
  if (config.mechanic === 'planejamento') {
    if (config.card && (config.steps.length !== 1 || config.steps[0]?.mode !== 'comparar'))
      return [['card'], 'O cartão abre uma comparação.']
    for (const step of config.steps) {
      if (
        ['cesta', 'plano', 'dividir'].includes(step.mode) &&
        (!step.coins || step.options.some((x) => !x.pieces[0]?.value))
      )
        return [['steps'], 'Indique a carteira e os preços.']
      if (
        step.mode === 'dividir' &&
        (step.options.length > 3 ||
          step.options.reduce((a, b) => a + (b.pieces[0]?.value ?? 0), 0) > (step.coins ?? 0))
      )
        return [['steps'], 'A divisão precisa caber na carteira.']
      if (step.mode === 'comparar' && step.options.length < 2)
        return [['steps'], 'Compare pelo menos duas opções.']
    }
    return null
  }
  if (
    config.mechanic === 'fin_realizador' ||
    config.mechanic === 'fin_visionario' ||
    config.mechanic === 'fin_arquiteto' ||
    config.mechanic === 'fin_inventor' ||
    config.mechanic === 'fin_construtor' ||
    config.mechanic === 'decisoes' ||
    config.mechanic === 'vila'
  )
    return null
  if (isFaiscaFinConfig(config)) return faiscaFinConfigIssue(config)
  return avancadoIssues(config)
}

const FIN = new Set<string>(['mercado', 'mochila', 'cofrinho', 'potes'])
/** Os jogos de dinheiro (Educação financeira · Faísca), que moram em `financas-schemas.ts`. */
export function isFaiscaFinConfig(config: { mechanic: string }): config is FaiscaFinConfig {
  return FIN.has(config.mechanic)
}

/** As validações dos brinquedos novos do Avançado. */
function avancadoIssues(config: z.infer<typeof faiscaGameConfigUnion>): [string[], string] | null {
  switch (config.mechanic) {
    case 'filas':
      if (config.top === config.bottom) return [['bottom'], 'Uma das filas precisa ter mais.']
      if ((config.longer === 'top') === config.top > config.bottom)
        return [['longer'], 'A fila que parece maior é a que tem MENOS (a pegadinha).']
      return null
    case 'malha': {
      const inside = (list: readonly (readonly number[])[]) =>
        list.every(([x = 0, y = 0]) => x >= 0 && y >= 0 && x < config.columns && y < config.rows)
      if (!inside(config.target)) return [['target'], 'A figura pedida cabe na malha.']
      if (config.shown.some((figure) => figure.length >= config.target.length))
        return [['shown'], 'As figuras de exemplo são menores que a pedida.']
      return null
    }
    case 'molduras':
      if (config.frames.some(([w, h]) => w > config.columns || h > config.rows))
        return [['frames'], 'Toda moldura cabe na figura.']
      return null
    case 'dominos': {
      const tileable = faiscaDominoTileable(config.cells as FaiscaGridCell[])
      if (!faiscaCellsConnected(config.cells as FaiscaGridCell[]))
        return [['cells'], 'A figura é uma peça só.']
      if (config.ways && (!tileable || config.card || config.claim))
        return [['ways'], 'Cobrir de vários jeitos só numa figura que dá, sem placa nem cartão.']
      if (!config.ways && !config.card && tileable)
        return [['cells'], 'Numa figura que dá, peça os jeitos de cobrir.']
      if (!config.ways && !config.card && !config.claim)
        return [['claim'], 'A figura que não dá vem com a placa do Zappy.']
      return null
    }
    case 'regua':
      if (config.start >= config.end || config.end - config.start > 10)
        return [['end'], 'A régua tem de 1 a 10 pulinhos.']
      if (config.from < config.start || config.to > config.end || config.from >= config.to)
        return [['from'], 'O objeto fica em cima da régua.']
      if (!config.card && !config.options?.includes(config.to - config.from))
        return [['options'], 'As cartas precisam incluir a medida.']
      return null
    case 'contorno': {
      const [a, b] = config.figures
      if (!a || !b) return null
      const sideA = faiscaBorderSides(a.cells as FaiscaGridCell[]).length
      const sideB = faiscaBorderSides(b.cells as FaiscaGridCell[]).length
      if (sideA === sideB) return [['figures'], 'As voltas precisam ser diferentes.']
      if (sideA + sideB > 40) return [['figures'], 'Figuras pequenas: até 40 lados ao todo.']
      return null
    }
    case 'noites': {
      const n = config.days.length
      if (
        config.days.some(
          (day, index) => index > 0 && day !== ((config.days[index - 1] ?? 0) + 1) % 7,
        )
      )
        return [['days'], 'Os dias da faixa vêm em ordem.']
      if (config.today >= n) return [['today'], 'O dia de hoje está na faixa.']
      if (config.ask === 'noites') {
        if (config.event === undefined || config.event <= config.today || config.event >= n)
          return [['event'], 'O dia esperado vem depois de hoje, na faixa.']
        if (!config.card && !config.options?.includes(config.event - config.today))
          return [['options'], 'As cartas precisam incluir quantas noites.']
      } else if (config.event !== undefined)
        return [['event'], 'Só a pergunta das noites tem evento.']
      if (config.ask === 'vizinhos' && (config.today === 0 || config.today === n - 1))
        return [['today'], 'O dia marcado tem vizinhos dos dois lados.']
      if (config.ask === 'dia') {
        if (!config.steps || config.today + config.steps >= n)
          return [['steps'], 'Andar dentro da faixa.']
        if (!config.card) return [['card'], 'Andar pelos dias é o brinquedo do cartão.']
      } else if (config.steps) return [['steps'], 'Andar só na pergunta do dia.']
      if (config.ask !== 'noites' && config.options) return [['options'], 'Cartas só nas noites.']
      return null
    }
    case 'fotos':
      if (config.album.length >= FAISCA_THREE_ORDERS.length)
        return [['album'], 'Deixe fotos faltando no álbum.']
      if (config.album.some((item) => new Set(item).size !== 3))
        return [['album'], 'Cada foto tem os três bichos.']
      return null
    case 'moldes': {
      if (config.nets.some((net) => net.length !== 6))
        return [['nets'], 'Cada molde tem seis quadrados.']
      const folds = config.nets.filter((net) => faiscaNetFoldsCube(net as FaiscaGridCell[])).length
      if (folds === 0 || folds === config.nets.length)
        return [['nets'], 'Misture moldes que fecham e que não fecham.']
      return null
    }
    default:
      return null
  }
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
  espelho,
  roda,
  casas,
  combinacoes,
  filas,
  malha,
  molduras,
  dominos,
  regua,
  contorno,
  noites,
  tocaaqui,
  fotos,
  moldes,
  ...EXPLORADOR_CONFIGS,
  realizadorConfig,
  visionarioConfig,
  arquitetoConfig,
  inventorConfig,
  constructorConfig,
  vilaConfig,
  z
    .strictObject({
      mechanic: z.literal('planejamento'),
      steps: z.array(etapaDoPlano).min(1).max(4).readonly(),
      card: card.optional(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('decisoes'),
      game: int(1, 17),
      round: int(1, 3),
      card: z.never().optional(),
    })
    .readonly(),
  faiscaMercadoConfig,
  faiscaMochilaConfig,
  faiscaCofrinhoConfig,
  faiscaPotesConfig,
])
export const FaiscaGameConfigSchema = faiscaGameConfigUnion
  .superRefine((config, ctx) => {
    const issue = configIssues(config)
    if (issue) ctx.addIssue({ code: 'custom', path: issue[0], message: issue[1] })
  })
  .readonly()
export type FaiscaGameConfig = z.infer<typeof FaiscaGameConfigSchema>
export type FaiscaMonster = z.infer<typeof monster>
export type FaiscaMonsterClue = z.infer<typeof clue>
export type FaiscaHouseClue = z.infer<typeof houseClue>
export type FaiscaGameConfigOf<M extends FaiscaGameMechanic> = Extract<
  FaiscaGameConfig,
  { mechanic: M }
>

/** É um jogo do Explorador (configuração, jogada ou solução de uma mecânica de `explorador/`). */
export function isExploradorGame<T extends Readonly<{ mechanic: string }>>(
  value: T,
): value is Extract<T, { mechanic: ExploradorMechanic }> {
  return isExploradorMechanic(value.mechanic)
}

/** A lógica da mecânica do Explorador (quem chama já separou com `isExploradorGame`). */
export function exploradorLogica(
  value: Readonly<{ mechanic: string }>,
): ExploradorLogica<unknown, unknown, unknown> {
  const logicas: Readonly<Record<string, ExploradorLogica<unknown, unknown, unknown>>> =
    EXPLORADOR_LOGICA
  const logica = logicas[value.mechanic]
  if (!logica) throw new Error(`Mecânica do Explorador sem lógica: ${value.mechanic}`)
  return logica
}

const poseSchema = z
  .strictObject({ id, x: int(-2, 12), y: int(-2, 12), turns: int(0, 3) })
  .readonly()
const poses = z
  .array(poseSchema)
  .max(5)
  .refine((items) => unique(items.map((item) => item.id)))
  .readonly()

/** O porquê de cartas erradas que valem uma fala própria (“Sete é onde a fita acaba.”). */
const whys = z
  .array(z.strictObject({ value: int(0, 12), text: z.string().trim().min(1).max(300) }).readonly())
  .max(6)
  .refine((items) => unique(items.map((item) => item.value)))
  .readonly()
  .optional()

export const FaiscaGameSolutionSchema = z
  .discriminatedUnion('mechanic', [
    z
      .strictObject({
        mechanic: z.literal('ninhos'),
        answer: int(0, 12),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('barquinho'),
        /** No criar, um jeito de exemplo chega com a meta: `answer` é a meta. */
        answer: int(0, 12),
        whys,
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({ mechanic: z.literal('balanca'), explanation, card: cardSolution.optional() })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('colar'),
        block: z.array(bead).min(2).max(4).readonly(),
        cutAfter: int(1, 15).optional(),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('encaixe'),
        hole: id,
        /** A peça certa, quando há várias. */
        piece: id.optional(),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('caminho'),
        goal: z.enum(['reach', 'shortest']),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('montagem'),
        reference: poses,
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('medir'),
        /** Opcional nos caminhos da formiga, que só têm cartão. */
        bigger: id.optional(),
        difference: int(0, 9).optional(),
        /** Quantos blocos cobrem a segunda cobrinha (pergunta `quantos`). */
        count: int(0, 12).optional(),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('sequencia'),
        order: z.array(id).min(3).max(5).refine(unique).readonly(),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('pistas'),
        hidden: id,
        useless: id.optional(),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('sorteio'),
        answers: z.array(z.enum(FAISCA_CHANCE_ANSWERS)).max(2).readonly(),
        /** Com dois saquinhos: o índice (0 = `bag`, 1 = `compareWith`) onde estrela é mais fácil. */
        pick: int(0, 1).optional(),
        /** O pior caso: quantas tirar para ter certeza. */
        count: int(0, 12).optional(),
        whys,
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('desenho'),
        remainder: int(0, 9).optional(),
        more: picture.optional(),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('cubos3d'),
        answer: int(0, 12),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({ mechanic: z.literal('espelho'), explanation, card: cardSolution.optional() })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('roda'),
        answer: int(0, 6),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('casas'),
        /** Casa (ou lugar na fila) de cada item, na ordem de `items`. */
        slots: z.array(int(0, 2)).length(3).refine(unique).readonly(),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('combinacoes'),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    ...(
      ['filas', 'malha', 'molduras', 'dominos', 'contorno', 'tocaaqui', 'fotos', 'moldes'] as const
    ).map((mechanic) =>
      z
        .strictObject({
          mechanic: z.literal(mechanic),
          explanation,
          card: cardSolution.optional(),
        })
        .readonly(),
    ),
    z
      .strictObject({
        mechanic: z.literal('regua'),
        answer: int(0, 12),
        whys,
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('noites'),
        /** noites: quantas; vizinhos e dia: não há número (0). */
        answer: int(0, 12),
        whys,
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    ...EXPLORADOR_SOLUTIONS,
    z
      .strictObject({
        mechanic: z.literal('planejamento'),
        rules: z.array(regraDoPlano).max(4).readonly(),
        explanation,
        card: cardSolution.optional(),
      })
      .readonly(),
    z
      .strictObject({
        mechanic: z.literal('decisoes'),
        accepted: z.array(int(0, 4)).min(1).max(5).refine(unique).readonly(),
        hint: explanation,
        explanation,
        card: z.never().optional(),
      })
      .readonly(),
    realizadorSolution,
    visionarioSolution,
    arquitetoSolution,
    inventorSolution,
    constructorSolution,
    vilaSolution,
    ...FAISCA_FIN_SOLUTIONS,
  ])
  .readonly()
export type FaiscaGameSolution = z.infer<typeof FaiscaGameSolutionSchema>

const strokePoint = z.tuple([int(0, FAISCA_DRAW_WIDTH), int(0, FAISCA_DRAW_HEIGHT)]).readonly()
export const FaiscaGamePlaySchema = z.discriminatedUnion('mechanic', [
  z
    .strictObject({
      mechanic: z.literal('ninhos'),
      nestOf: z.array(int(0, 7).nullable()).max(12).readonly(),
      answer,
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('barquinho'),
      answer,
      /** Criar: quanto entra (+) ou sai (−) em cada andar, do 1º para cima. */
      deltas: z.array(int(-8, 8)).max(3).readonly().optional(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('balanca'),
      left: int(0, 24),
      right: int(0, 24),
      moves: int(0, 200),
      /** Três pesos: quantas peças de cada tipo no prato direito (`right` é o peso). */
      pan: z
        .tuple([int(0, 3), int(0, 6), int(0, 12)])
        .readonly()
        .optional(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('colar'),
      filled: z.array(bead.nullable()).max(16).readonly(),
      cutAfter: int(1, 15).nullable(),
      /** Trem: a figura escolhida para o vagão da bandeira. */
      flag: bead.nullable().optional(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('encaixe'),
      turns: int(0, 3),
      hole: id.nullable(),
      /** A peça escolhida, quando há várias (sem ela, a primeira). */
      piece: id.optional(),
    })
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
      /** Blocos postos em cada cobrinha (com `fill`). */
      filled: z
        .tuple([int(0, 12), int(0, 12)])
        .readonly()
        .optional(),
      count: answer.optional(),
      /** Blocos diferentes: a criança já mediu as duas com o bloco pequeno. */
      measured: z.boolean().optional(),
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
      /** Escolhendo perguntas: as perguntas feitas, em ordem, e o monstrinho tocado no fim. */
      asked: z.array(id).max(5).refine(unique).readonly().optional(),
      pick: id.nullable().optional(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('sorteio'),
      answers: z.array(z.enum(FAISCA_CHANCE_ANSWERS).nullable()).max(2).readonly(),
      kept: z.array(z.boolean()).max(6).readonly(),
      draws: z.array(chanceItem).max(10).readonly(),
      /** Dois saquinhos: qual foi escolhido. */
      pick: int(0, 1).nullable().optional(),
      /** Mesa: quais itens foram para o saquinho. */
      added: z.array(z.boolean()).max(6).readonly().optional(),
      /** Montar a caixa: o que está dentro. */
      box: z.array(chanceItem).max(8).readonly().optional(),
      /** O pior caso: a carta escolhida. */
      answer: answer.optional(),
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
  z
    .strictObject({
      mechanic: z.literal('cubos3d'),
      answer,
      /** Cubinhos que a criança pôs nos buracos da caixa. */
      added: z
        .array(z.tuple([int(0, 4), int(0, 3), int(0, 3)]).readonly())
        .max(27)
        .refine(unique)
        .readonly()
        .optional(),
      /** Vista de cima: as casas [x, fundo] pintadas na malha. */
      painted: z
        .array(z.tuple([int(0, 2), int(0, 2)]).readonly())
        .max(9)
        .refine(unique)
        .readonly()
        .optional(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('espelho'),
      painted: z
        .array(z.strictObject({ x: int(0, 7), y: int(0, 4), color: bead }).readonly())
        .max(40)
        .readonly(),
      opened: z.boolean(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('roda'),
      zappy: int(0, 6),
      answer: int(0, 6).nullable(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('casas'),
      slotOf: z.array(int(0, 2).nullable()).length(3).readonly(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('combinacoes'),
      /** Fotos tiradas: [linha, coluna]. */
      photos: z
        .array(z.tuple([int(0, 2), int(0, 2)]).readonly())
        .max(9)
        .refine(unique)
        .readonly(),
    })
    .readonly(),
  // ── Avançado ──
  z
    .strictObject({
      mechanic: z.literal('filas'),
      /** Pares ligados: [criança de cima, criança de baixo]. */
      pairs: z
        .array(z.tuple([int(0, 7), int(0, 7)]).readonly())
        .max(8)
        .refine(unique)
        .readonly(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('malha'),
      painted: z
        .array(z.tuple([int(0, 5), int(0, 5)]).readonly())
        .max(36)
        .refine(unique)
        .readonly(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('molduras'),
      /** Os achados: a moldura (x, y, largura, altura) de cada quadrado guardado. */
      found: z
        .array(
          z.strictObject({ x: int(0, 3), y: int(0, 3), w: int(1, 4), h: int(1, 4) }).readonly(),
        )
        .max(30)
        .refine(unique)
        .readonly(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('dominos'),
      /** Cada dominó: duas casas vizinhas. */
      pieces: z
        .array(z.tuple([cell, cell]).readonly())
        .max(8)
        .readonly(),
      /** A criança apertou “Não dá!”. */
      none: z.boolean(),
      /** No brinquedo do cartão: a figura escolhida (índice da alternativa). */
      figure: int(0, 4).nullable().optional(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('regua'),
      /** Pulinhos tocados (o espaço entre a marca i e i + 1, contando do começo da régua). */
      hops: z.array(int(0, 11)).max(12).refine(unique).readonly(),
      answer,
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('contorno'),
      /** Lados tocados: [figura, x, y, lado (0 cima, 1 direita, 2 baixo, 3 esquerda)]. */
      sides: z
        .array(z.tuple([int(0, 1), int(-2, 12), int(-2, 12), int(0, 3)]).readonly())
        .max(40)
        .refine(unique)
        .readonly(),
      /** A figura escolhida como a de volta maior. */
      pick: int(0, 1).nullable(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('noites'),
      /** Luas tocadas: a noite entre a placa i e a i + 1. */
      moons: z.array(int(0, 7)).max(8).refine(unique).readonly(),
      /** Placas marcadas (vizinhos; ou hoje, amanhã… no brinquedo do cartão). */
      marked: z.array(int(0, 8)).max(9).refine(unique).readonly(),
      answer,
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('tocaaqui'),
      pairs: z
        .array(z.tuple([int(0, 5), int(0, 5)]).readonly())
        .max(15)
        .refine(unique)
        .readonly(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('fotos'),
      /** As fotos novas (mesmo formato do álbum: o bicho em cada lugar). */
      orders: z.array(order).max(6).refine(unique).readonly(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('moldes'),
      /** Os moldes marcados como “vira caixa”. */
      marked: z.array(int(0, 3)).max(4).refine(unique).readonly(),
      /** Os moldes já dobrados (para ver). */
      folded: z.array(int(0, 3)).max(4).refine(unique).readonly(),
    })
    .readonly(),
  ...EXPLORADOR_PLAYS,
  realizadorPlay,
  visionarioPlay,
  arquitetoPlay,
  inventorPlay,
  constructorPlay,
  vilaPlay,
  jogadaDecisao,
  jogadaDoPlano,
  ...FAISCA_FIN_PLAYS,
])
export type FaiscaGamePlay = z.infer<typeof FaiscaGamePlaySchema>
export type FaiscaGamePlayOf<M extends FaiscaGameMechanic> = Extract<
  FaiscaGamePlay,
  { mechanic: M }
>

export const ActivityFaiscaGameStateSchema = z
  .strictObject({
    kind: z.literal('faisca_game'),
    play: FaiscaGamePlaySchema,
    /** Cartão de desafio: a alternativa escolhida (0 = A). */
    choice: int(0, 4).nullable().optional(),
    /** A criança abriu o brinquedo do cartão (conta como apoio). */
    tested: z.boolean().optional(),
    /** A placa do Zappy: a criança disse que está certo ou que não está. */
    verdict: z.enum(['certo', 'errado']).nullable().optional(),
    /** Criar e achar todos: os jeitos guardados (cada um é uma jogada inteira). */
    found: z.array(FaiscaGamePlaySchema).max(8).readonly().optional(),
    /** Quantas vezes a criança apertou “Achei todos”. */
    done: int(0, 50).optional(),
  })
  .readonly()
export type ActivityFaiscaGameState = z.infer<typeof ActivityFaiscaGameStateSchema>

/** Cada cubinho chega ao chão passando por cubinhos vizinhos (de lado, em cima ou embaixo). */
function cubesConnectedToGround(cubes: readonly (readonly number[])[]): boolean {
  const key = (cube: readonly number[]) => cube.join(',')
  const all = new Set(cubes.map(key))
  const reached = new Set(cubes.filter((cube) => cube[1] === 0).map(key))
  const queue = [...reached]
  while (queue.length) {
    const [x = 0, y = 0, z = 0] = (queue.shift() ?? '').split(',').map(Number)
    for (const [dx, dy, dz] of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ] as const) {
      const next = `${x + dx},${y + dy},${z + dz}`
      if (all.has(next) && !reached.has(next)) {
        reached.add(next)
        queue.push(next)
      }
    }
  }
  return reached.size === all.size
}

/** As peças do encaixe: a peça única (id `peca`) ou as peças parecidas da rodada. */
export function faiscaEncaixePieces(
  config: FaiscaGameConfigOf<'encaixe'>,
): readonly Readonly<{ id: string; cells: readonly FaiscaCell[] }>[] {
  if (config.pieces) return config.pieces as readonly { id: string; cells: FaiscaCell[] }[]
  return config.piece ? [{ id: 'peca', cells: config.piece as FaiscaCell[] }] : []
}

/** Posições das contas que a criança preenche, em ordem. */
export function faiscaBeadBlanks(config: FaiscaGameConfigOf<'colar'>): number[] {
  return config.beads.flatMap((value, index) => (value === null ? [index] : []))
}

/**
 * Menor número de setas até a casa passando por todas as paradas; `null` sem caminho (ou sem
 * casa). Malha com y crescendo para baixo.
 */
export function faiscaShortestPath(config: FaiscaGameConfigOf<'caminho'>): number | null {
  const home = config.home
  if (!home) return null
  const blocked = new Set(config.rocks.map((rock) => `${rock.x},${rock.y}`))
  const stops = config.waypoints ?? []
  const all = (1 << stops.length) - 1
  const maskAt = (x: number, y: number, mask: number) =>
    stops.reduce(
      (acc, stop, index) => (stop.x === x && stop.y === y ? acc | (1 << index) : acc),
      mask,
    )
  const first = maskAt(config.start.x, config.start.y, 0)
  const queue: [number, number, number, number][] = [[config.start.x, config.start.y, first, 0]]
  const seen = new Set([`${config.start.x},${config.start.y},${first}`])
  for (let i = 0; i < queue.length; i++) {
    const [x, y, mask, distance] = queue[i] as [number, number, number, number]
    if (x === home.x && y === home.y && mask === all) return distance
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
      const nextMask = maskAt(nx, ny, mask)
      const key = `${k},${nextMask}`
      if (blocked.has(k) || seen.has(key)) continue
      seen.add(key)
      queue.push([nx, ny, nextMask, distance + 1])
    }
  }
  return null
}

export type FaiscaPathTrace = Readonly<{
  points: readonly Readonly<{ x: number; y: number }>[]
  blockedAt: number | null
  /** Chegou em casa (e parou lá). */
  reached: boolean
  /** Índices das paradas obrigatórias por onde passou. */
  visited: readonly number[]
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
      return { points, blockedAt: index, reached: false, visited: visitedOf(points) }
    x = nx
    y = ny
    points.push({ x, y })
  }
  const home = config.home
  return {
    points,
    blockedAt: null,
    reached: home !== undefined && x === home.x && y === home.y,
    visited: visitedOf(points),
  }
  function visitedOf(path: readonly { x: number; y: number }[]): number[] {
    return (config.waypoints ?? []).flatMap((stop, index) =>
      path.some((p) => p.x === stop.x && p.y === stop.y) ? [index] : [],
    )
  }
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

/** Quanto a viagem muda (entra menos sai), somando passos ou paradas. */
export function faiscaBusDelta(config: FaiscaGameConfigOf<'barquinho'>): number {
  if (config.stops) return config.stops.reduce((sum, stop) => sum + stop.in - stop.out, 0)
  return (config.moves ?? []).reduce(
    (sum, move) => sum + (move.dir === 'in' ? move.count : -move.count),
    0,
  )
}

/** Pedacinhos de um caminho da formiga; `null` se ele pula, para no lugar ou anda torto. */
export function faiscaTrailLength(
  points: readonly Readonly<{ x: number; y: number }>[],
): number | null {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as { x: number; y: number }
    const b = points[i] as { x: number; y: number }
    if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1) return null
  }
  return points.length - 1
}

/** Quantos cubinhos faltam para completar a caixa. */
export function faiscaCubesMissing(config: FaiscaGameConfigOf<'cubos3d'>): number {
  const [w, h, d] = config.target ?? [0, 0, 0]
  return w * h * d - config.cubes.length
}

// ── Avançado: contas públicas ────────────────────────────────────────────────────────────

/** O menor número de carrinhos (lugares) para sentar todos. */
export function faiscaMinimumSeats(config: FaiscaGameConfigOf<'ninhos'>): number {
  return Math.ceil(config.birds / (config.perNest ?? 1))
}

/** Pesos dos três tipos, do mais pesado ao mais leve. */
export const FAISCA_WEIGHTS = { frutas: [4, 2, 1], caixas: [6, 3, 1] } as const

export function faiscaWeightOf(
  theme: keyof typeof FAISCA_WEIGHTS,
  counts: readonly number[],
): number {
  return FAISCA_WEIGHTS[theme].reduce(
    (sum, weight, index) => sum + weight * (counts[index] ?? 0),
    0,
  )
}

/** O menor número de peças da cesta que pesa `weight`; `null` se não dá. */
export function faiscaFewestPieces(
  theme: keyof typeof FAISCA_WEIGHTS,
  basket: readonly number[],
  weight: number,
): number | null {
  let best: number | null = null
  for (let a = 0; a <= (basket[0] ?? 0); a++)
    for (let b = 0; b <= (basket[1] ?? 0); b++)
      for (let c = 0; c <= (basket[2] ?? 0); c++)
        if (faiscaWeightOf(theme, [a, b, c]) === weight && (best === null || a + b + c < best))
          best = a + b + c
  return best
}

/** As trocas de UMA seta do programa com defeito que levam o Zappy para casa. */
export function faiscaFixes(
  config: FaiscaGameConfigOf<'caminho'>,
): { index: number; command: (typeof FAISCA_PATH_COMMANDS)[number] }[] {
  const given = config.given ?? []
  const out: { index: number; command: (typeof FAISCA_PATH_COMMANDS)[number] }[] = []
  given.forEach((original, index) => {
    for (const command of FAISCA_PATH_COMMANDS) {
      if (command === original) continue
      const next = given.map((item, i) => (i === index ? command : item))
      if (faiscaTracePath(config, next).reached) out.push({ index, command })
    }
  })
  return out
}

/** Todos os programas de exatamente `length` setas que levam o Zappy para casa sem bater. */
export function faiscaPathsOfLength(
  config: FaiscaGameConfigOf<'caminho'>,
): (typeof FAISCA_PATH_COMMANDS)[number][][] {
  const length = config.length ?? 0
  let all: (typeof FAISCA_PATH_COMMANDS)[number][][] = [[]]
  for (let i = 0; i < length; i++)
    all = all.flatMap((prefix) => FAISCA_PATH_COMMANDS.map((command) => [...prefix, command]))
  return all.filter((commands) => {
    const trace = faiscaTracePath(config, commands)
    return trace.blockedAt === null && trace.reached
  })
}

/** O monstrinho do Zappy (o único que cumpre todas as respostas). */
export function faiscaHiddenMonster(config: FaiscaGameConfigOf<'pistas'>): FaiscaMonster | null {
  const fits = config.monsters.filter((item) =>
    config.clues.every((entry) => faiscaMonsterMatches(item, entry)),
  )
  return fits.length === 1 ? (fits[0] as FaiscaMonster) : null
}

/** Os monstrinhos que sobram depois destas perguntas (respondidas pelo Zappy). */
export function faiscaMonstersLeft(
  config: FaiscaGameConfigOf<'pistas'>,
  asked: readonly string[],
): FaiscaMonster[] {
  const questions = config.clues.filter((entry) => asked.includes(entry.id))
  return config.monsters.filter((item) =>
    questions.every((entry) => faiscaMonsterMatches(item, entry)),
  )
}

/** Perguntas (até `choose`) que deixam só o monstrinho do Zappy; `null` se não há. */
export function faiscaBestQuestions(config: FaiscaGameConfigOf<'pistas'>): string[] | null {
  if (!faiscaHiddenMonster(config)) return null
  const ids = config.clues.map((entry) => entry.id)
  const limit = config.choose ?? ids.length
  const search = (start: number, picked: string[]): string[] | null => {
    if (faiscaMonstersLeft(config, picked).length === 1) return picked
    if (picked.length >= limit) return null
    for (let i = start; i < ids.length; i++) {
      const found = search(i + 1, [...picked, ids[i] as string])
      if (found) return found
    }
    return null
  }
  return search(0, [])
}

/** Quantas tirar, sem olhar, para ter certeza: um par da mesma cor ou as duas cores. */
export function faiscaWorstCase(config: FaiscaGameConfigOf<'sorteio'>): number {
  const counts = [...new Set(config.bag)].map(
    (kind) => config.bag.filter((item) => item === kind).length,
  )
  return config.worst === 'cores' ? Math.max(...counts) + 1 : counts.length + 1
}

/** A ordem do azar: a pior sequência de tiradas (o par ou a outra cor saem o mais tarde possível). */
export function faiscaUnluckyDraws(
  config: FaiscaGameConfigOf<'sorteio'>,
): (typeof FAISCA_CHANCE_ITEMS)[number][] {
  const kinds = [...new Set(config.bag)]
  const count = (kind: string) => config.bag.filter((item) => item === kind).length
  if (config.worst === 'cores') {
    const most = [...kinds].sort((a, b) => count(b) - count(a))
    const [first, second] = most as [
      (typeof FAISCA_CHANCE_ITEMS)[number],
      (typeof FAISCA_CHANCE_ITEMS)[number],
    ]
    return [...Array(count(first)).fill(first), second]
  }
  return [...kinds, kinds[0] as (typeof FAISCA_CHANCE_ITEMS)[number]]
}

/** As casas formam uma figura só (vizinhas de lado). */
export function faiscaCellsConnected(cells: readonly FaiscaGridCell[]): boolean {
  if (!cells.length) return false
  const all = new Set(cells.map(([x, y]) => `${x},${y}`))
  const first = cells[0] as FaiscaGridCell
  const seen = new Set([`${first[0]},${first[1]}`])
  const queue = [first]
  while (queue.length) {
    const [x, y] = queue.shift() as FaiscaGridCell
    for (const next of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ] as const) {
      const k = `${next[0]},${next[1]}`
      if (all.has(k) && !seen.has(k)) {
        seen.add(k)
        queue.push(next)
      }
    }
  }
  return seen.size === all.size
}

/** A pista vale para esta arrumação? `slots[i]` é a casa (ou o lugar na fila) de `items[i]`. */
export function faiscaHouseClueHolds(
  config: FaiscaGameConfigOf<'casas'>,
  clueItem: FaiscaGameConfigOf<'casas'>['clues'][number],
  slots: readonly (number | null)[],
): boolean | null {
  const where = (item: string) => {
    const index = config.items.indexOf(item as (typeof FAISCA_HOUSE_ITEMS)[number])
    return index < 0 ? null : (slots[index] ?? null)
  }
  const slot = where(clueItem.item)
  if (slot === null) return null
  switch (clueItem.rule) {
    case 'em':
      return slot === clueItem.slot
    case 'nao_em':
      return slot !== clueItem.slot
    case 'pontas':
      return slot !== 1
    case 'nao_pontas':
      return slot === 1
    case 'direita': {
      const other = clueItem.other ? where(clueItem.other) : null
      return other === null ? null : slot > other
    }
    case 'antes': {
      const other = clueItem.other ? where(clueItem.other) : null
      return other === null ? null : slot < other
    }
  }
}

/** Todas as arrumações (permutações das 3 casas) que cumprem todas as pistas. */
export function faiscaHouseSolutions(config: FaiscaGameConfigOf<'casas'>): number[][] {
  const perms = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ]
  return perms.filter((slots) =>
    config.clues.every((clueItem) => faiscaHouseClueHolds(config, clueItem, slots) === true),
  )
}

/** A metade direita esperada no espelho: (x, y) vira (2·colunas − 1 − x, y). */
export function faiscaMirrorExpected(
  config: FaiscaGameConfigOf<'espelho'>,
): { x: number; y: number; color: (typeof FAISCA_BEAD_COLORS)[number] }[] {
  return config.cells.map((item) => ({
    x: config.columns * 2 - 1 - item.x,
    y: item.y,
    color: item.color,
  }))
}

/** O papel aberto: cada furo aparece também espelhado do outro lado da dobra. */
export function faiscaUnfoldedMarks(
  config: FaiscaGameConfigOf<'espelho'>,
): { shape: (typeof FAISCA_PAPER_SHAPES)[number]; x: number; y: number }[] {
  const flip = {
    bola: 'bola',
    triangulo_esquerda: 'triangulo_direita',
    triangulo_direita: 'triangulo_esquerda',
  } as const
  return [
    ...config.marks,
    ...config.marks.map((item) => ({
      shape: flip[item.shape],
      x: config.columns * 2 - 1 - item.x,
      y: item.y,
    })),
  ]
}

const sameMarks = (
  a: readonly { shape: string; x: number; y: number }[],
  b: readonly { shape: string; x: number; y: number }[],
) => {
  const key = (item: { shape: string; x: number; y: number }) => `${item.shape}@${item.x},${item.y}`
  const left = new Set(a.map(key))
  return left.size === b.length && b.every((item) => left.has(key(item)))
}

/** As alternativas do cartão combinam com o brinquedo? */
function faiscaCardOptionsIssue(config: z.infer<typeof faiscaGameConfigUnion>): string | null {
  // O Explorador confere as próprias alternativas (na `configIssue` da mecânica).
  if (isExploradorGame(config)) return null
  for (const option of config.card?.options ?? []) {
    if (option.kind === 'compra' && config.mechanic !== 'planejamento')
      return 'Compra só no planejamento.'
    if (config.mechanic === 'planejamento' && option.kind !== 'numero' && option.kind !== 'compra')
      return 'Use números ou compras no cartão.'
    if (option.kind === 'numero') {
      if (option.value > 20) return 'Na Faísca, as cartas vão até 20.'
      continue
    }
    if (
      option.kind === 'forma' ||
      option.kind === 'seta' ||
      option.kind === 'caixa' ||
      option.kind === 'texto' ||
      option.kind === 'bota'
    )
      return 'Formas, setas, caixas e botas só nos jogos do Explorador.'
    if (option.kind === 'casa') {
      if (config.mechanic !== 'caminho') return 'Casas da malha só no caminho.'
      if (option.x >= config.columns || option.y >= config.rows)
        return 'A casa da alternativa precisa estar na malha.'
    } else if (option.kind === 'folha') {
      if (config.mechanic !== 'espelho' || config.mode !== 'dobra')
        return 'Papéis abertos só no papel dobrado.'
      if (option.marks.some((item) => item.x >= config.columns * 2 || item.y >= config.rows))
        return 'Os furos da alternativa precisam caber no papel.'
    } else if (option.kind === 'peca') {
      if (config.mechanic !== 'montagem') return 'Peças só na montagem.'
    } else if (option.kind === 'dia') {
      if (config.mechanic !== 'roda' && config.mechanic !== 'noites')
        return 'Dias só na roda ou na faixa dos dias.'
    } else if (option.kind === 'pessoas') {
      if (config.mechanic !== 'casas' || config.mode === 'casas')
        return 'Crianças só na fila das alturas ou nas cadeiras.'
      if (option.ids.some((item) => !config.items.includes(item)))
        return 'A alternativa fala de quem não está na fila.'
    } else if (option.kind === 'trilha') {
      if (config.mechanic !== 'medir' || !config.trails?.some((item) => item.id === option.id))
        return 'A alternativa precisa apontar um caminho da formiga.'
    } else if (option.kind === 'figura') {
      if (config.mechanic !== 'dominos') return 'Figuras de casas só nos dominós.'
    } else if (option.kind === 'vista') {
      if (config.mechanic !== 'cubos3d' || !config.view) return 'Vistas só na vista de cima.'
      if (option.cells.some(([x, z]) => x < 0 || z < 0 || x > 2 || z > 2))
        return 'A vista cabe na malha 3 × 3.'
    }
  }
  return null
}

/** A alternativa que o brinquedo garante, quando dá para calcular. */
function faiscaCardExpected(config: FaiscaGameConfig, solution: FaiscaGameSolution): number | null {
  const options = config.card?.options ?? []
  if (isExploradorGame(config))
    return exploradorLogica(config).cardExpected?.(config, options) ?? null
  const numberAt = (value: number) =>
    options.findIndex((option) => option.kind === 'numero' && option.value === value)
  switch (config.mechanic) {
    case 'ninhos': {
      const room = config.nests * (config.perNest ?? 1)
      if (config.question === 'minimo') return numberAt(faiscaMinimumSeats(config))
      if (config.question === 'total' || config.question === 'alimentar') return numberAt(room)
      if (config.question === 'faltam') return numberAt(room - config.birds)
      return solution.mechanic === 'ninhos' ? numberAt(solution.answer) : null
    }
    case 'barquinho':
      return solution.mechanic === 'barquinho' ? numberAt(solution.answer) : null
    case 'balanca':
      if (config.fruits) {
        const [heavy, medium] = config.fruits.basket
        return heavy === 0 && medium === 0 ? numberAt(config.left) : null
      }
      return config.melons
        ? numberAt(config.melons.count * config.melons.weight + config.left)
        : numberAt(Math.abs(config.left - config.right) / 2)
    case 'colar': {
      if (!config.train?.countOf || solution.mechanic !== 'colar') return null
      const block = solution.block
      let count = 0
      for (let i = 0; i < config.train.wagons; i++)
        if (block[i % block.length] === config.train.countOf) count++
      return numberAt(count)
    }
    case 'caminho': {
      if (config.goal === 'todos') return numberAt(faiscaPathsOfLength(config).length)
      if (!config.given) return null
      const end = faiscaTracePath(config, config.given).points.at(-1)
      return options.findIndex(
        (option) => option.kind === 'casa' && option.x === end?.x && option.y === end?.y,
      )
    }
    case 'montagem': {
      const fits = options.flatMap((option, index) =>
        option.kind === 'peca' &&
        faiscaFittingTurns(option.cells as FaiscaCell[], config.target as FaiscaCell[]).length
          ? [index]
          : [],
      )
      return fits.length === 1 ? (fits[0] as number) : -1
    }
    case 'medir': {
      if (!config.trails) return null
      const lengths = config.trails.map((trail) => faiscaTrailLength(trail.points) ?? 0)
      const max = Math.max(...lengths)
      if (lengths.filter((value) => value === max).length !== 1) return -1
      const longest = config.trails[lengths.indexOf(max)]?.id
      return options.findIndex((option) => option.kind === 'trilha' && option.id === longest)
    }
    case 'sorteio': {
      if (config.worst) return numberAt(faiscaWorstCase(config))
      if (!config.guarantee) return null
      return numberAt(config.bag.filter((item) => item !== config.guarantee).length + 1)
    }
    case 'espelho': {
      if (config.mode !== 'dobra') return null
      const open = faiscaUnfoldedMarks(config)
      return options.findIndex((option) => option.kind === 'folha' && sameMarks(option.marks, open))
    }
    case 'roda': {
      const day = (((config.start + config.steps) % 7) + 7) % 7
      return options.findIndex((option) => option.kind === 'dia' && option.day === day)
    }
    case 'casas': {
      if (config.mode === 'casas') return null
      const only = faiscaHouseSolutions(config)[0]
      // Na fila, o mais baixo (último lugar); nas cadeiras, quem fica perto da janela (lugar 0).
      const last = only ? config.items[only.indexOf(config.mode === 'fila' ? 2 : 0)] : undefined
      return options.findIndex(
        (option) => option.kind === 'pessoas' && option.ids.length === 1 && option.ids[0] === last,
      )
    }
    case 'combinacoes':
      return numberAt(config.rows.length * config.columns.length)
    case 'cubos3d': {
      if (config.view) {
        const top = faiscaTopView(config.cubes).join(';')
        const matches = options.flatMap((option, index) =>
          option.kind === 'vista' &&
          option.cells
            .map(([x, z]) => `${x},${z}`)
            .sort()
            .join(';') === top
            ? [index]
            : [],
        )
        return matches.length === 1 ? (matches[0] as number) : -1
      }
      return config.target ? numberAt(faiscaCubesMissing(config)) : numberAt(config.cubes.length)
    }
    case 'filas':
      return null
    case 'malha':
      return numberAt(config.target.length)
    case 'molduras':
      return numberAt(faiscaFramePlacements(config.columns, config.rows, config.frames).length)
    case 'dominos': {
      const bad = options.flatMap((option, index) =>
        option.kind === 'figura' && !faiscaDominoTileable(option.cells as FaiscaGridCell[])
          ? [index]
          : [],
      )
      return bad.length === 1 ? (bad[0] as number) : -1
    }
    case 'regua':
      return numberAt(config.to - config.from)
    case 'noites': {
      if (config.ask === 'noites') return numberAt((config.event ?? 0) - config.today)
      if (config.ask !== 'dia') return null
      const day = config.days[config.today + (config.steps ?? 0)]
      return options.findIndex((option) => option.kind === 'dia' && option.day === day)
    }
    case 'tocaaqui':
      return numberAt((config.people * (config.people - 1)) / 2)
    case 'fotos':
      return numberAt(FAISCA_THREE_ORDERS.length - config.album.length)
    case 'moldes':
      return numberAt(
        config.nets.filter((net) => faiscaNetFoldsCube(net as FaiscaGridCell[])).length,
      )
    default:
      return null
  }
}

/** Erro editorial entre configuração e solução, ou `null`. */
export function faiscaGameSolutionIssue(
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
): string | null {
  if (config.mechanic !== solution.mechanic) return 'A solução pertence a outra mecânica.'
  if (!config.card !== !solution.card)
    return 'O cartão de desafio precisa da alternativa certa na solução, e só ele.'
  if (config.card && solution.card) {
    const expected = faiscaCardExpected(config, solution)
    if (expected !== null && expected !== solution.card.answer)
      return 'A alternativa certa do cartão não corresponde ao brinquedo.'
    if (solution.card.reasons.length !== config.card.options.length)
      return 'O cartão precisa de um recado para cada alternativa.'
    if (solution.card.reasons.some((reason, index) => index !== solution.card?.answer && !reason))
      return 'Explique por que cada alternativa errada não serve.'
  }
  if (isExploradorGame(config))
    return exploradorLogica(config).solutionIssue?.(config, solution) ?? null
  if (config.mechanic === 'fin_realizador' && solution.mechanic === 'fin_realizador')
    return arquitetoIssue(config, solution)
  if (config.mechanic === 'fin_visionario' && solution.mechanic === 'fin_visionario')
    return arquitetoIssue(config, solution)

  if (config.mechanic === 'fin_arquiteto' && solution.mechanic === 'fin_arquiteto')
    return arquitetoIssue(config, solution)

  if (config.mechanic === 'fin_inventor' && solution.mechanic === 'fin_inventor')
    return inventorIssue(config, solution)
  if (config.mechanic === 'fin_construtor' && solution.mechanic === 'fin_construtor')
    return constructorIssue(config, solution)
  if (config.mechanic === 'vila' && solution.mechanic === 'vila') {
    return solution.accepted.every((p) => p.idea === -1 && vilaBoard(config, p).ready)
      ? null
      : 'Confira as jogadas da Vila das Moedas.'
  }
  if (config.mechanic === 'decisoes' && solution.mechanic === 'decisoes') {
    const { options } = cenaDecisao(config)
    return solution.accepted.some((i) => !options[i]) || solution.accepted.length === options.length
      ? 'Confira as alternativas da decisão.'
      : null
  }
  if (config.mechanic === 'planejamento' && solution.mechanic === 'planejamento') {
    if (solution.rules.length !== (config.card ? 0 : config.steps.length))
      return 'Confira as etapas da missão.'
    for (const [i, rule] of solution.rules.entries()) {
      const step = config.steps[i]
      if (!step) return 'Etapa desconhecida.'
      for (const a of rule.accepted) {
        const move =
          step.mode === 'dividir'
            ? { ...movimentoVazio(), amounts: a }
            : {
                ...movimentoVazio(),
                picks: a,
                trials: step.mode === 'comparar' ? step.options.map((_, i) => i) : [],
              }
        if (movimentoInvalido(step, move) || !prontoNoPlano(step, move))
          return 'Resposta incompatível com a missão.'
      }
    }
    return null
  }
  if (isFaiscaFinConfig(config)) return faiscaFinSolutionIssue(config, solution as never)
  if (config.mechanic === 'ninhos' && solution.mechanic === 'ninhos') {
    const room = config.nests * (config.perNest ?? 1)
    const expected =
      config.question === 'minimo'
        ? faiscaMinimumSeats(config)
        : config.question === 'nos_ninhos'
          ? Math.min(config.birds, room)
          : config.question === 'sem_ninho' || config.question === 'ninhos_faltam'
            ? Math.max(0, config.birds - room)
            : config.question === 'faltam'
              ? room - config.birds
              : room
    if (solution.answer !== expected) return 'A resposta não corresponde aos ninhos e passarinhos.'
    if (config.options && !config.options.includes(expected))
      return 'As cartas precisam incluir a resposta.'
  }
  if (config.mechanic === 'barquinho' && solution.mechanic === 'barquinho' && config.goal) {
    if (solution.answer !== config.target) return 'No criar, a resposta é a meta.'
  } else if (config.mechanic === 'barquinho' && solution.mechanic === 'barquinho') {
    const delta = faiscaBusDelta(config)
    const total = config.ask === 'inicio' ? config.start - delta : config.start + delta
    if (solution.answer !== total) return 'A resposta não corresponde aos passageiros da viagem.'
    if (!config.options?.includes(total)) return 'As cartas precisam incluir a resposta.'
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
    if (config.train && solution.block.length > config.beads.length)
      return 'Mostre ao menos um pedaço inteiro do trem antes do túnel.'
    if (solution.cutAfter !== undefined && solution.cutAfter >= config.beads.length)
      return 'O corte precisa ficar dentro do colar.'
    if (config.create) {
      const issue = faiscaCreatedBlockIssue(config, solution.block)
      if (issue) return `O bloco de exemplo não serve: ${issue}`
    }
  }
  if (config.mechanic === 'encaixe' && solution.mechanic === 'encaixe') {
    const hole = config.holes.find((item) => item.id === solution.hole)
    if (!hole) return 'O buraco certo precisa existir.'
    const pieces = faiscaEncaixePieces(config)
    if (config.pieces && solution.piece === undefined) return 'Diga qual peça é a certa.'
    const right = pieces.find((piece) => piece.id === (solution.piece ?? pieces[0]?.id))
    if (!right) return 'A peça certa precisa existir.'
    const fits = (piece: { cells: readonly FaiscaCell[] }) =>
      faiscaFittingTurns(piece.cells as FaiscaCell[], hole.cells as FaiscaCell[])
    if (fits(right).length === 0) return 'A peça precisa caber no buraco certo depois de girar.'
    if (fits(right).includes(config.startTurns))
      return 'A peça não pode começar já na posição certa.'
    if (pieces.some((piece) => piece.id !== right.id && fits(piece).length > 0))
      return 'Só uma peça pode caber no buraco.'
  }
  if (config.mechanic === 'montagem' && solution.mechanic === 'montagem') {
    if (
      !config.spare &&
      (solution.reference.length !== config.pieces.length ||
        config.pieces.some((piece) => !solution.reference.some((pose) => pose.id === piece.id)))
    )
      return 'A referência precisa posicionar todas as peças.'
    if (config.spare && solution.reference.length === config.pieces.length)
      return 'Com peças a mais, ao menos uma fica na bandeja.'
    const result = faiscaAssemblyCells(config, solution.reference)
    if (result.outside.length || result.overlap.length || result.holes.length)
      return 'A referência precisa cobrir o alvo sem sobras nem sobreposição.'
  }
  if (config.mechanic === 'medir' && solution.mechanic === 'medir' && config.trails) {
    if (
      solution.bigger !== undefined ||
      solution.difference !== undefined ||
      solution.count !== undefined
    )
      return 'Os caminhos da formiga só têm o cartão.'
  } else if (config.mechanic === 'medir' && solution.mechanic === 'medir' && config.snakes) {
    const [a, b] = config.snakes
    const bigger = a.length > b.length ? a.id : b.id
    // O Básico sempre traz a maior; ela só é obrigatória quando a rodada pergunta.
    if (config.asks.includes('maior') && solution.bigger === undefined)
      return 'Informe a cobrinha maior.'
    if (solution.bigger !== undefined && solution.bigger !== bigger)
      return 'A cobrinha maior não corresponde aos tamanhos.'
    const wantsCount = config.asks.includes('quantos')
    if (wantsCount !== (solution.count !== undefined))
      return 'Informe quantos blocos somente quando a rodada pergunta.'
    if (solution.count !== undefined && solution.count !== b.length / (config.units?.[1] ?? 1))
      return 'A quantidade de blocos não corresponde à segunda cobrinha.'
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
  if (config.mechanic === 'pistas' && solution.mechanic === 'pistas' && config.choose) {
    if (faiscaHiddenMonster(config)?.id !== solution.hidden)
      return 'As respostas do Zappy precisam apontar o monstrinho escondido.'
    if (solution.useless !== undefined) return 'Escolhendo perguntas, não há pista inútil.'
  } else if (config.mechanic === 'pistas' && solution.mechanic === 'pistas') {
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
    if (config.worst ? solution.count !== faiscaWorstCase(config) : solution.count !== undefined)
      return 'No pior caso, a resposta é quantas tirar para ter certeza (e só nele).'
    if (
      config.questions.some(
        (question, index) =>
          solution.answers[index] !== faiscaChanceAnswer(config.bag, question.target),
      )
    )
      return 'As respostas não correspondem ao saquinho.'
    if (config.arrange && !config.bag.includes(config.arrange))
      return 'O saquinho precisa ter o item que vai sair com certeza.'
    if (config.compareWith) {
      const ratio = (bag: readonly string[]) =>
        bag.filter((item) => item === 'estrela').length / bag.length
      const a = ratio(config.bag)
      const b = ratio(config.compareWith)
      if (a === b) return 'Os dois saquinhos não podem ter a mesma chance.'
      if (solution.pick !== (a > b ? 0 : 1))
        return 'O saquinho escolhido não é o de mais chance de estrela.'
    } else if (solution.pick !== undefined) return 'Só há escolha de saquinho com dois saquinhos.'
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
  if (config.mechanic === 'cubos3d' && solution.mechanic === 'cubos3d' && config.view) {
    if (solution.answer !== faiscaTopView(config.cubes).length)
      return 'A resposta é quantas casas a vista de cima pinta.'
  } else if (config.mechanic === 'cubos3d' && solution.mechanic === 'cubos3d') {
    const expected = config.target ? faiscaCubesMissing(config) : config.cubes.length
    if (solution.answer !== expected)
      return config.target
        ? 'A resposta precisa ser quantos cubinhos faltam.'
        : 'A resposta precisa contar todos os cubinhos.'
  }
  if (config.mechanic === 'roda' && solution.mechanic === 'roda') {
    if (solution.answer !== (((config.start + config.steps) % 7) + 7) % 7)
      return 'O dia da resposta não corresponde aos passos.'
  }
  if (config.mechanic === 'casas' && solution.mechanic === 'casas') {
    const all = faiscaHouseSolutions(config)
    const ok = config.goal
      ? all.some((slots) => slots.every((slot, index) => solution.slots[index] === slot))
      : all[0]?.every((slot, index) => solution.slots[index] === slot)
    if (!ok) return 'A arrumação não cumpre as pistas.'
  }
  if (config.mechanic === 'regua' && solution.mechanic === 'regua') {
    if (solution.answer !== config.to - config.from) return 'A medida é do começo ao fim do objeto.'
  }
  if (config.mechanic === 'noites' && solution.mechanic === 'noites') {
    const expected = config.ask === 'noites' ? (config.event ?? 0) - config.today : 0
    if (solution.answer !== expected) return 'A resposta não corresponde às noites.'
  }
  const whyList: unknown[] =
    'whys' in solution && solution.whys
      ? solution.whys.flatMap((item) => ('value' in item ? [item.value] : []))
      : []
  if ('answer' in solution && whyList.includes(solution.answer as number))
    return 'O porquê é das cartas erradas, não da certa.'
  return null
}

/** O bloco inventado no colar do Avançado: o que está errado, ou `null`. */
export function faiscaCreatedBlockIssue(
  config: FaiscaGameConfigOf<'colar'>,
  block: readonly ((typeof FAISCA_BEAD_COLORS)[number] | null)[],
): string | null {
  const create = config.create
  if (!create) return null
  if (block.length !== config.beads.length || block.some((value) => value === null))
    return 'Pinte todas as contas do bloco.'
  const colors = new Set(block).size
  if (colors !== create.colors)
    return colors < create.colors
      ? `Só tem ${colors === 1 ? 'uma cor' : `${colors} cores`}. Use ${create.colors === 2 ? 'duas' : create.colors} cores!`
      : `Tem ${colors === 3 ? 'três' : colors} cores. Use só ${create.colors === 2 ? 'duas' : create.colors}!`
  const at = (create.position - 1) % block.length
  const got = block[at]
  if (got !== create.color)
    return `A ${create.position}ª conta saiu ${FAISCA_BEAD_NAMES[got as keyof typeof FAISCA_BEAD_NAMES] ?? got}. A ${create.position}ª é igual a qual conta do bloco?`
  return null
}

/** O nome da cor de uma conta (a conta: feminino). */
export const FAISCA_BEAD_NAMES = {
  amarelo: 'amarela',
  azul: 'azul',
  verde: 'verde',
  rosa: 'rosa',
  roxo: 'roxa',
  vermelho: 'vermelha',
  laranja: 'laranja',
} as const satisfies Record<(typeof FAISCA_BEAD_COLORS)[number], string>

export function createFaiscaGameState(config: FaiscaGameConfig): ActivityFaiscaGameState {
  const play = ((): FaiscaGamePlay => {
    if (isExploradorGame(config))
      return FaiscaGamePlaySchema.parse(exploradorLogica(config).initialPlay(config))
    switch (config.mechanic) {
      case 'ninhos':
        return { mechanic: 'ninhos', nestOf: Array(config.birds).fill(null), answer: null }
      case 'barquinho':
        return config.goal
          ? {
              mechanic: 'barquinho',
              answer: null,
              deltas: Array(config.floors ?? 1).fill(0),
            }
          : { mechanic: 'barquinho', answer: null }
      case 'balanca':
        return config.fruits
          ? { mechanic: 'balanca', left: config.left, right: 0, moves: 0, pan: [0, 0, 0] }
          : { mechanic: 'balanca', left: config.left, right: config.right, moves: 0 }
      case 'colar':
        return {
          mechanic: 'colar',
          filled: faiscaBeadBlanks(config).map(() => null),
          cutAfter: null,
          ...(config.train?.flag !== undefined ? { flag: null } : {}),
        }
      case 'encaixe':
        return config.pieces
          ? {
              mechanic: 'encaixe',
              turns: config.startTurns,
              hole: null,
              piece: config.pieces[0]?.id,
            }
          : { mechanic: 'encaixe', turns: config.startTurns, hole: null }
      case 'caminho':
        return { mechanic: 'caminho', commands: config.fix ? [...(config.given ?? [])] : [] }
      case 'montagem':
        return { mechanic: 'montagem', placed: [] }
      case 'medir':
        return {
          mechanic: 'medir',
          offsets: [config.snakes?.[0].offset ?? 0, config.snakes?.[1].offset ?? 0],
          bigger: null,
          difference: null,
          ...(config.fill ? { filled: [0, 0] as const } : {}),
          ...(config.asks.includes('quantos') ? { count: null } : {}),
        }
      case 'sequencia':
        return { mechanic: 'sequencia', slots: Array(config.slots).fill(null) }
      case 'pistas':
        return config.choose
          ? { mechanic: 'pistas', crossed: [], useless: null, asked: [], pick: null }
          : { mechanic: 'pistas', crossed: [], useless: null }
      case 'sorteio':
        return {
          mechanic: 'sorteio',
          answers: config.questions.map(() => null),
          kept: config.bag.map(() => true),
          draws: [],
          ...(config.compareWith ? { pick: null } : {}),
          ...(config.equalize ? { added: config.equalize.map(() => false) } : {}),
          ...(config.build ? { box: [] } : {}),
          ...(config.worst ? { answer: null } : {}),
        }
      case 'desenho':
        return { mechanic: 'desenho', strokes: [], remainder: null, more: null }
      case 'cubos3d':
        return {
          mechanic: 'cubos3d',
          answer: null,
          ...(config.target ? { added: [] } : {}),
          ...(config.view ? { painted: [] } : {}),
        }
      case 'espelho':
        return { mechanic: 'espelho', painted: [], opened: false }
      case 'roda':
        return { mechanic: 'roda', zappy: config.start, answer: null }
      case 'casas':
        return { mechanic: 'casas', slotOf: [null, null, null] }
      case 'combinacoes':
        return { mechanic: 'combinacoes', photos: [] }
      case 'filas':
        return { mechanic: 'filas', pairs: [] }
      case 'malha':
        return { mechanic: 'malha', painted: [] }
      case 'molduras':
        return { mechanic: 'molduras', found: [] }
      case 'dominos':
        return config.card
          ? { mechanic: 'dominos', pieces: [], none: false, figure: null }
          : { mechanic: 'dominos', pieces: [], none: false }
      case 'regua':
        return { mechanic: 'regua', hops: [], answer: null }
      case 'contorno':
        return { mechanic: 'contorno', sides: [], pick: null }
      case 'noites':
        return { mechanic: 'noites', moons: [], marked: [], answer: null }
      case 'tocaaqui':
        return { mechanic: 'tocaaqui', pairs: [] }
      case 'fotos':
        return { mechanic: 'fotos', orders: [] }
      case 'moldes':
        return { mechanic: 'moldes', marked: [], folded: [] }
      case 'mercado':
      case 'mochila':
      case 'cofrinho':
      case 'potes':
        return createFaiscaFinPlay(config)
      case 'fin_realizador':
      case 'fin_visionario':
        return initialArquitetoPlay(config)
      case 'fin_arquiteto':
        return initialArquitetoPlay(config)
      case 'fin_inventor':
        return initialInventorPlay(config)
      case 'fin_construtor':
        return initialConstructorPlay(config)
      case 'vila':
        return emptyVilaPlay()
      case 'decisoes':
        return { mechanic: 'decisoes', moves: [], answer: null, prediction: null }
      case 'planejamento':
        return { mechanic: 'planejamento', step: 0, moves: config.steps.map(movimentoVazio) }
    }
  })()
  const extra = {
    ...(faiscaGameClaim(config) ? { verdict: null } : {}),
    ...(faiscaGameGoal(config) === 'criar' || faiscaGameUsesFound(config) ? { found: [] } : {}),
    ...(faiscaGameGoal(config) === 'todos' ? { done: 0 } : {}),
  }
  return config.card
    ? { kind: 'faisca_game', play, choice: null, tested: false, ...extra }
    : { kind: 'faisca_game', play, ...extra }
}

/** A placa “O Zappy diz:” da rodada, se houver. */
export function faiscaGameClaim(config: FaiscaGameConfig): string | null {
  if (config.card) return null
  return 'claim' in config && config.claim ? config.claim : null
}

/**
 * O modo do Avançado: `criar` (inventar jeitos diferentes, guardados em `found`) ou `todos`
 * (achar todos; a criança aperta “Achei todos”, contado em `done`). `null` nos outros.
 */
export function faiscaGameGoal(config: FaiscaGameConfig): 'criar' | 'todos' | null {
  if (config.card) return null
  switch (config.mechanic) {
    case 'barquinho':
    case 'casas':
      return config.goal ?? null
    case 'colar':
      return config.create ? 'criar' : null
    case 'sorteio':
      return config.build ? 'criar' : null
    case 'dominos':
      return config.ways ? 'criar' : null
    case 'caminho':
      return config.goal ?? null
    case 'noites':
      return config.ask === 'vizinhos' ? 'todos' : null
    case 'combinacoes':
      return config.theme === 'bandeiras' ? 'todos' : null
    case 'molduras':
    case 'tocaaqui':
    case 'fotos':
    case 'moldes':
      return 'todos'
    default:
      return null
  }
}

/** Rodadas cujos achados são jogadas inteiras guardadas em `found` (e não uma lista da jogada). */
export function faiscaGameUsesFound(config: FaiscaGameConfig): boolean {
  return (
    faiscaGameGoal(config) === 'criar' || (config.mechanic === 'caminho' && config.goal === 'todos')
  )
}

/** Quantos jeitos diferentes o `criar` pede. */
export function faiscaGameWays(config: FaiscaGameConfig): number {
  return 'ways' in config && config.ways ? config.ways : 1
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
  if (!config.card && (state.choice != null || state.tested)) fail('Este jogo não tem cartão.')
  if (config.card && (state.choice ?? 0) >= config.card.options.length)
    fail('Este cartão não tem essa alternativa.')
  if (state.verdict != null && !faiscaGameClaim(config)) fail('Este jogo não tem placa do Zappy.')
  if (state.found?.length) {
    if (!faiscaGameUsesFound(config)) fail('Este jogo não guarda jeitos.')
    for (const item of state.found)
      parseFaiscaGameState(config, { kind: 'faisca_game', play: item })
  }
  if (state.done && faiscaGameGoal(config) !== 'todos') fail('Este jogo não tem “Achei todos”.')
  if (config.mechanic === 'ninhos' && play.mechanic === 'ninhos') {
    if (play.nestOf.length !== config.birds) fail('A quantidade de passarinhos não confere.')
    if (play.nestOf.some((nest) => nest !== null && nest >= config.nests))
      fail('Um passarinho foi para um ninho que não existe.')
    const used = play.nestOf.filter((nest) => nest !== null)
    const room = config.perNest ?? 1
    if (used.some((nest) => used.filter((other) => other === nest).length > room))
      fail(room === 1 ? 'Dois passarinhos no mesmo ninho.' : 'Comida demais para um filhote.')
    if (play.answer !== null && !config.options?.includes(play.answer)) fail('Carta desconhecida.')
  }
  if (config.mechanic === 'barquinho' && play.mechanic === 'barquinho') {
    if (play.answer !== null && !config.options?.includes(play.answer)) fail('Carta desconhecida.')
    if (config.goal ? play.deltas?.length !== config.floors : play.deltas !== undefined)
      fail('Os andares não conferem.')
  }
  if (config.mechanic === 'balanca' && play.mechanic === 'balanca' && config.fruits) {
    const fruits = config.fruits
    if (!play.pan) fail('Falta o prato.')
    const pan = play.pan ?? [0, 0, 0]
    if (pan.some((count, index) => count > (fruits.basket[index] ?? 0)))
      fail('Peças demais no prato.')
    if (play.left !== config.left || play.right !== faiscaWeightOf(fruits.theme, pan))
      fail('Os pesos não conferem.')
  } else if (config.mechanic === 'balanca' && play.mechanic === 'balanca') {
    if (play.pan) fail('Este prato não tem três pesos.')
    if (config.melons) {
      if (play.left !== config.left) fail('O prato da melancia não se mexe.')
      if (play.right > config.right + (config.basket ?? 0)) fail('Maçãs demais no prato.')
      if (play.moves < Math.abs(play.right - config.right)) fail('As passadas não conferem.')
    } else {
      if (play.left + play.right !== config.left + config.right)
        fail('A quantidade de maçãs mudou.')
      if (play.moves < Math.abs(play.left - config.left)) fail('As passadas não conferem.')
    }
  }
  if (config.mechanic === 'colar' && play.mechanic === 'colar') {
    if (play.filled.length !== faiscaBeadBlanks(config).length) fail('As contas não conferem.')
    if (play.filled.some((value) => value !== null && !config.colors.includes(value)))
      fail('Uma conta usa uma cor fora da paleta.')
    if (play.cutAfter !== null && (!config.cut || play.cutAfter >= config.beads.length))
      fail('Esse colar não pede corte ali.')
    if (
      play.flag != null &&
      (config.train?.flag === undefined || !config.colors.includes(play.flag))
    )
      fail('Figura desconhecida.')
  }
  if (config.mechanic === 'encaixe' && play.mechanic === 'encaixe') {
    if (play.hole !== null && !config.holes.some((hole) => hole.id === play.hole))
      fail('Buraco desconhecido.')
    if (
      play.piece !== undefined &&
      !faiscaEncaixePieces(config).some((piece) => piece.id === play.piece)
    )
      fail('Peça desconhecida.')
  }
  if (config.mechanic === 'caminho' && play.mechanic === 'caminho') {
    if (play.commands.length > config.maxCommands) fail('Setas demais para este caminho.')
    if (config.fix) {
      if (play.commands.length !== config.given?.length) fail('O programa tem as mesmas setas.')
    } else if (config.given && play.commands.length) fail('As setas deste caminho já vêm prontas.')
  }
  if (config.mechanic === 'montagem' && play.mechanic === 'montagem') {
    if (play.placed.some((pose) => !config.pieces.some((piece) => piece.id === pose.id)))
      fail('Peça desconhecida.')
  }
  if (config.mechanic === 'medir' && play.mechanic === 'medir') {
    if (play.bigger !== null && !config.snakes?.some((item) => item.id === play.bigger))
      fail('Cobrinha desconhecida.')
    if (play.difference !== null && !config.options?.includes(play.difference))
      fail('Carta desconhecida.')
    if (play.count != null && !config.options?.includes(play.count)) fail('Carta desconhecida.')
    if (play.filled && (!config.fill || !config.snakes || !config.units))
      fail('Aqui não se põem blocos.')
    if (
      play.filled &&
      config.snakes &&
      config.units &&
      play.filled.some(
        (count, index) =>
          count * (config.units?.[index] ?? 1) > (config.snakes?.[index]?.length ?? 0) + 2,
      )
    )
      fail('Blocos demais.')
    if (config.units && (play.offsets[0] !== 0 || play.offsets[1] !== 0))
      fail('Medindo com blocos, as cobrinhas ficam na parede.')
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
    if (!config.choose && (play.asked !== undefined || play.pick !== undefined))
      fail('Aqui não se escolhem perguntas.')
    if (play.asked?.some((value) => !config.clues.some((item) => item.id === value)))
      fail('Pergunta desconhecida.')
    if (play.pick != null && !config.monsters.some((item) => item.id === play.pick))
      fail('Monstrinho desconhecido.')
  }
  if (config.mechanic === 'sorteio' && play.mechanic === 'sorteio') {
    if (play.answers.length !== config.questions.length) fail('As respostas não conferem.')
    if (play.kept.length !== config.bag.length) fail('O saquinho não confere.')
    if (!config.arrange && !config.equalize && play.kept.some((value) => !value))
      fail('Este saquinho não se arruma.')
    const bag = config.bag.filter((_, index) => play.kept[index])
    if (play.draws.some((item) => !bag.includes(item)))
      fail('Sorteio impossível para este saquinho.')
    if (play.draws.length > config.draws) fail('Sorteios demais.')
    if (play.pick != null && !config.compareWith) fail('Só há um saquinho.')
    if (play.added && play.added.length !== (config.equalize?.length ?? -1))
      fail('A mesa não confere.')
    if (play.box && (!config.build || play.box.length > config.build.max))
      fail('A caixa não confere.')
    if (play.box?.some((item) => !config.bag.includes(item))) fail('Isso não está na bandeja.')
    if (play.answer != null && (!config.worst || !config.options?.includes(play.answer)))
      fail('Carta desconhecida.')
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
    if (play.answer !== null && !config.options?.includes(play.answer)) fail('Carta desconhecida.')
    if (play.painted && !config.view) fail('Aqui não se pinta a vista.')
    if (play.added) {
      const [w, h, d] = config.target ?? [0, 0, 0]
      const taken = new Set(config.cubes.map((c) => c.join(',')))
      if (play.added.some(([x, y, z]) => x >= w || y >= h || z >= d || taken.has(`${x},${y},${z}`)))
        fail('Cubinho fora dos buracos.')
    }
  }
  if (config.mechanic === 'espelho' && play.mechanic === 'espelho') {
    if (config.mode === 'pintar' && play.opened) fail('Este papel não se abre.')
    if (config.mode === 'dobra' && play.painted.length) fail('O papel dobrado não se pinta.')
    if (
      play.painted.some(
        (item) =>
          item.x < config.columns ||
          item.x >= config.columns * 2 ||
          item.y >= config.rows ||
          !config.colors.includes(item.color),
      )
    )
      fail('Quadradinho fora da asa da direita.')
    if (new Set(play.painted.map((item) => `${item.x},${item.y}`)).size !== play.painted.length)
      fail('Quadradinho pintado duas vezes.')
  }
  if (config.mechanic === 'casas' && play.mechanic === 'casas') {
    const used = play.slotOf.filter((slot) => slot !== null)
    if (new Set(used).size !== used.length) fail('Dois na mesma casa.')
  }
  if (config.mechanic === 'combinacoes' && play.mechanic === 'combinacoes') {
    if (
      play.photos.some(
        ([row, column]) => row >= config.rows.length || column >= config.columns.length,
      )
    )
      fail('Foto desconhecida.')
  }
  if (
    config.mechanic === 'fin_realizador' &&
    play.mechanic === 'fin_realizador' &&
    !arquitetoBoard(config, play).valid
  )
    fail('Jogada fora dos limites da atividade.')
  if (
    config.mechanic === 'fin_visionario' &&
    play.mechanic === 'fin_visionario' &&
    !arquitetoBoard(config, play).valid
  )
    fail('Jogada fora dos limites da atividade.')

  if (
    config.mechanic === 'fin_arquiteto' &&
    play.mechanic === 'fin_arquiteto' &&
    !arquitetoBoard(config, play).valid
  )
    fail('Jogada fora dos limites da atividade.')

  if (
    config.mechanic === 'fin_inventor' &&
    play.mechanic === 'fin_inventor' &&
    !inventorBoard(config, play).valid
  )
    fail('Jogada fora dos limites da atividade.')
  if (
    config.mechanic === 'fin_construtor' &&
    play.mechanic === 'fin_construtor' &&
    !constructorBoard(config, play).valid
  )
    fail('Jogada fora dos limites da atividade.')
  if (config.mechanic === 'vila' && play.mechanic === 'vila' && !vilaBoard(config, play).valid)
    fail('Jogada fora dos limites da vila.')
  if (
    config.mechanic === 'decisoes' &&
    play.mechanic === 'decisoes' &&
    !decisaoValida(cenaDecisao(config), play, config.round)
  )
    fail('A jogada não cabe nesta rodada.')
  if (config.mechanic === 'planejamento' && play.mechanic === 'planejamento') {
    if (
      play.moves.length !== config.steps.length ||
      !config.steps[play.step] ||
      play.moves.some((m, i) => !config.steps[i] || movimentoInvalido(config.steps[i], m))
    )
      fail('A jogada não cabe no plano.')
  }
  avancadoPlayIssue(config, play, fail)
  if (isExploradorGame(config)) {
    const issue = exploradorLogica(config).playIssue?.(config, play)
    if (issue) fail(issue)
  }
  if (isFaiscaFinConfig(config)) {
    const issue = faiscaFinPlayIssue(config, play as never)
    if (issue) fail(issue)
  }
  return state
}

function avancadoPlayIssue(
  config: FaiscaGameConfig,
  play: FaiscaGamePlay,
  fail: (message: string) => never,
): void {
  const used = (values: readonly number[]) => new Set(values).size !== values.length
  if (config.mechanic === 'filas' && play.mechanic === 'filas') {
    if (play.pairs.some(([a, b]) => a >= config.top || b >= config.bottom))
      fail('Criança desconhecida.')
    if (used(play.pairs.map(([a]) => a)) || used(play.pairs.map(([, b]) => b)))
      fail('Uma criança está em dois pares.')
  }
  if (config.mechanic === 'malha' && play.mechanic === 'malha') {
    if (play.painted.some(([x, y]) => x >= config.columns || y >= config.rows))
      fail('Casa fora da malha.')
  }
  if (config.mechanic === 'molduras' && play.mechanic === 'molduras') {
    const sizes = config.frames.map(([w, h]) => `${w}x${h}`)
    if (
      play.found.some(
        (rect) =>
          !sizes.includes(`${rect.w}x${rect.h}`) ||
          rect.x + rect.w > config.columns ||
          rect.y + rect.h > config.rows,
      )
    )
      fail('Moldura fora da figura.')
  }
  if (config.mechanic === 'dominos' && play.mechanic === 'dominos') {
    const option = play.figure != null ? config.card?.options[play.figure] : undefined
    if (play.figure != null && option?.kind !== 'figura') fail('Figura desconhecida.')
    if (play.figure !== undefined && !config.card) fail('Este jogo não escolhe figura.')
    const figure = option?.kind === 'figura' ? option.cells : config.cells
    const inside = new Set(figure.map(([x, y]) => `${x},${y}`))
    const covered = play.pieces.flatMap(([a, b]) => [`${a[0]},${a[1]}`, `${b[0]},${b[1]}`])
    if (play.pieces.some(([a, b]) => !faiscaCellsAdjacent(a, b))) fail('Dominó em casas separadas.')
    if (covered.some((item) => !inside.has(item))) fail('Dominó fora da figura.')
    if (new Set(covered).size !== covered.length) fail('Dois dominós na mesma casa.')
  }
  if (config.mechanic === 'regua' && play.mechanic === 'regua') {
    if (play.hops.some((hop) => hop >= config.end - config.start)) fail('Pulinho fora da régua.')
    if (play.answer !== null && !config.options?.includes(play.answer)) fail('Carta desconhecida.')
  }
  if (config.mechanic === 'contorno' && play.mechanic === 'contorno') {
    const sides = config.figures.map(
      (figure) => new Set(faiscaBorderSides(figure.cells as FaiscaGridCell[])),
    )
    if (play.sides.some(([f, x, y, side]) => !sides[f]?.has(`${x},${y},${side}`)))
      fail('Esse lado não é da borda.')
  }
  if (config.mechanic === 'noites' && play.mechanic === 'noites') {
    if (play.moons.some((moon) => moon >= config.days.length - 1)) fail('Noite fora da faixa.')
    if (play.marked.some((day) => day >= config.days.length)) fail('Dia fora da faixa.')
    if (play.answer !== null && !config.options?.includes(play.answer)) fail('Carta desconhecida.')
  }
  if (config.mechanic === 'tocaaqui' && play.mechanic === 'tocaaqui') {
    if (play.pairs.some(([a, b]) => a >= b || b >= config.people)) fail('Dupla desconhecida.')
  }
  if (config.mechanic === 'fotos' && play.mechanic === 'fotos') {
    const album = new Set(config.album.map((item) => item.join(',')))
    if (play.orders.some((item) => new Set(item).size !== 3)) fail('Cada foto tem os três bichos.')
    if (play.orders.some((item) => album.has(item.join(',')))) fail('Essa foto já está no álbum.')
  }
  if (config.mechanic === 'moldes' && play.mechanic === 'moldes') {
    if ([...play.marked, ...play.folded].some((index) => index >= config.nets.length))
      fail('Molde desconhecido.')
  }
}

/** Distingue uma jogada pronta para conferir de um começo vazio. */
export function isFaiscaGameAnswered(config: FaiscaGameConfig, raw: unknown): boolean {
  let state: ActivityFaiscaGameState
  try {
    state = parseFaiscaGameState(config, raw)
  } catch {
    return false
  }
  if (config.card) return state.choice != null
  if ((state.found?.length ?? 0) > 0 || (state.done ?? 0) > 0) return true
  const play = state.play
  if (isExploradorGame(play)) return exploradorLogica(play).answered(config, play)
  switch (play.mechanic) {
    case 'ninhos':
      return config.mechanic === 'ninhos' &&
        (config.question === 'alimentar' || config.question === 'minimo')
        ? play.nestOf.some((nest) => nest !== null)
        : play.answer !== null
    case 'cubos3d':
      return play.painted ? play.painted.length > 0 : play.answer !== null
    case 'barquinho':
    case 'roda':
      return play.answer !== null
    case 'balanca':
      return play.moves > 0
    case 'colar':
      return play.flag !== undefined
        ? play.flag !== null
        : play.filled.every((value) => value !== null)
    case 'encaixe':
      return play.hole !== null
    case 'caminho':
      return config.mechanic === 'caminho' && config.fix
        ? play.commands.some((command, index) => command !== config.given?.[index])
        : play.commands.length > 0
    case 'montagem':
      return play.placed.length > 0
    case 'medir':
      return (
        play.bigger !== null ||
        play.difference !== null ||
        play.count != null ||
        (play.filled?.some((count) => count > 0) ?? false)
      )
    case 'sequencia':
      return play.slots.some((value) => value !== null)
    case 'pistas':
      return play.crossed.length > 0 || play.pick != null || (play.asked?.length ?? 0) > 0
    case 'sorteio':
      return (
        (config.mechanic === 'sorteio' &&
          config.questions.length > 0 &&
          play.answers.every((value) => value !== null)) ||
        play.kept.some((value) => !value) ||
        play.draws.length > 0 ||
        play.pick != null ||
        (play.added?.some(Boolean) ?? false) ||
        (play.box?.length ?? 0) > 0 ||
        play.answer != null
      )
    case 'desenho':
      return play.strokes.length > 0
    case 'espelho':
      return play.painted.length > 0
    case 'casas':
      return play.slotOf.some((slot) => slot !== null)
    case 'combinacoes':
      return play.photos.length > 0
    case 'filas':
      return play.pairs.length > 0
    case 'malha':
      return play.painted.length > 0
    case 'molduras':
      return play.found.length > 0 || (state.done ?? 0) > 0
    case 'dominos':
      return play.pieces.length > 0 || play.none || (state.found?.length ?? 0) > 0
    case 'regua':
      return play.answer !== null
    case 'contorno':
      return play.pick !== null
    case 'noites':
      return play.answer !== null || play.marked.length > 0
    case 'tocaaqui':
      return play.pairs.length > 0
    case 'fotos':
      return play.orders.length > 0 || (state.done ?? 0) > 0
    case 'moldes':
      return play.marked.length > 0 || (state.done ?? 0) > 0
    case 'mercado':
    case 'mochila':
    case 'cofrinho':
    case 'potes':
      return faiscaFinAnswered(play)
    case 'fin_realizador':
      return config.mechanic === 'fin_realizador' && arquitetoBoard(config, play).ready

    case 'fin_visionario':
      return config.mechanic === 'fin_visionario' && arquitetoBoard(config, play).ready
    case 'fin_arquiteto':
      return config.mechanic === 'fin_arquiteto' && arquitetoBoard(config, play).ready
    case 'fin_inventor':
      return config.mechanic === 'fin_inventor' && inventorBoard(config, play).ready
    case 'fin_construtor':
      return config.mechanic === 'fin_construtor' && constructorBoard(config, play).ready
    case 'vila':
      // Na rodada 3 a resposta é conferida antes da pista que explica.
      return config.mechanic === 'vila' && vilaBoard(config, play).decided
    case 'decisoes':
      return (
        config.mechanic === 'decisoes' &&
        play.answer !== null &&
        decisaoValida(cenaDecisao(config), play, config.round)
      )
    case 'planejamento':
      // Cada parte é conferida no “Continuar”: vale até a parte aberta, sem esperar as seguintes.
      return config.mechanic === 'planejamento' && parteProntaNoPlano(config.steps, play)
  }
}
