import { describe, expect, test } from 'bun:test'
import { FAISCA_BASICO_ACTIVITIES, type FaiscaCatalogRound } from '../src/activity-games/catalog'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { faiscaFittingTurns } from '../src/activity-games/geometry'
import {
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  faiscaBeadBlanks,
  faiscaEncaixePieces,
  faiscaTracePath,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  createActivityInteractionState,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import {
  evaluateActivityInteraction,
  isActivityInteractionAnswered,
} from '../src/activity-interactions/evaluate'
import { rodadaAntigaDaFaisca } from './fixtures/faisca-rodadas-antigas'

type Point = [number, number]

function definition(item: FaiscaCatalogRound) {
  return ActivityInteractionDefinitionSchema.parse({
    version: ACTIVITY_INTERACTION_VERSION,
    kind: 'faisca_game',
    prompt: item.prompt,
    hints: item.hints,
    config: item.config,
    solution: item.solution,
  })
}

function pathCommands(config: Extract<FaiscaCatalogRound['config'], { mechanic: 'caminho' }>) {
  const moves = [
    ['up', 0, -1],
    ['right', 1, 0],
    ['down', 0, 1],
    ['left', -1, 0],
  ] as const
  const key = (x: number, y: number) => `${x},${y}`
  const seen = new Map<string, (typeof moves)[number][0][]>([
    [key(config.start.x, config.start.y), []],
  ])
  const queue: Point[] = [[config.start.x, config.start.y]]
  while (queue.length) {
    const [x, y] = queue.shift() as Point
    const path = seen.get(key(x, y)) ?? []
    if (x === config.home?.x && y === config.home?.y) return path
    for (const [name, dx, dy] of moves) {
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= config.columns || ny >= config.rows) continue
      if (config.rocks.some((rock) => rock.x === nx && rock.y === ny) || seen.has(key(nx, ny)))
        continue
      seen.set(key(nx, ny), [...path, name])
      queue.push([nx, ny])
    }
  }
  throw new Error('sem caminho')
}

/** Contorno convexo de pontos ao redor das figuras: uma "rodinha" desenhada. */
function loopAround(points: readonly Point[]): Point[] {
  const around = points.flatMap(([x, y]) =>
    Array.from({ length: 8 }, (_, index) => {
      const angle = (index * Math.PI) / 4
      return [Math.round(x + 34 * Math.cos(angle)), Math.round(y + 34 * Math.sin(angle))] as Point
    }),
  )
  const sorted = [...around].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: Point, a: Point, b: Point) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list: Point[]) => {
    const hull: Point[] = []
    for (const point of list) {
      while (
        hull.length >= 2 &&
        cross(hull[hull.length - 2] as Point, hull[hull.length - 1] as Point, point) <= 0
      )
        hull.pop()
      hull.push(point)
    }
    hull.pop()
    return hull
  }
  return [...half(sorted), ...half([...sorted].reverse())]
}

const DRAW_GROUPS: Record<string, string[][]> = {
  maca: [
    ['maca-1', 'maca-2'],
    ['maca-3', 'maca-4'],
    ['maca-5', 'maca-6'],
  ],
  estrela: [
    ['estrela-1', 'estrela-2', 'estrela-3'],
    ['estrela-4', 'estrela-5', 'estrela-6'],
  ],
}

