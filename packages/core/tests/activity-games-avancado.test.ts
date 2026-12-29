import { describe, expect, test } from 'bun:test'
import { FAISCA_AVANCADO_STOPS } from '../src/activity-games/avancado'
import {
  type FaiscaGridCell,
  faiscaBorderSides,
  faiscaDominoTileable,
  faiscaFramePlacements,
  faiscaNetFoldsCube,
  faiscaTopView,
} from '../src/activity-games/avancado-geometria'
import { faiscaAllCount, faiscaWayCheck } from '../src/activity-games/avancado-modos'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '../src/activity-games/catalog-avancado'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaFixes,
  faiscaGameSolutionIssue,
  faiscaPathsOfLength,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import { FAISCA_TRAILS } from '../src/activity-games/trilhas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { evaluateActivityInteraction } from '../src/activity-interactions/evaluate'
import { rodadaAntigaDaFaisca } from './fixtures/faisca-rodadas-antigas'

const at = (number: number, index: number): FaiscaCatalogRound => {
  const item = FAISCA_AVANCADO_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const playOf = (item: FaiscaCatalogRound, patch: Record<string, unknown>): FaiscaGamePlay =>
  ({ ...createFaiscaGameState(item.config).play, ...patch }) as FaiscaGamePlay
const stateOf = (
  item: FaiscaCatalogRound,
  patch: Record<string, unknown>,
  extra: Partial<ActivityFaiscaGameState> = {},
): ActivityFaiscaGameState => ({
  ...createFaiscaGameState(item.config),
  play: playOf(item, patch),
  ...extra,
})
const check = (
  item: FaiscaCatalogRound,
  patch: Record<string, unknown>,
  extra: Partial<ActivityFaiscaGameState> = {},
) => evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch, extra))

describe('catálogo do Avançado', () => {
  test('13 jogos de 3 rodadas, na ordem da trilha, com a terceira em cartão', () => {
    expect(FAISCA_AVANCADO_ACTIVITIES.map((item) => item.number)).toEqual(
      Array.from({ length: 13 }, (_, i) => i + 1),
    )
    expect(new Set(FAISCA_AVANCADO_ACTIVITIES.map((item) => item.slug)).size).toBe(13)
    for (const activity of FAISCA_AVANCADO_ACTIVITIES) {
      const stop = FAISCA_AVANCADO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.island as number).toBe(stop?.island ?? 0)
      // O Kids reconhece o jogo pelo título e pela mecânica da primeira rodada.
      expect(activity.rounds[0].config.mechanic).toBe(stop?.mechanic ?? 'ninhos')
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
    }
    expect(FAISCA_TRAILS.map((trilha) => trilha.level)).toContain('avancado')
  })

  test('cada rodada é válida, sem erro editorial, e o estado inicial não conta como resposta', () => {
    for (const activity of FAISCA_AVANCADO_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        const definition = ActivityInteractionDefinitionSchema.parse({
          version: ACTIVITY_INTERACTION_VERSION,
          kind: 'faisca_game',
          prompt: item.prompt,
          hints: item.hints,
          config: item.config,
          solution: item.solution,
        })
        const learner = JSON.stringify(toLearnerActivityInteraction(definition))
        expect(learner).not.toContain('"solution"')
        expect(learner).not.toContain('whys')
      }
  })

  test('as contas das figuras batem com os protótipos', () => {
    expect(
      faiscaFramePlacements(2, 2, [
        [1, 1],
        [2, 2],
      ]),
    ).toHaveLength(5)
    expect(
      faiscaFramePlacements(3, 2, [
        [1, 1],
        [2, 2],
      ]),
    ).toHaveLength(8)
    const square = [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as FaiscaGridCell[]
    expect(faiscaBorderSides(square)).toHaveLength(8)
    expect(
      faiscaBorderSides([
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
      ]),
    ).toHaveLength(10)
    expect(faiscaDominoTileable(square)).toBe(true)
    expect(
      faiscaDominoTileable([
        [1, 0],
        [0, 1],
        [1, 1],
        [2, 1],
        [1, 2],
      ]),
    ).toBe(false)
    const nets = at(13, 1).config
    if (nets.mechanic !== 'moldes') throw new Error('moldes')
    expect(nets.nets.map((net) => faiscaNetFoldsCube(net as FaiscaGridCell[]))).toEqual([
      true,
      false,
      true,
    ])
    expect(
      faiscaNetFoldsCube([
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
        [4, 0],
        [5, 0],
      ]),
    ).toBe(false)
    const fix = at(6, 0).config
    if (fix.mechanic !== 'caminho') throw new Error('caminho')
    expect(faiscaFixes(fix)).toEqual([{ index: 2, command: 'right' }])
    const all = at(6, 1).config
    if (all.mechanic !== 'caminho') throw new Error('caminho')
    expect(faiscaPathsOfLength(all)).toHaveLength(3)
    expect(faiscaAllCount(at(6, 2).config)).toBe(6)
    const top = at(13, 0).config
    if (top.mechanic !== 'cubos3d') throw new Error('cubos3d')
    expect(faiscaTopView(top.cubes)).toEqual(['0,2', '1,1', '1,2', '2,0'])
  })
})

