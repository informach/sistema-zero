import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '../src/activity-games/catalog-intermediario'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { FAISCA_INTERMEDIARIO_STOPS } from '../src/activity-games/intermediario'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  faiscaHouseSolutions,
  faiscaMirrorExpected,
  faiscaShortestPath,
  faiscaTracePath,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { evaluateActivityInteraction } from '../src/activity-interactions/evaluate'
import { rodadaAntigaDaFaisca } from './fixtures/faisca-rodadas-antigas'

type Round = FaiscaCatalogRound
type Config<M extends Round['config']['mechanic']> = Extract<Round['config'], { mechanic: M }>

function definition(item: Round) {
  return ActivityInteractionDefinitionSchema.parse({
    version: ACTIVITY_INTERACTION_VERSION,
    kind: 'faisca_game',
    prompt: item.prompt,
    hints: item.hints,
    config: item.config,
    solution: item.solution,
  })
}

const games = FAISCA_INTERMEDIARIO_ACTIVITIES
const game = (number: number) => {
  const found = games.find((item) => item.number === number)
  if (!found) throw new Error(`Sem jogo ${number}`)
  return found
}
const at = (number: number, index: number) => game(number).rounds[index] as Round
const withPlay = (item: Round, play: object): ActivityFaiscaGameState =>
  ({
    ...createFaiscaGameState(item.config),
    play: { ...createFaiscaGameState(item.config).play, ...play },
  }) as ActivityFaiscaGameState
const evaluate = (item: Round, state: ActivityFaiscaGameState) =>
  evaluateFaiscaGame(item.config, item.solution, state)

/** Caminho mais curto por BFS que passa pelas paradas, em comandos. */
function pathThrough(config: Config<'caminho'>) {
  const moves = [
    ['up', 0, -1],
    ['right', 1, 0],
    ['down', 0, 1],
    ['left', -1, 0],
  ] as const
  const stops = config.waypoints ?? []
  const all = (1 << stops.length) - 1
  const mask = (x: number, y: number, m: number) =>
    stops.reduce((acc, s, i) => (s.x === x && s.y === y ? acc | (1 << i) : acc), m)
  type Node = { x: number; y: number; m: number; path: (typeof moves)[number][0][] }
  const queue: Node[] = [
    { x: config.start.x, y: config.start.y, m: mask(config.start.x, config.start.y, 0), path: [] },
  ]
  const seen = new Set<string>()
  while (queue.length) {
    const node = queue.shift() as Node
    if (node.x === config.home?.x && node.y === config.home?.y && node.m === all) return node.path
    for (const [name, dx, dy] of moves) {
      const nx = node.x + dx
      const ny = node.y + dy
      if (nx < 0 || ny < 0 || nx >= config.columns || ny >= config.rows) continue
      if (config.rocks.some((r) => r.x === nx && r.y === ny)) continue
      const m = mask(nx, ny, node.m)
      const k = `${nx},${ny},${m}`
      if (seen.has(k)) continue
      seen.add(k)
      queue.push({ x: nx, y: ny, m, path: [...node.path, name] })
    }
  }
  throw new Error('sem caminho')
}

/** A jogada que resolve a rodada, por mecânica. */
function solved(item: Round): ActivityFaiscaGameState {
  const { config, solution } = item
  if (config.card && solution.card)
    return { ...createFaiscaGameState(config), choice: solution.card.answer, tested: true }
  switch (config.mechanic) {
    case 'ninhos': {
      const per = config.perNest ?? 1
      const nestOf = Array.from({ length: config.birds }, (_, i) =>
        i < config.nests * per ? Math.floor(i / per) : null,
      )
      return withPlay(item, {
        nestOf,
        answer:
          solution.mechanic === 'ninhos' && config.question !== 'alimentar'
            ? solution.answer
            : null,
      })
    }
    case 'barquinho':
      return withPlay(item, { answer: solution.mechanic === 'barquinho' ? solution.answer : null })
    case 'balanca': {
      const heavy = (config.melons?.count ?? 0) * (config.melons?.weight ?? 0) + config.left
      return withPlay(item, { right: heavy, moves: heavy })
    }
    case 'colar': {
      if (solution.mechanic !== 'colar' || !config.train?.flag) throw new Error('trem')
      return withPlay(item, {
        flag: solution.block[(config.train.flag - 1) % solution.block.length],
      })
    }
    case 'espelho':
      return withPlay(item, { painted: faiscaMirrorExpected(config) })
    case 'caminho':
      return withPlay(item, { commands: pathThrough(config) })
    case 'montagem':
      return withPlay(item, { placed: solution.mechanic === 'montagem' ? solution.reference : [] })
    case 'medir': {
      if (solution.mechanic !== 'medir' || !config.snakes) throw new Error('medir')
      const filled = config.fill
        ? config.snakes.map((snake, i) => snake.length / (config.units?.[i] ?? 1))
        : undefined
      return withPlay(item, {
        ...(filled ? { filled } : {}),
        ...(config.asks.includes('quantos') ? { count: solution.count } : {}),
        bigger: config.asks.includes('maior') ? (solution.bigger ?? null) : null,
      })
    }
    case 'roda':
      return withPlay(item, { answer: solution.mechanic === 'roda' ? solution.answer : null })
    case 'casas':
      return withPlay(item, { slotOf: solution.mechanic === 'casas' ? solution.slots : [] })
    case 'sorteio': {
      if (config.compareWith)
        return withPlay(item, { pick: solution.mechanic === 'sorteio' ? solution.pick : null })
      if (config.equalize) {
        // Põe as três luas da mesa: 4 estrelas e 4 luas.
        return withPlay(item, { added: config.equalize.map(() => true) })
      }
      throw new Error('sorteio')
    }
    case 'combinacoes':
      return withPlay(item, {
        photos: config.rows.flatMap((_, r) => config.columns.map((__, c) => [r, c] as const)),
      })
    case 'pergunta':
      return withPlay(item, { carta: solution.mechanic === 'pergunta' ? solution.certa : null })
    case 'cubos3d':
      return withPlay(item, { answer: solution.mechanic === 'cubos3d' ? solution.answer : null })
    default:
      throw new Error(`sem jogada para ${config.mechanic}`)
  }
}