function solvedPlay(item: FaiscaCatalogRound): FaiscaGamePlay {
  const { config, solution } = item
  switch (config.mechanic) {
    case 'ninhos':
      if (solution.mechanic !== 'ninhos') break
      return {
        mechanic: 'ninhos',
        nestOf: Array.from({ length: config.birds }, (_, index) =>
          index < config.nests ? index : null,
        ),
        answer: solution.answer,
      }
    case 'barquinho':
      if (solution.mechanic !== 'barquinho') break
      return { mechanic: 'barquinho', answer: solution.answer }
    case 'balanca': {
      const half = (config.left + config.right) / 2
      return { mechanic: 'balanca', left: half, right: half, moves: Math.abs(config.left - half) }
    }
    case 'colar':
      if (solution.mechanic !== 'colar') break
      return {
        mechanic: 'colar',
        filled: faiscaBeadBlanks(config).map(
          (position) => solution.block[position % solution.block.length] ?? null,
        ),
        cutAfter: solution.cutAfter ?? null,
      }
    case 'encaixe': {
      if (solution.mechanic !== 'encaixe') break
      const hole = config.holes.find((entry) => entry.id === solution.hole)
      const pieces = faiscaEncaixePieces(config)
      const piece = pieces.find((entry) => entry.id === (solution.piece ?? pieces[0]?.id))
      return {
        mechanic: 'encaixe',
        turns: faiscaFittingTurns(piece?.cells ?? [], hole?.cells ?? [])[0] ?? 0,
        hole: solution.hole,
        ...(config.pieces ? { piece: piece?.id } : {}),
      }
    }
    case 'caminho':
      return { mechanic: 'caminho', commands: pathCommands(config) }
    case 'montagem':
      if (solution.mechanic !== 'montagem') break
      return { mechanic: 'montagem', placed: solution.reference }
    case 'medir':
      if (solution.mechanic !== 'medir') break
      return {
        mechanic: 'medir',
        offsets: [0, 0],
        bigger: config.asks.includes('maior') ? (solution.bigger ?? null) : null,
        difference: solution.difference ?? null,
      }
    case 'sequencia':
      if (solution.mechanic !== 'sequencia') break
      return { mechanic: 'sequencia', slots: solution.order }
    case 'pistas':
      if (solution.mechanic !== 'pistas') break
      return {
        mechanic: 'pistas',
        crossed: config.monsters
          .filter((entry) => entry.id !== solution.hidden)
          .map((entry) => entry.id),
        useless: solution.useless ?? null,
      }
    case 'sorteio': {
      if (solution.mechanic !== 'sorteio') break
      const kept = config.bag.map((entry) => !config.arrange || entry === config.arrange)
      const first = config.bag.find((_, index) => kept[index]) ?? 'estrela'
      return {
        mechanic: 'sorteio',
        answers: solution.answers,
        kept,
        draws: Array(config.draws).fill(first),
      }
    }
    case 'desenho': {
      if (solution.mechanic !== 'desenho') break
      if (config.rule.kind === 'grupos') {
        const picture = config.items[0]?.picture ?? 'maca'
        return {
          mechanic: 'desenho',
          strokes: (DRAW_GROUPS[picture] ?? []).map((group) =>
            loopAround(
              group.map((id) => {
                const found = config.items.find((entry) => entry.id === id)
                return [found?.x ?? 0, found?.y ?? 0] as Point
              }),
            ),
          ),
          remainder: solution.remainder ?? null,
          more: null,
        }
      }
      const { from, to } = config.rule
      const froms = config.items.filter((entry) => entry.picture === from)
      const tos = config.items.filter((entry) => entry.picture === to)
      return {
        mechanic: 'desenho',
        strokes: tos.map((target, index) => {
          const source = froms[index] ?? froms[0]
          return [
            [source?.x ?? 0, source?.y ?? 0],
            [target.x, target.y],
          ] as Point[]
        }),
        remainder: null,
        more: solution.more ?? null,
      }
    }
    case 'pergunta':
      if (solution.mechanic !== 'pergunta') break
      return { mechanic: 'pergunta', carta: solution.certa }
    case 'cubos3d':
      if (solution.mechanic !== 'cubos3d') break
      return { mechanic: 'cubos3d', answer: solution.answer }
  }
  throw new Error('rodada inconsistente')
}

const ROUNDS = FAISCA_BASICO_ACTIVITIES.flatMap((activity) =>
  activity.rounds.map((item, index) => ({
    name: `${activity.number}.${index + 1} ${activity.slug}`,
    item,
  })),
)

describe('catálogo Faísca básico', () => {
  test('13 atividades com 3 rodadas, numeradas e com slugs únicos', () => {
    expect(FAISCA_BASICO_ACTIVITIES.map((activity) => activity.number)).toEqual(
      Array.from({ length: 13 }, (_, index) => index + 1),
    )
    expect(new Set(FAISCA_BASICO_ACTIVITIES.map((activity) => activity.slug)).size).toBe(13)
    expect(ROUNDS).toHaveLength(39)
  })

  for (const { name, item } of ROUNDS) {
    test(`${name}: começa sem resposta, a jogada certa passa e a projeção não leva a solução`, () => {
      const parsed = definition(item)
      const learner = toLearnerActivityInteraction(parsed)
      expect(Object.hasOwn(learner, 'solution')).toBe(false)
      expect(JSON.stringify(learner)).not.toContain(item.solution.explanation)

      const start = createActivityInteractionState(learner)
      expect(isActivityInteractionAnswered(parsed, start)).toBe(false)
      expect(evaluateActivityInteraction(parsed, start).result).toBe('not_yet')

      const solved = { kind: 'faisca_game', play: solvedPlay(item) }
      expect(isActivityInteractionAnswered(parsed, solved)).toBe(true)
      const evaluation = evaluateActivityInteraction(parsed, solved)
      expect(evaluation).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
    })
  }
})