describe('Ilha 1: contar, trocar e inventar', () => {
  test('carrinhos: ninguém de fora e o menor número de carros', () => {
    const cars = at(1, 0)
    expect(check(cars, { nestOf: [0, 0, 1, 1, 2, 2, 3] }).result).toBe('passed')
    expect(check(cars, { nestOf: [0, 0, 1, 1, 2, 2, null] }).feedback).toBe(
      'Uma criança ficou de fora!',
    )
    const many = check(cars, { nestOf: [0, 1, 2, 3, 4, 5, 0] })
    expect(many.feedback).toBe(
      'Todos sentados! Mas dá com menos carrinhos. Junte quem ficou com lugar vazio.',
    )
    expect(many.marks).toContain('ninho-1')
  })

  test('filas: ligar os pares mostra que o Zappy errou', () => {
    const rows = at(1, 1)
    const pairs = [0, 1, 2, 3, 4].map((i) => [i, i])
    const won = check(rows, { pairs }, { verdict: 'errado' })
    expect(won.result).toBe('passed')
    expect(won.summary).toContain('Disse que o Zappy errou.')
    expect(check(rows, { pairs: pairs.slice(0, 3) }).feedback).toBe(
      'Ainda tem criança de cima sem par. Continue ligando!',
    )
  })

  test('cartão dos carros: a errada convida a testar', () => {
    const card = at(1, 2)
    const right = evaluateFaiscaGame(card.config, card.solution, {
      ...createFaiscaGameState(card.config),
      choice: 1,
    })
    expect(right.result).toBe('passed')
    const wrong = evaluateFaiscaGame(card.config, card.solution, {
      ...createFaiscaGameState(card.config),
      choice: 0,
    })
    expect(wrong.feedback).toBe(
      'Três carros levam só nove. Uma criança fica de fora! Quer testar no brinquedo?',
    )
  })

  test('elevador: dois jeitos diferentes que chegam com 5', () => {
    const lift = at(2, 0)
    const first = playOf(lift, { deltas: [1, 2] })
    expect(faiscaWayCheck(lift.config, first, [])).toEqual({ ok: true, key: '1,2' })
    expect(faiscaWayCheck(lift.config, playOf(lift, { deltas: [0, 3] })).ok).toBe(false)
    expect(faiscaWayCheck(lift.config, playOf(lift, { deltas: [3, 1] }))).toEqual({
      ok: false,
      feedback: 'Chegou com 6. Precisa chegar com 5.',
      marks: ['chegada'],
    })
    expect(faiscaWayCheck(lift.config, playOf(lift, { deltas: [-3, 6] }))).toMatchObject({
      feedback: 'Não tem mais ninguém para sair!',
    })
    expect(faiscaWayCheck(lift.config, first, [first])).toMatchObject({
      feedback: 'Esse já tem! Faça de outro jeito.',
    })
    expect(check(lift, { deltas: [1, 2] }).feedback).toBe('Deu! Agora faça de OUTRO jeito.')
    expect(check(lift, { deltas: [1, 2] }, { found: [first] }).feedback).toBe(
      'Esse já tem! Faça de outro jeito.',
    )
    const won = check(lift, { deltas: [5, -2] }, { found: [first] })
    expect(won.result).toBe('passed')
    expect(won.feedback).toBe('Dois jeitos diferentes! Os dois chegam com 5.')
  })

  test('elevador ao contrário: o porquê de cada carta errada', () => {
    const back = at(2, 1)
    expect(check(back, { answer: 5 }).result).toBe('passed')
    expect(check(back, { answer: 11 }).feedback).toBe(
      'Somou tudo. Os três que entraram têm que sair!',
    )
  })

  test('balanças: trocas em cadeia e o menor número de frutas', () => {
    const melon = at(3, 0)
    expect(check(melon, { pan: [0, 0, 4], right: 4, moves: 4 }).result).toBe('passed')
    expect(check(melon, { pan: [0, 0, 2], right: 2, moves: 2 }).feedback).toBe(
      'Dois é em abacaxis! Cada abacaxi vale duas maçãs.',
    )
    expect(check(melon, { pan: [0, 0, 5], right: 5, moves: 5 }).feedback).toBe(
      'Agora o seu lado pesa mais. Tire uma fruta.',
    )
    const fewest = at(3, 1)
    expect(check(fewest, { pan: [0, 2, 1], right: 5, moves: 3 }).result).toBe('passed')
    expect(check(fewest, { pan: [0, 0, 5], right: 5, moves: 5 }).feedback).toBe(
      'Equilibrou! Mas dá com menos frutas. Troque duas maçãs por um abacaxi.',
    )
    expect(check(fewest, { pan: [0, 2, 0], right: 4, moves: 2 }).feedback).toBe(
      'Isso equilibra só a melancia. E a maçã que está com ela?',
    )
  })

  test('figura que cresce: em qualquer lugar da malha, e a cópia da figura 3 avisa', () => {
    const grow = at(4, 0)
    const config = grow.config
    if (config.mechanic !== 'malha') throw new Error('malha')
    const moved = config.target.map(([x, y]) => [x + 1, y + 1])
    expect(check(grow, { painted: moved }).result).toBe('passed')
    expect(check(grow, { painted: config.shown[2] }).feedback).toBe(
      'Essa é igual à figura 3. Cada figura ganha UM em cima e UM do lado.',
    )
    expect(check(grow, { painted: [] }).feedback).toBe('Toque nas casas para pintar.')
    // Faltou a última casa do braço de cima e sobrou uma solta: as duas acendem.
    const [first, ...rest] = moved
    const stray = [0, 0]
    const wrong = check(grow, { painted: [...rest, stray] })
    expect(wrong.marks).toContain(`falta-${first?.[0]}-${first?.[1]}`)
    expect(wrong.marks).toContain('sobra-0-0')
  })

  test('colar inventado: a 7ª conta e dois colares diferentes', () => {
    const necklace = at(4, 1)
    const first = playOf(necklace, { filled: ['vermelho', 'azul', 'azul'] })
    expect(
      check(necklace, { filled: ['vermelho', 'amarelo', 'vermelho'] }, { found: [first] }).result,
    ).toBe('passed')
    expect(check(necklace, { filled: ['azul', 'vermelho', 'vermelho'] }).feedback).toBe(
      'A 7ª conta saiu azul. A 7ª é igual a qual conta do bloco?',
    )
    expect(check(necklace, { filled: ['vermelho', 'vermelho', 'vermelho'] }).feedback).toBe(
      'Só tem uma cor. Use duas cores!',
    )
  })
})