describe('catálogo Faísca intermediário', () => {
  test('13 jogos com 3 rodadas; a terceira é sempre cartão de desafio', () => {
    expect(games).toHaveLength(13)
    expect(games.map((item) => item.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])
    expect(new Set(games.map((item) => item.slug)).size).toBe(13)
    for (const item of games) {
      expect(item.rounds).toHaveLength(3)
      expect(item.rounds.map((r) => Boolean(r.config.card))).toEqual([false, false, true])
    }
  })

  test('a trilha pública acompanha o catálogo privado', () => {
    expect(
      FAISCA_INTERMEDIARIO_STOPS.map((stop) => [stop.number, stop.title, stop.island]),
    ).toEqual(games.map((item) => [item.number, item.title, item.island]))
    expect(FAISCA_INTERMEDIARIO_STOPS.map((stop) => stop.mechanic)).toEqual(
      games.map((item) => item.rounds[0]?.config.mechanic),
    )
  })

  for (const item of games)
    test(`${item.number}. ${item.title}: as rodadas valem, começam sem resposta e passam resolvidas`, () => {
      for (const [index, entry] of item.rounds.entries()) {
        const def = definition(entry)
        if (def.kind !== 'faisca_game') throw new Error('kind')
        const start = createFaiscaGameState(entry.config)
        expect(isFaiscaGameAnswered(entry.config, start)).toBe(false)
        expect(evaluateActivityInteraction(def, start).result).toBe('not_yet')
        const good = solved(entry)
        expect(isFaiscaGameAnswered(entry.config, good)).toBe(true)
        const result = evaluateActivityInteraction(def, good)
        expect([index, result.result, result.feedback]).toEqual([
          index,
          'passed',
          entry.solution.explanation,
        ])
        const learner = toLearnerActivityInteraction(def)
        expect('solution' in learner).toBe(false)
        expect(JSON.stringify(learner)).not.toContain('reasons')
      }
    })
})

describe('cartão de desafio', () => {
  test('cada alternativa errada devolve o seu porquê e marca a opção', () => {
    for (const item of games) {
      const entry = item.rounds[2] as Round
      const answer = entry.solution.card?.answer
      expect(entry.config.card?.options).toHaveLength(3)
      for (const choice of [0, 1, 2]) {
        if (choice === answer) continue
        const result = evaluate(entry, { ...createFaiscaGameState(entry.config), choice })
        expect(result.result).toBe('not_yet')
        // Sem ter testado no brinquedo, o Zappy convida a testar.
        expect(result.feedback).toBe(
          `${entry.solution.card?.reasons[choice]} Quer testar no brinquedo?`,
        )
        expect(
          evaluate(entry, { ...createFaiscaGameState(entry.config), choice, tested: true })
            .feedback,
        ).toBe(entry.solution.card?.reasons[choice] as string)
        expect(result.marks).toEqual([`opcao-${choice}`])
      }
    }
  })

  test('testar no brinquedo aparece no resumo', () => {
    const entry = at(3, 2)
    const result = evaluate(entry, {
      ...createFaiscaGameState(entry.config),
      choice: 2,
      tested: true,
    })
    expect(result.summary).toContain('Testou no brinquedo')
  })

  test('jogo sem cartão recusa escolha; solução sem a alternativa certa é recusada', () => {
    const entry = at(1, 0)
    expect(() =>
      parseFaiscaGameState(entry.config, {
        kind: 'faisca_game',
        play: createFaiscaGameState(entry.config).play,
        choice: 1,
      }),
    ).toThrow()
    const card = at(1, 2)
    expect(() =>
      ActivityInteractionDefinitionSchema.parse({
        version: ACTIVITY_INTERACTION_VERSION,
        kind: 'faisca_game',
        prompt: card.prompt,
        hints: card.hints,
        config: card.config,
        solution: { ...card.solution, card: { ...card.solution.card, answer: 0 } },
      }),
    ).toThrow()
  })

  test('alternativas que não combinam com o brinquedo são recusadas', () => {
    const entry = at(9, 2)
    const bad = {
      ...entry.config,
      card: {
        ...entry.config.card,
        options: entry.config.card?.options.map((o, i) =>
          i === 0 ? { kind: 'numero', value: 1 } : o,
        ),
      },
    }
    expect(FaiscaGameConfigSchema.safeParse(bad).success).toBe(true)
    const wrongKind = {
      ...entry.config,
      card: {
        ...entry.config.card,
        options: entry.config.card?.options.map((o, i) =>
          i === 0 ? { kind: 'casa', x: 1, y: 1 } : o,
        ),
      },
    }
    expect(FaiscaGameConfigSchema.safeParse(wrongKind).success).toBe(false)
  })
})