describe('erros típicos recebem devolutiva e marcas', () => {
  const find = (slug: string, index: number) => {
    const activity = FAISCA_BASICO_ACTIVITIES.find((entry) => entry.slug === slug)
    const item = activity?.rounds[index]
    if (!item) throw new Error(slug)
    return item
  }
  const run = (item: FaiscaCatalogRound, play: unknown) =>
    evaluateFaiscaGame(item.config, item.solution, { kind: 'faisca_game', play })

  test('ninhos: carta errada marca a carta', () => {
    const item = find('cada-passarinho-no-seu-ninho', 1)
    const play = { ...solvedPlay(item), answer: 2 }
    expect(run(item, play)).toMatchObject({
      result: 'not_yet',
      feedback: 'Vamos contar juntos?',
      marks: ['carta-2', 'contar-juntos'],
    })
  })

  test('barquinho: somar tudo (7) não passa', () => {
    const item = find('o-barquinho-dos-sapos', 2)
    expect(run(item, { mechanic: 'barquinho', answer: 7 }).result).toBe('not_yet')
  })

  test('balança: equilibrar com passadas demais pede o mínimo', () => {
    const item = find('a-balanca-das-macas', 2)
    const result = run(item, { mechanic: 'balanca', left: 5, right: 5, moves: 4 })
    expect(result.result).toBe('not_yet')
    expect(result.feedback).toContain('MENOS maçãs')
  })

  test('colar: contas fora do padrão e corte no lugar errado', () => {
    const item = find('o-colar-que-se-repete', 1)
    const wrong = run(item, {
      mechanic: 'colar',
      filled: ['amarelo', 'azul', 'amarelo'],
      cutAfter: 3,
    })
    expect(wrong).toMatchObject({ result: 'not_yet', marks: ['conta-8'] })
    const cut = run(item, { mechanic: 'colar', filled: ['amarelo', 'azul', 'azul'], cutAfter: 2 })
    expect(cut).toMatchObject({ result: 'not_yet', marks: ['corte-2'] })
  })

  test('encaixe: giro errado diz quase; peça espelhada explica o espelho', () => {
    const item = find('gira-e-encaixa', 2)
    const play = solvedPlay(item)
    if (play.mechanic !== 'encaixe') throw new Error('mecânica')
    expect(play.piece).toBe('laranja')
    expect(run(item, { ...play, turns: (play.turns + 1) % 4 }).feedback).toContain('Quase')
    for (const turns of [0, 1, 2, 3]) {
      const mirrored = run(item, { mechanic: 'encaixe', turns, hole: 'buraco', piece: 'roxa' })
      expect(mirrored).toMatchObject({ result: 'not_yet', marks: ['roxa'] })
      expect(mirrored.feedback).toContain('espelhada')
    }
  })

  test('encaixe: uma peça só ou várias, e com várias um buraco só', () => {
    const item = find('gira-e-encaixa', 2)
    if (item.config.mechanic !== 'encaixe') throw new Error('mecânica')
    const both = { ...item.config, piece: item.config.pieces?.[0]?.cells }
    expect(FaiscaGameConfigSchema.safeParse(both).success).toBe(false)
    const twoHoles = {
      ...item.config,
      holes: [...item.config.holes, { id: 'outro', cells: [[0, 0]] }],
    }
    expect(FaiscaGameConfigSchema.safeParse(twoHoles).success).toBe(false)
  })

  test('caminho: bater na pedra marca o passo; caminho longo não é o mais curto', () => {
    const item = find('zappy-volta-pra-casa', 2)
    const rock = run(item, { mechanic: 'caminho', commands: ['right', 'right'] })
    expect(rock).toMatchObject({ result: 'not_yet', marks: ['passo-1'] })
    const long = ['down', 'down', 'right', 'right', 'right', 'right', 'up', 'up'] as const
    if (item.config.mechanic !== 'caminho') throw new Error('mecânica')
    expect(faiscaTracePath(item.config, long).reached).toBe(true)
    // Diz quantas setas a criança usou, nunca o mínimo (seria a resposta).
    const longFeedback = run(item, { mechanic: 'caminho', commands: long }).feedback
    expect(longFeedback).toContain('usou 8 setas')
    expect(longFeedback).not.toContain('6')
    const around = ['up', 'right', 'right', 'right', 'right', 'down']
    expect(run(item, { mechanic: 'caminho', commands: around }).result).toBe('passed')
    const detour = ['up', 'right', 'right', 'right', 'right', 'right', 'down', 'left']
    expect(run(item, { mechanic: 'caminho', commands: detour }).feedback).toContain('usou 8 setas')
  })

  test('montagem: sobreposição e peça sem girar', () => {
    const item = rodadaAntigaDaFaisca('b7.3')
    const overlap = run(item, {
      mechanic: 'montagem',
      placed: [
        { id: 'verde', x: 0, y: 0, turns: 0 },
        { id: 'roxa', x: 1, y: 0, turns: 0 },
        { id: 'amarela', x: 1, y: 1, turns: 0 },
      ],
    })
    expect(overlap.result).toBe('not_yet')
    expect(overlap.marks).toContain('celula-1,0')
  })

  test('montagem: o quadrado de nove casas pede girar a segunda peça', () => {
    const item = find('duas-pecas-um-quadrado', 2)
    if (item.config.mechanic !== 'montagem') throw new Error('mecânica')
    expect(item.config.pieces).toHaveLength(2)
    expect(item.config.pieces.map(({ cells }) => cells.length)).toEqual([6, 3])
    const verde = { id: 'verde', x: 0, y: 0, turns: 0 }
    for (const x of [0, 1, 2])
      for (const y of [0, 1, 2])
        expect(
          run(item, { mechanic: 'montagem', placed: [verde, { id: 'roxa', x, y, turns: 0 }] })
            .result,
        ).toBe('not_yet')
  })

  test('medir: a pegadinha da cobrinha que vai mais longe', () => {
    const item = find('qual-cobrinha-e-maior', 2)
    expect(
      run(item, { mechanic: 'medir', offsets: [0, 0], bigger: 'verde', difference: 2 }),
    ).toMatchObject({ result: 'not_yet', marks: ['verde'] })
    expect(
      run(item, { mechanic: 'medir', offsets: [4, 0], bigger: 'laranja', difference: 2 }).result,
    ).toBe('not_yet')
  })

  test('sequência: o intruso é marcado', () => {
    const item = find('o-que-vem-primeiro', 1)
    const result = run(item, {
      mechanic: 'sequencia',
      slots: ['ovos', 'lagarta', 'pintinho', 'borboleta'],
    })
    expect(result).toMatchObject({ result: 'not_yet', marks: ['pintinho'] })
  })

  test('pistas: riscar o escondido e escolher a pista errada', () => {
    const item = find('quem-e-o-monstrinho', 2)
    expect(run(item, { mechanic: 'pistas', crossed: ['e'], useless: null }).marks).toEqual(['e'])
    const wrongClue = run(item, {
      mechanic: 'pistas',
      crossed: ['a', 'b', 'c', 'd', 'f'],
      useless: 'chifres',
    })
    expect(wrongClue.feedback).toContain('tirou alguém')
  })

  test('sorteio: resposta errada e saquinho ainda misturado', () => {
    const item = find('o-que-vai-sair-do-saquinho', 0)
    const wrong = run(item, {
      mechanic: 'sorteio',
      answers: ['pode', 'impossivel'],
      kept: [true, true, true],
      draws: [],
    })
    expect(wrong).toMatchObject({ result: 'not_yet', marks: ['pergunta-0'] })
    const arrange = find('o-que-vai-sair-do-saquinho', 2)
    const mixed = run(arrange, {
      mechanic: 'sorteio',
      answers: [],
      kept: [false, true, true, true, false],
      draws: [],
    })
    expect(mixed.feedback).toContain('Ainda tem lua lá dentro')
  })

  test('desenho: rodinha com quantidade errada é marcada', () => {
    const item = rodadaAntigaDaFaisca('b12.2')
    if (item.config.mechanic !== 'desenho') throw new Error('mecânica')
    const points = item.config.items.slice(0, 2).map((entry) => [entry.x, entry.y] as Point)
    const result = run(item, {
      mechanic: 'desenho',
      strokes: [loopAround(points)],
      remainder: null,
      more: null,
    })
    expect(result).toMatchObject({ result: 'not_yet', marks: ['estrela-1', 'estrela-2'] })
  })

  test('cubos: contar só os visíveis pede para girar', () => {
    const item = find('quantos-cubinhos', 2)
    expect(run(item, { mechanic: 'cubos3d', answer: 6 }).feedback).toContain('escondidos')
  })
})