describe('Ilha 2: formas, caminhos e medidas', () => {
  test('molduras: achar todos, com dica que cresce a cada Achei todos', () => {
    const frames = at(5, 0)
    const small = [0, 1].flatMap((y) => [0, 1].map((x) => ({ x, y, w: 1, h: 1 })))
    const big = { x: 0, y: 0, w: 2, h: 2 }
    expect(check(frames, { found: [...small, big] }).result).toBe('passed')
    expect(check(frames, { found: small }, { done: 1 }).feedback).toBe(
      'Ainda falta quadrado! Olhe a figura inteira.',
    )
    const later = check(frames, { found: small }, { done: 2 })
    expect(later.feedback).toBe('Falta um. Experimente a moldura grande!')
    expect(later.marks).toEqual(['moldura-2-2'])
  })

  test('programa com defeito: só uma seta, e todos os caminhos de três', () => {
    const fix = at(6, 0)
    const won = check(fix, { commands: ['right', 'right', 'right', 'right', 'up'] })
    expect(won.result).toBe('passed')
    const two = check(fix, { commands: ['right', 'right', 'right', 'up', 'right'] })
    expect(two.feedback).toContain('Só uma estava errada! Aperte Desfazer.')
    expect(check(fix, { commands: ['right', 'right', 'up', 'right', 'up'] }).feedback).toBe(
      'O programa tem defeito. Toque numa seta para trocar.',
    )

    const all = at(6, 1)
    const path = (...commands: string[]) => playOf(all, { commands })
    const found = [path('right', 'right', 'up'), path('right', 'up', 'right')]
    expect(check(all, { commands: ['up', 'right', 'right'] }, { found, done: 0 }).result).toBe(
      'passed',
    )
    expect(check(all, { commands: [] }, { found, done: 1 }).feedback).toBe(
      'Ainda falta um jeito! Mude o lugar da seta para cima.',
    )
    expect(check(all, { commands: [] }, { found, done: 2 }).feedback).toBe(
      'Falta um caminho. Olhe os achados: onde a seta para cima ainda não foi?',
    )
    expect(faiscaWayCheck(all.config, path('right', 'right', 'up'), found).ok).toBe(false)
    expect(faiscaWayCheck(all.config, path('right', 'up'))).toMatchObject({
      feedback: 'Faltam setas. Use três.',
    })
  })

  test('dominós: dois jeitos; e o 3×3 que não dá', () => {
    const ways = at(7, 0)
    const tiling = (pieces: number[][][]) => playOf(ways, { pieces })
    const flat = [
      [
        [0, 0],
        [1, 0],
      ],
      [
        [0, 1],
        [1, 1],
      ],
      [
        [2, 1],
        [3, 1],
      ],
      [
        [2, 2],
        [3, 2],
      ],
    ]
    const tall = [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [1, 0],
        [1, 1],
      ],
      [
        [2, 1],
        [2, 2],
      ],
      [
        [3, 1],
        [3, 2],
      ],
    ]
    expect(check(ways, { pieces: tall }, { found: [tiling(flat)] }).result).toBe('passed')
    expect(check(ways, { pieces: flat }, { found: [tiling(flat)] }).feedback).toBe(
      'Esse jeito já tem! Cubra de outro jeito.',
    )

    const odd = at(7, 1)
    expect(check(odd, { none: true }).result).toBe('passed')
    const stuck = [
      [
        [0, 0],
        [1, 0],
      ],
      [
        [2, 0],
        [2, 1],
      ],
      [
        [0, 1],
        [0, 2],
      ],
      [
        [1, 1],
        [1, 2],
      ],
    ]
    expect(check(odd, { pieces: stuck }).feedback).toBe(
      'Sobrou uma casa! Dominó cobre de dois em dois. Com nove casas, sempre sobra uma. Então: dá?',
    )
    expect(check(odd, { pieces: stuck.slice(0, 1) }).feedback).toBe(
      'Ainda cabe dominó. Cubra mais!',
    )
  })

  test('régua quebrada e a volta da formiga', () => {
    const ruler = at(8, 0)
    expect(check(ruler, { answer: 4 }).result).toBe('passed')
    expect(check(ruler, { answer: 7 }).feedback).toBe(
      'Sete é onde a fita acaba. Conte os pulinhos!',
    )
    const around = at(8, 1)
    const config = around.config
    if (config.mechanic !== 'contorno') throw new Error('contorno')
    expect(check(around, { pick: 1 }).result).toBe('passed')
    expect(check(around, { pick: 0 }).feedback).toBe(
      'Conte a volta toda primeiro. Toque nos lados que piscam.',
    )
    const sides = config.figures.flatMap((figure, f) =>
      faiscaBorderSides(figure.cells as FaiscaGridCell[]).map((side) => [
        f,
        ...side.split(',').map(Number),
      ]),
    )
    expect(check(around, { pick: 0, sides }).feedback).toBe(
      'O quadrado tem 8 pedacinhos. A fila tem 10. Qual volta é maior?',
    )
  })
})