describe('erros típicos do intermediário', () => {
  test('filhotes: parar no meio pede mais comida; faltam errado marca a carta', () => {
    const r1 = at(1, 0)
    expect(evaluate(r1, withPlay(r1, { nestOf: [0, 1, 2, null, null, null] })).feedback).toContain(
      'com fome e minhoca no chão',
    )
    const r2 = at(1, 1)
    const full = solved(r2)
    const wrong = { ...full, play: { ...full.play, answer: 3 } } as ActivityFaiscaGameState
    expect(evaluate(r2, wrong).marks).toEqual(['carta-3'])
  })

  test('ônibus: somar quem entra e esquecer quem sai na mesma parada', () => {
    const r2 = rodadaAntigaDaFaisca('i2.2')
    expect(evaluate(r2, withPlay(r2, { answer: 8 })).feedback).toBe(
      'Começou com 4. Na parada 1, entraram 3 e saíram 3. Na parada 2, entraram 1. Ficaram 5.',
    )
  })

  test('melancia: pôr só três maçãs quando há duas do lado dela', () => {
    const r2 = at(3, 1)
    expect(evaluate(r2, withPlay(r2, { right: 3, moves: 3 })).feedback).toContain('E as duas maçãs')
    expect(evaluate(r2, withPlay(r2, { right: 7, moves: 7 })).feedback).toContain('pesam mais')
  })

  test('trem: figura errada no vagão da bandeira', () => {
    const r2 = at(4, 1)
    expect(evaluate(r2, withPlay(r2, { flag: 'azul' })).marks).toEqual([
      'figura-azul',
      'dizer-juntos',
    ])
  })

  test('espelho: copiar igual em vez de espelhar', () => {
    const r1 = at(5, 0)
    if (r1.config.mechanic !== 'espelho') throw new Error('espelho')
    const columns = r1.config.columns
    const copy = r1.config.cells.map((c) => ({ ...c, x: c.x + columns }))
    expect(evaluate(r1, withPlay(r1, { painted: copy })).feedback).toBe(
      'Você copiou igual. No espelho fica virado!',
    )
  })

  test('caminho: ir direto sem passar pela maçã; caminho longo não é o mais curto', () => {
    const r1 = at(6, 0)
    expect(
      evaluate(r1, withPlay(r1, { commands: ['right', 'right', 'right', 'right'] })).feedback,
    ).toContain('esqueceu a maçã')
    const r2 = at(6, 1)
    if (r2.config.mechanic !== 'caminho') throw new Error('caminho')
    expect(faiscaShortestPath(r2.config)).toBe(10)
    const longer = ['right', 'left', ...pathThrough(r2.config)] as const
    expect(evaluate(r2, withPlay(r2, { commands: longer })).feedback).toContain(
      `usou ${longer.length} setas`,
    )
    const toy = at(6, 2)
    if (toy.config.mechanic !== 'caminho' || !toy.config.given) throw new Error('toy')
    expect(faiscaTracePath(toy.config, toy.config.given).points.at(-1)).toEqual({ x: 3, y: 0 })
  })

  test('peça que sobra: o quadrado não cabe e o cantinho ocupado é avisado', () => {
    const r2 = at(7, 1)
    const onBlocked = withPlay(r2, { placed: [{ id: 'a', x: 2, y: 1, turns: 0 }] })
    expect(evaluate(r2, onBlocked).feedback).toContain('em cima de outra')
    const square = withPlay(r2, { placed: [{ id: 'd', x: 3, y: 2, turns: 0 }] })
    expect(evaluate(r2, square).result).toBe('not_yet')
  })

  test('dois blocos: a pegadinha de comparar só os números', () => {
    const r2 = at(8, 1)
    expect(evaluate(r2, withPlay(r2, { bigger: 'laranja' })).feedback).toContain(
      'Seis é mais que quatro',
    )
    const r1 = at(8, 0)
    expect(evaluate(r1, withPlay(r1, { filled: [4, 0] })).marks).toEqual(['fita-0'])
    // Com a fita dos pequenos coberta, a pergunta já vem (a dos grandes é para conferir).
    expect(evaluate(r1, withPlay(r1, { filled: [6, 0] })).feedback).toContain('Seis pequenos!')
  })

  test('roda: esquecer que a semana dá a volta', () => {
    const r1 = at(9, 0)
    expect(evaluate(r1, withPlay(r1, { answer: 6 })).feedback).toBe(
      'Sábado é daqui a um dia. Precisa de 3.',
    )
  })

  test('casas: a pista quebrada fica vermelha; as pistas deixam um jeito só', () => {
    const r1 = at(10, 0)
    if (r1.config.mechanic !== 'casas') throw new Error('casas')
    expect(faiscaHouseSolutions(r1.config)).toHaveLength(1)
    // gato na amarela (cumpre), coelho na azul: fica à esquerda dele (quebra a pista 2)
    expect(evaluate(r1, withPlay(r1, { slotOf: [1, 2, 0] })).marks).toEqual(['pista-1'])
    expect(evaluate(r1, withPlay(r1, { slotOf: [1, 2, 0] })).feedback).toContain(
      'O coelho mora à direita do gato.',
    )
    // A pista com NÃO: o coelho não mora na verde.
    const nao = rodadaAntigaDaFaisca('i10.1')
    expect(evaluate(nao, withPlay(nao, { slotOf: [1, 0, 2] })).marks).toEqual(['pista-1'])
  })

  test('saquinhos: escolher o de menos estrelas; arrumação ainda desigual', () => {
    const r1 = at(11, 0)
    expect(evaluate(r1, withPlay(r1, { pick: 1 })).marks).toEqual(['saquinho-1'])
    const r2 = at(11, 1)
    expect(evaluate(r2, withPlay(r2, { added: [true, true, false] })).feedback).toContain(
      'estrela ainda tem mais chance',
    )
    expect(evaluate(r2, withPlay(r2, { kept: [false, false, false, true, true] })).result).toBe(
      'passed',
    )
  })

  test('roupas: álbum incompleto marca os buracos da tabela', () => {
    const r2 = at(12, 1)
    const result = evaluate(
      r2,
      withPlay(r2, {
        photos: [
          [0, 0],
          [0, 1],
          [0, 2],
          [1, 0],
          [1, 1],
        ],
      }),
    )
    expect(result.marks).toEqual(['foto-1-2'])
  })

  test('cubão: escolher os que já estão lá', () => {
    const r1 = rodadaAntigaDaFaisca('i13.1')
    const wrong = withPlay(r1, { answer: 1 })
    expect(evaluate(r1, wrong).feedback).toContain('Vou girar')
    // A parede de um cubinho só não tem nada atrás: não gira.
    const dez = at(13, 0)
    const pouco = evaluate(dez, withPlay(dez, { answer: 3 }))
    expect(pouco.feedback).toBe('Tem mais buraco! Conte os tracejados outra vez.')
    expect(pouco.marks).toEqual(['carta-3'])
  })
})

describe('estado recusado', () => {
  test('espelho fora da asa, casas repetidas, foto repetida, cubo em cima de cubo', () => {
    const espelho = at(5, 0)
    expect(() =>
      parseFaiscaGameState(
        espelho.config,
        withPlay(espelho, { painted: [{ x: 0, y: 0, color: 'rosa' }] }),
      ),
    ).toThrow()
    const casas = at(10, 0)
    expect(() =>
      parseFaiscaGameState(casas.config, withPlay(casas, { slotOf: [0, 0, null] })),
    ).toThrow()
    const roupas = at(12, 0)
    expect(() =>
      parseFaiscaGameState(
        roupas.config,
        withPlay(roupas, {
          photos: [
            [0, 0],
            [0, 0],
          ],
        }),
      ),
    ).toThrow()
    const cubos = at(13, 0)
    expect(() =>
      parseFaiscaGameState(cubos.config, withPlay(cubos, { added: [[0, 0, 0]] })),
    ).toThrow()
    const filhotes = at(1, 0)
    expect(() =>
      parseFaiscaGameState(
        filhotes.config,
        withPlay(filhotes, { nestOf: [0, 0, 0, null, null, null] }),
      ),
    ).toThrow()
  })
})