describe('estado recusado', () => {
  const item = FAISCA_BASICO_ACTIVITIES[0]?.rounds[0] as FaiscaCatalogRound

  test('mecânica trocada, ids desconhecidos e campos extras', () => {
    expect(() =>
      parseFaiscaGameState(item.config, {
        kind: 'faisca_game',
        play: { mechanic: 'cubos3d', answer: 4 },
      }),
    ).toThrow()
    expect(() =>
      parseFaiscaGameState(item.config, {
        kind: 'faisca_game',
        play: { mechanic: 'ninhos', nestOf: [0, 0, null, null], answer: null },
      }),
    ).toThrow()
    expect(() =>
      parseFaiscaGameState(item.config, {
        kind: 'faisca_game',
        play: { mechanic: 'ninhos', nestOf: [null, null, null, null], answer: 9 },
      }),
    ).toThrow()
    expect(() =>
      parseFaiscaGameState(item.config, {
        kind: 'faisca_game',
        play: { mechanic: 'ninhos', nestOf: [null, null, null, null], answer: null, solved: true },
      }),
    ).toThrow()
    expect(isFaiscaGameAnswered(item.config, { kind: 'faisca_game', play: {} })).toBe(false)
  })

  test('sorteio não aceita tirar o que não está no saquinho', () => {
    const arrange = FAISCA_BASICO_ACTIVITIES[10]?.rounds[2] as FaiscaCatalogRound
    expect(() =>
      parseFaiscaGameState(arrange.config, {
        kind: 'faisca_game',
        play: {
          mechanic: 'sorteio',
          answers: [],
          kept: [false, true, false, true, false],
          draws: ['lua'],
        },
      }),
    ).toThrow()
  })

  test('solução inconsistente é recusada na autoria', () => {
    expect(() =>
      ActivityInteractionDefinitionSchema.parse({
        version: ACTIVITY_INTERACTION_VERSION,
        kind: 'faisca_game',
        prompt: item.prompt,
        hints: [],
        config: item.config,
        solution: { mechanic: 'ninhos', answer: 3, explanation: 'Errado.' },
      }),
    ).toThrow()
  })

  test('estado inicial é criado sem resposta', () => {
    for (const { item: entry } of ROUNDS)
      expect(isFaiscaGameAnswered(entry.config, createFaiscaGameState(entry.config))).toBe(false)
  })
})