describe('Ilha 3: tempo, pistas e todas as chances', () => {
  test('noites e os dois dias vizinhos do sábado', () => {
    const nights = at(9, 0)
    expect(check(nights, { answer: 4 }).result).toBe('passed')
    expect(check(nights, { answer: 5 }).feedback).toBe(
      'Cinco são os dias, contando hoje. Conte as luas!',
    )
    const near = rodadaAntigaDaFaisca('a9.2')
    expect(check(near, { marked: [4, 6] }).result).toBe('passed')
    expect(check(near, { marked: [3] }).feedback).toBe('Quinta não fica do lado do sábado.')
    expect(check(near, { marked: [4] }, { done: 1 }).feedback).toBe(
      'Esse serve! Tem outro dia que também serve.',
    )
    expect(check(near, { marked: [4] }, { done: 2 }).feedback).toBe(
      'Falta um dia. Olhe do outro lado do sábado.',
    )
  })

  test('duas perguntas para achar o monstrinho', () => {
    const ask = at(10, 0)
    expect(check(ask, { asked: ['chifre', 'azul'], pick: 'd' }).result).toBe('passed')
    expect(check(ask, { asked: ['boca'] }).feedback).toBe('Essa pergunta não tirou ninguém!')
    expect(check(ask, { asked: ['chifre'], pick: 'b' }).feedback).toBe(
      'Esse saiu! Esse não tem chifres.',
    )
    expect(check(ask, { asked: ['chifre'] }).feedback).toBe(
      'Ainda sobra mais de um. Faça outra pergunta.',
    )
  })

  test('falta pista: dois jeitos de morar', () => {
    const houses = at(10, 1)
    const first = playOf(houses, { slotOf: [1, 0, 2] })
    const won = check(houses, { slotOf: [2, 0, 1] }, { found: [first], verdict: 'errado' })
    expect(won.result).toBe('passed')
    expect(won.feedback).toBe(
      'Isso! Eu acertei: a pista serve para mais de um jeito. Falta outra pista.',
    )
    expect(check(houses, { slotOf: [0, 1, 2] }).feedback).toBe(
      'A pista ficou vermelha: o gato está na casa azul.',
    )
    expect(check(houses, { slotOf: [1, 0, 2] }, { found: [first] }).feedback).toBe(
      'Esse jeito já tem! Troque os bichos de casa.',
    )
  })

  test('caixas inventadas e o pior caso das meias', () => {
    const box = at(11, 0)
    const first = playOf(box, { box: ['estrela', 'coracao'] })
    expect(check(box, { box: ['estrela', 'estrela', 'coracao'] }, { found: [first] }).result).toBe(
      'passed',
    )
    expect(check(box, { box: ['estrela', 'lua'] }).feedback).toBe(
      'Com lua dentro, pode sair lua! Tire as luas.',
    )
    expect(check(box, { box: ['estrela'] }).feedback).toBe(
      'Assim a estrela sai sempre. Eu pedi talvez. Ponha outra coisa junto.',
    )
    expect(check(box, { box: [] }).feedback).toBe('A caixa está vazia. Ponha coisas dentro!')
    const socks = at(11, 1)
    expect(check(socks, { answer: 3 }).result).toBe('passed')
    expect(check(socks, { answer: 2 }).feedback).toBe('Com duas, pode sair uma de cada cor!')
  })

  test('bandeiras, fotos e toca-aqui: todas, sem repetir', () => {
    const flags = at(12, 0)
    const all = [0, 1, 2].flatMap((r) => [0, 1, 2].filter((c) => c !== r).map((c) => [r, c]))
    expect(check(flags, { photos: all }).result).toBe('passed')
    expect(check(flags, { photos: [[0, 0]] }).feedback).toBe('As listras têm que ser diferentes.')
    expect(check(flags, { photos: all.slice(0, 4) }, { done: 2 }).feedback).toBe(
      'Faltam 2 bandeiras.',
    )
    const photos = at(12, 1)
    expect(
      check(
        photos,
        {
          orders: [
            [1, 2, 0],
            [2, 0, 1],
          ],
        },
        { verdict: 'errado' },
      ).result,
    ).toBe('passed')
    expect(check(photos, { orders: [[1, 2, 0]] }, { done: 1 }).feedback).toBe(
      'Ainda falta foto! Olhe quem está na frente em cada foto.',
    )
  })

  test('vista de cima e moldes que viram caixa', () => {
    const top = at(13, 0)
    const right = [
      [0, 2],
      [1, 2],
      [1, 1],
      [2, 0],
    ]
    expect(check(top, { painted: right }).result).toBe('passed')
    expect(check(top, { painted: right.slice(0, 3) }).feedback).toBe(
      'Falta uma casa, até lá atrás. Gire para ver de cima!',
    )
    const extra = check(top, { painted: [...right, [0, 0]] })
    expect(extra.feedback).toBe('Essa casa vermelha está vazia lá. Gire para ver de cima!')
    expect(extra.marks).toEqual(['casa-0,0'])
    const nets = at(13, 1)
    expect(check(nets, { marked: [0, 2] }).result).toBe('passed')
    expect(check(nets, { marked: [1] }).feedback).toBe(
      'Esse não fecha: duas partes caem no mesmo lugar! Veja.',
    )
  })

  test('o avaliador do servidor confere pela definição da rodada', () => {
    const item = at(13, 1)
    const definition = ActivityInteractionDefinitionSchema.parse({
      version: ACTIVITY_INTERACTION_VERSION,
      kind: 'faisca_game',
      prompt: item.prompt,
      hints: item.hints,
      config: item.config,
      solution: item.solution,
    })
    const result = evaluateActivityInteraction(definition, stateOf(item, { marked: [0, 2] }))
    expect(JSON.stringify(result)).toContain('passed')
  })
})

describe('quando o Avançado responde', () => {
  test('o Conferir fica na balança, na malha e na vista de cima', () => {
    const withButton = FAISCA_AVANCADO_ACTIVITIES.filter((activity) =>
      faiscaGameHasCheckButton(activity.rounds[0].config),
    ).map((activity) => activity.number)
    expect(withButton).toEqual([3, 4, 13])
    for (const activity of FAISCA_AVANCADO_ACTIVITIES)
      expect(faiscaGameHasCheckButton(activity.rounds[1].config)).toBe(
        activity.rounds[1].config.mechanic === 'balanca',
      )
  })

  test('Achei todos e o último jeito guardado conferem; o primeiro jeito não', () => {
    const lift = at(2, 0)
    const start = createFaiscaGameState(lift.config)
    const one = { ...start, found: [playOf(lift, { deltas: [1, 2] })] }
    const two = { ...one, found: [...one.found, playOf(lift, { deltas: [2, 1] })] }
    expect(faiscaGameDecides(lift.config, start, one)).toBe(false)
    expect(faiscaGameDecides(lift.config, one, two)).toBe(true)

    const frames = at(5, 0)
    const framesStart = createFaiscaGameState(frames.config)
    expect(faiscaGameDecides(frames.config, framesStart, { ...framesStart, done: 1 })).toBe(true)

    const cars = at(1, 0)
    expect(
      faiscaGameDecides(
        cars.config,
        stateOf(cars, { nestOf: [0, 0, 1, 1, 2, 2, null] }),
        stateOf(cars, { nestOf: [0, 0, 1, 1, 2, 2, 3] }),
      ),
    ).toBe(true)

    const near = rodadaAntigaDaFaisca('a9.2')
    const nearStart = createFaiscaGameState(near.config)
    expect(faiscaGameDecides(near.config, nearStart, stateOf(near, { marked: [4] }))).toBe(false)
    expect(faiscaGameDecides(near.config, nearStart, stateOf(near, { marked: [3] }))).toBe(true)
    expect(
      faiscaGameDecides(
        near.config,
        stateOf(near, { marked: [4] }),
        stateOf(near, { marked: [4, 6] }),
      ),
    ).toBe(true)

    const ruler = at(8, 0)
    expect(
      faiscaGameDecides(
        ruler.config,
        createFaiscaGameState(ruler.config),
        stateOf(ruler, { answer: 4 }),
      ),
    ).toBe(true)
  })
})