describe('trilha pública do Básico', () => {
  test('as paradas e a gaveta do adulto acompanham o catálogo privado', async () => {
    const { FAISCA_BASICO_STOPS, FAISCA_GAME_MECHANIC_GUIDE } = await import(
      '../src/activity-games/basico'
    )
    expect(FAISCA_BASICO_STOPS).toHaveLength(FAISCA_BASICO_ACTIVITIES.length)
    for (const [index, activity] of FAISCA_BASICO_ACTIVITIES.entries()) {
      const stop = FAISCA_BASICO_STOPS[index]
      if (!stop) throw new Error(`parada ${index + 1} ausente`)
      // A rodada de assunto do 1º ano sem brinquedo próprio é uma pergunta com três cartas.
      for (const { config } of activity.rounds)
        expect([stop.mechanic, 'pergunta']).toContain(config.mechanic)
      expect(stop).toEqual({
        number: activity.number,
        title: activity.title,
        mechanic: activity.rounds[0].config.mechanic,
        island: activity.island,
      })
      expect(FAISCA_GAME_MECHANIC_GUIDE[stop.mechanic]).toEqual({
        skill: activity.skill,
        home: activity.home,
      })
    }
  })
})

test('desenho recusa figuras coladas (cada uma é um alvo grande para tocar)', () => {
  const round = FAISCA_BASICO_ACTIVITIES[11]?.rounds[0]
  if (round?.config.mechanic !== 'desenho') throw new Error('rodada de desenho esperada')
  const [first, ...rest] = round.config.items
  if (!first) throw new Error('sem figuras')
  const config = {
    ...round.config,
    items: [first, { ...first, id: 'colada', x: first.x + 60 }, ...rest.slice(1)],
  }
  expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
  expect(FaiscaGameConfigSchema.safeParse(round.config).success).toBe(true)
})
